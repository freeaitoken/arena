import 'dotenv/config'
import crypto from 'node:crypto'
import http from 'node:http'
import express, { type NextFunction, type Request, type Response } from 'express'
import cors from 'cors'
import helmet from 'helmet'
import cookieParser from 'cookie-parser'
import rateLimit from 'express-rate-limit'
import bcrypt from 'bcryptjs'
import jwt, { type JwtPayload, type SignOptions } from 'jsonwebtoken'
import { Pool, type PoolClient } from 'pg'
import { Server as SocketServer } from 'socket.io'
import { z } from 'zod'

const config = {
  port: Number(process.env.PORT || 4000),
  nodeEnv: process.env.NODE_ENV || 'development',
  storefrontUrl: process.env.STOREFRONT_URL || 'http://localhost:5173',
  databaseUrl: process.env.DATABASE_URL || '',
  accessSecret: process.env.JWT_ACCESS_SECRET || 'development-access-secret-change-me-32-chars',
  refreshSecret: process.env.JWT_REFRESH_SECRET || 'development-refresh-secret-change-me-32-chars',
  accessTtl: process.env.ACCESS_TOKEN_TTL || '15m',
  refreshTtl: process.env.REFRESH_TOKEN_TTL || '30d',
  razorpayKey: process.env.RAZORPAY_KEY_ID || '',
  razorpaySecret: process.env.RAZORPAY_KEY_SECRET || '',
}
if (config.nodeEnv === 'production' && (!config.databaseUrl || config.accessSecret.includes('development') || config.refreshSecret.includes('development'))) {
  throw new Error('Production requires DATABASE_URL and strong JWT secrets')
}

const pool = new Pool({ connectionString: config.databaseUrl || undefined, max: 20, idleTimeoutMillis: 30_000, connectionTimeoutMillis: 5_000, ssl: config.nodeEnv === 'production' ? { rejectUnauthorized: true } : undefined })
const app = express()
const server = http.createServer(app)
const io = new SocketServer(server, { cors: { origin: config.storefrontUrl, credentials: true }, transports: ['websocket', 'polling'] })

type Role = 'customer' | 'support' | 'catalogue_manager' | 'fulfilment' | 'admin' | 'super_admin'
type AuthUser = { id: string; email: string; role: Role; name: string }
declare global { namespace Express { interface Request { user?: AuthUser; requestId?: string } } }

const asyncRoute = (handler: (req: Request, res: Response, next: NextFunction) => Promise<unknown>) => (req: Request, res: Response, next: NextFunction) => { void Promise.resolve(handler(req, res, next)).catch(next) }
const sha256 = (value: string) => crypto.createHash('sha256').update(value).digest('hex')
const randomToken = () => crypto.randomBytes(32).toString('base64url')
const cookieBase = { secure: config.nodeEnv === 'production', sameSite: 'strict' as const, path: '/' }
const publicUser = (row: Record<string, unknown>) => ({ id: row.id, email: row.email, name: row.name, role: row.role, verified: Boolean(row.email_verified_at), createdAt: row.created_at })

function signAccess(user: AuthUser) {
  return jwt.sign({ email: user.email, role: user.role, name: user.name }, config.accessSecret, { subject: user.id, expiresIn: config.accessTtl } as SignOptions)
}
function signRefresh(user: AuthUser, tokenId: string) {
  return jwt.sign({ type: 'refresh', jti: tokenId }, config.refreshSecret, { subject: user.id, expiresIn: config.refreshTtl } as SignOptions)
}
function setAccessCookie(res: Response, token: string, remember = false) {
  res.cookie('rr_access', token, { ...cookieBase, httpOnly: true, maxAge: remember ? 15 * 60 * 1000 : undefined })
}
async function issueSession(client: PoolClient, res: Response, user: AuthUser, req: Request, remember = false) {
  const tokenId = crypto.randomUUID()
  const refresh = signRefresh(user, tokenId)
  const refreshDays = remember ? 30 : 1
  await client.query(`INSERT INTO auth_tokens(id,user_id,kind,token_hash,expires_at,ip,user_agent) VALUES($1,$2,'refresh',$3,now()+($4 || ' days')::interval,$5,$6)`, [tokenId, user.id, sha256(refresh), String(refreshDays), req.ip, req.get('user-agent')])
  setAccessCookie(res, signAccess(user), remember)
  res.cookie('rr_refresh', refresh, { ...cookieBase, httpOnly: true, maxAge: refreshDays * 86400_000 })
}
function clearSession(res: Response) { res.clearCookie('rr_access', cookieBase); res.clearCookie('rr_refresh', cookieBase) }

app.set('trust proxy', 1)
app.disable('x-powered-by')
app.use((req, res, next) => { req.requestId = crypto.randomUUID(); res.setHeader('X-Request-Id', req.requestId); next() })
app.use(helmet({ contentSecurityPolicy: config.nodeEnv === 'production', crossOriginResourcePolicy: { policy: 'same-site' } }))
app.use(cors({ origin: config.storefrontUrl, credentials: true, methods: ['GET','POST','PATCH','PUT','DELETE'] }))
app.use(express.json({ limit: '250kb' }))
app.use(express.urlencoded({ extended: false, limit: '100kb' }))
app.use(cookieParser())
app.use('/api', rateLimit({ windowMs: 60_000, limit: 180, standardHeaders: 'draft-8', legacyHeaders: false }))
const authLimiter = rateLimit({ windowMs: 15 * 60_000, limit: 12, message: { error: 'Too many attempts. Please wait before trying again.' } })

app.get('/api/health', asyncRoute(async (_req, res) => {
  const database = config.databaseUrl ? await pool.query('SELECT 1 AS ok').then(() => 'connected').catch(() => 'unavailable') : 'not_configured'
  res.status(database === 'unavailable' ? 503 : 200).json({ status: database === 'unavailable' ? 'degraded' : 'ok', database, realtime: true, timestamp: new Date().toISOString() })
}))
app.get('/api/csrf', (_req, res) => { const token = randomToken(); res.cookie('rr_csrf', token, { ...cookieBase, httpOnly: false, maxAge: 3600_000 }); res.json({ token }) })
app.use('/api', (req, res, next) => {
  if (['GET','HEAD','OPTIONS'].includes(req.method) || req.path === '/webhooks/razorpay') return next()
  const cookie = req.cookies.rr_csrf as string | undefined
  const header = req.get('x-csrf-token')
  if (!cookie || !header || cookie.length !== header.length || !crypto.timingSafeEqual(Buffer.from(cookie), Buffer.from(header))) return res.status(403).json({ error: 'Invalid CSRF token' })
  next()
})

function authenticate(req: Request, res: Response, next: NextFunction) {
  const token = req.cookies.rr_access as string | undefined
  if (!token) return res.status(401).json({ error: 'Authentication required' })
  try {
    const payload = jwt.verify(token, config.accessSecret) as JwtPayload
    req.user = { id: payload.sub!, email: String(payload.email), role: payload.role as Role, name: String(payload.name) }
    next()
  } catch { return res.status(401).json({ error: 'Session expired', code: 'SESSION_EXPIRED' }) }
}
function allow(...roles: Role[]) { return (req: Request, res: Response, next: NextFunction) => req.user && roles.includes(req.user.role) ? next() : res.status(403).json({ error: 'Insufficient permissions' }) }
async function audit(client: PoolClient, req: Request, action: string, entityType: string, entityId?: string, before?: unknown, after?: unknown) {
  await client.query('INSERT INTO audit_logs(actor_id,action,entity_type,entity_id,before_data,after_data,ip,user_agent,request_id) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)', [req.user?.id || null, action, entityType, entityId || null, before ? JSON.stringify(before) : null, after ? JSON.stringify(after) : null, req.ip, req.get('user-agent'), req.requestId])
}

const registerSchema = z.object({ name: z.string().trim().min(2).max(120), email: z.email().transform((v) => v.toLowerCase()), password: z.string().min(10).max(128).regex(/[A-Z]/, 'Include an uppercase letter').regex(/[0-9]/, 'Include a number') })
app.post('/api/auth/register', authLimiter, asyncRoute(async (req, res) => {
  const input = registerSchema.parse(req.body)
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const hash = await bcrypt.hash(input.password, 12)
    const created = await client.query('INSERT INTO users(name,email,password_hash) VALUES($1,$2,$3) RETURNING *', [input.name, input.email, hash])
    const row = created.rows[0]
    const user: AuthUser = { id: row.id, email: row.email, role: row.role, name: row.name }
    const verification = randomToken()
    await client.query(`INSERT INTO auth_tokens(user_id,kind,token_hash,expires_at) VALUES($1,'verify_email',$2,now()+interval '24 hours')`, [user.id, sha256(verification)])
    await issueSession(client, res, user, req, true)
    req.user = user
    await audit(client, req, 'user.register', 'user', user.id)
    await client.query('COMMIT')
    // Send verification through the configured transactional email adapter; never return the token.
    io.to('admins').emit('customer:registered', { id: user.id, name: user.name, at: new Date().toISOString() })
    res.status(201).json({ user: publicUser(row), message: 'Verification email sent' })
  } catch (error: unknown) {
    await client.query('ROLLBACK')
    if ((error as { code?: string }).code === '23505') return res.status(409).json({ error: 'An account already exists for this email' })
    throw error
  } finally { client.release() }
}))

const loginSchema = z.object({ email: z.email().transform((v) => v.toLowerCase()), password: z.string().min(1).max(128), remember: z.boolean().default(false) })
app.post('/api/auth/login', authLimiter, asyncRoute(async (req, res) => {
  const input = loginSchema.parse(req.body)
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const found = await client.query('SELECT * FROM users WHERE email=$1 FOR UPDATE', [input.email])
    const row = found.rows[0]
    const valid = row?.password_hash ? await bcrypt.compare(input.password, row.password_hash) : false
    if (!row || !valid || (row.locked_until && new Date(row.locked_until) > new Date())) {
      if (row) await client.query(`UPDATE users SET failed_login_attempts=failed_login_attempts+1, locked_until=CASE WHEN failed_login_attempts>=4 THEN now()+interval '15 minutes' ELSE locked_until END WHERE id=$1`, [row.id])
      await client.query('COMMIT')
      return res.status(401).json({ error: 'Email or password is incorrect' })
    }
    const user: AuthUser = { id: row.id, email: row.email, role: row.role, name: row.name }
    await client.query('UPDATE users SET failed_login_attempts=0,locked_until=null,last_login_at=now() WHERE id=$1', [user.id])
    await issueSession(client, res, user, req, input.remember)
    req.user = user
    await audit(client, req, 'user.login', 'session', user.id)
    await client.query('COMMIT')
    res.json({ user: publicUser(row) })
  } catch (error) { await client.query('ROLLBACK'); throw error } finally { client.release() }
}))

app.post('/api/auth/refresh', asyncRoute(async (req, res) => {
  const token = req.cookies.rr_refresh as string | undefined
  if (!token) return res.status(401).json({ error: 'Refresh token required' })
  const payload = jwt.verify(token, config.refreshSecret) as JwtPayload
  if (payload.type !== 'refresh' || !payload.jti || !payload.sub) return res.status(401).json({ error: 'Invalid refresh token' })
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const found = await client.query(`SELECT t.*,u.email,u.name,u.role FROM auth_tokens t JOIN users u ON u.id=t.user_id WHERE t.id=$1 AND t.user_id=$2 AND t.token_hash=$3 AND t.consumed_at IS NULL AND t.expires_at>now() FOR UPDATE`, [payload.jti, payload.sub, sha256(token)])
    if (!found.rowCount) { await client.query('ROLLBACK'); clearSession(res); return res.status(401).json({ error: 'Refresh token has expired' }) }
    await client.query('UPDATE auth_tokens SET consumed_at=now() WHERE id=$1', [payload.jti])
    const row = found.rows[0]
    const user: AuthUser = { id: row.user_id, email: row.email, role: row.role, name: row.name }
    await issueSession(client, res, user, req, true)
    await client.query('COMMIT')
    res.status(204).end()
  } catch (error) { await client.query('ROLLBACK'); clearSession(res); throw error } finally { client.release() }
}))
app.post('/api/auth/logout', authenticate, asyncRoute(async (req, res) => {
  const refresh = req.cookies.rr_refresh as string | undefined
  if (refresh) await pool.query("UPDATE auth_tokens SET consumed_at=now() WHERE user_id=$1 AND kind='refresh' AND token_hash=$2", [req.user!.id, sha256(refresh)])
  clearSession(res); res.status(204).end()
}))
app.get('/api/auth/me', authenticate, asyncRoute(async (req, res) => { const result = await pool.query('SELECT * FROM users WHERE id=$1', [req.user!.id]); res.json({ user: publicUser(result.rows[0]) }) }))
app.post('/api/auth/forgot-password', authLimiter, asyncRoute(async (req, res) => {
  const email = z.email().parse(req.body.email).toLowerCase()
  const found = await pool.query('SELECT id FROM users WHERE email=$1', [email])
  if (found.rowCount) { const token = randomToken(); await pool.query("INSERT INTO auth_tokens(user_id,kind,token_hash,expires_at) VALUES($1,'reset_password',$2,now()+interval '20 minutes')", [found.rows[0].id, sha256(token)]) }
  res.json({ message: 'If the account exists, a secure reset email is on its way' })
}))
app.post('/api/auth/reset-password', authLimiter, asyncRoute(async (req, res) => {
  const input = z.object({ token: z.string().min(30), password: registerSchema.shape.password }).parse(req.body)
  const hash = await bcrypt.hash(input.password, 12)
  const result = await pool.query(`UPDATE users SET password_hash=$1,updated_at=now() WHERE id=(SELECT user_id FROM auth_tokens WHERE token_hash=$2 AND kind='reset_password' AND consumed_at IS NULL AND expires_at>now()) RETURNING id`, [hash, sha256(input.token)])
  if (!result.rowCount) return res.status(400).json({ error: 'Reset link is invalid or expired' })
  await pool.query("UPDATE auth_tokens SET consumed_at=now() WHERE user_id=$1 AND kind IN ('reset_password','refresh')", [result.rows[0].id])
  res.status(204).end()
}))
app.post('/api/auth/verify-email', authenticate, asyncRoute(async (req, res) => {
  const token = z.string().min(30).parse(req.body.token)
  const result = await pool.query(`UPDATE users SET email_verified_at=now() WHERE id=$1 AND EXISTS(SELECT 1 FROM auth_tokens WHERE user_id=$1 AND token_hash=$2 AND kind='verify_email' AND consumed_at IS NULL AND expires_at>now()) RETURNING id`, [req.user!.id, sha256(token)])
  if (!result.rowCount) return res.status(400).json({ error: 'Verification link is invalid or expired' })
  await pool.query("UPDATE auth_tokens SET consumed_at=now() WHERE user_id=$1 AND token_hash=$2 AND kind='verify_email'", [req.user!.id, sha256(token)])
  res.status(204).end()
}))
app.patch('/api/account/profile', authenticate, asyncRoute(async (req, res) => {
  const input = z.object({ name: z.string().trim().min(2).max(120), phone: z.string().trim().max(24).optional() }).parse(req.body)
  const result = await pool.query('UPDATE users SET name=$1,phone=$2,updated_at=now() WHERE id=$3 RETURNING *', [input.name, input.phone || null, req.user!.id])
  res.json({ user: publicUser(result.rows[0]) })
}))
app.post('/api/account/change-password', authenticate, authLimiter, asyncRoute(async (req, res) => {
  const input = z.object({ currentPassword: z.string().min(1).max(128), newPassword: registerSchema.shape.password }).parse(req.body)
  const found = await pool.query('SELECT password_hash FROM users WHERE id=$1', [req.user!.id])
  if (!found.rows[0]?.password_hash || !await bcrypt.compare(input.currentPassword, found.rows[0].password_hash)) return res.status(401).json({ error: 'Current password is incorrect' })
  const hash = await bcrypt.hash(input.newPassword, 12)
  const client = await pool.connect()
  try { await client.query('BEGIN'); await client.query('UPDATE users SET password_hash=$1,updated_at=now() WHERE id=$2', [hash, req.user!.id]); await client.query("UPDATE auth_tokens SET consumed_at=now() WHERE user_id=$1 AND kind='refresh'", [req.user!.id]); await client.query('COMMIT'); clearSession(res); res.status(204).end() }
  catch (error) { await client.query('ROLLBACK'); throw error }
  finally { client.release() }
}))
const addressSchema = z.object({ label:z.string().min(1).max(60),recipient:z.string().min(2).max(120),line1:z.string().min(3).max(180),line2:z.string().max(180).optional(),city:z.string().min(2).max(100),state:z.string().min(2).max(100),postalCode:z.string().min(4).max(16),country:z.string().length(2).default('IN'),phone:z.string().min(8).max(24),isDefault:z.boolean().default(false) })
app.get('/api/account/addresses', authenticate, asyncRoute(async (req,res) => { const result=await pool.query('SELECT * FROM addresses WHERE user_id=$1 ORDER BY is_default DESC,created_at DESC',[req.user!.id]); res.json({addresses:result.rows}) }))
app.post('/api/account/addresses', authenticate, asyncRoute(async (req,res) => { const input=addressSchema.parse(req.body); const client=await pool.connect(); try { await client.query('BEGIN'); if(input.isDefault) await client.query('UPDATE addresses SET is_default=false WHERE user_id=$1',[req.user!.id]); const result=await client.query('INSERT INTO addresses(user_id,label,recipient,line1,line2,city,state,postal_code,country,phone,is_default) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *',[req.user!.id,input.label,input.recipient,input.line1,input.line2||null,input.city,input.state,input.postalCode,input.country.toUpperCase(),input.phone,input.isDefault]); await client.query('COMMIT'); res.status(201).json({address:result.rows[0]}) } catch(error) { await client.query('ROLLBACK'); throw error } finally { client.release() } }))
app.patch('/api/account/addresses/:id', authenticate, asyncRoute(async (req,res) => { const input=addressSchema.partial().parse(req.body); const current=await pool.query('SELECT * FROM addresses WHERE id=$1 AND user_id=$2',[req.params.id,req.user!.id]); if(!current.rowCount) return res.status(404).json({error:'Address not found'}); const value={...current.rows[0],...input,postal_code:input.postalCode??current.rows[0].postal_code}; const result=await pool.query('UPDATE addresses SET label=$1,recipient=$2,line1=$3,line2=$4,city=$5,state=$6,postal_code=$7,country=$8,phone=$9,is_default=$10,updated_at=now() WHERE id=$11 AND user_id=$12 RETURNING *',[value.label,value.recipient,value.line1,value.line2,value.city,value.state,value.postal_code,value.country,value.phone,value.isDefault??value.is_default,req.params.id,req.user!.id]); res.json({address:result.rows[0]}) }))
app.delete('/api/account/addresses/:id', authenticate, asyncRoute(async (req,res) => { await pool.query('DELETE FROM addresses WHERE id=$1 AND user_id=$2',[req.params.id,req.user!.id]); res.status(204).end() }))
app.get('/api/account/notifications', authenticate, asyncRoute(async (req,res) => { const result=await pool.query('SELECT * FROM notifications WHERE user_id=$1 ORDER BY created_at DESC LIMIT 100',[req.user!.id]); res.json({notifications:result.rows}) }))
app.post('/api/account/notifications/read', authenticate, asyncRoute(async (req,res) => { const ids=z.array(z.uuid()).max(100).parse(req.body.ids); await pool.query('UPDATE notifications SET read_at=now() WHERE user_id=$1 AND id=ANY($2::uuid[])',[req.user!.id,ids]); res.status(204).end() }))

app.get('/api/products', asyncRoute(async (req, res) => {
  const query = z.object({ category: z.string().optional(), search: z.string().max(100).optional(), limit: z.coerce.number().int().min(1).max(60).default(24), cursor: z.string().uuid().optional() }).parse(req.query)
  const result = await pool.query(`SELECT p.*,c.name AS category FROM products p LEFT JOIN categories c ON c.id=p.category_id WHERE p.state='active' AND (p.launch_at IS NULL OR p.launch_at<=now()) AND ($1::text IS NULL OR c.slug=$1) AND ($2::text IS NULL OR p.name ILIKE '%'||$2||'%' OR p.description ILIKE '%'||$2||'%') AND ($3::uuid IS NULL OR p.id>$3) ORDER BY p.id LIMIT $4`, [query.category || null, query.search || null, query.cursor || null, query.limit])
  res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300'); res.json({ products: result.rows, nextCursor: result.rows.at(-1)?.id || null })
}))
app.get('/api/products/:slug', asyncRoute(async (req, res) => { const result = await pool.query("SELECT p.*,c.name AS category FROM products p LEFT JOIN categories c ON c.id=p.category_id WHERE p.slug=$1 AND p.state='active'", [req.params.slug]); if (!result.rowCount) return res.status(404).json({ error: 'Product not found' }); res.json({ product: result.rows[0] }) }))

app.get('/api/cart', authenticate, asyncRoute(async (req, res) => { const result = await pool.query(`SELECT ci.quantity,ci.gift_wrap,ci.saved_for_later,p.* FROM carts c JOIN cart_items ci ON ci.cart_id=c.id JOIN products p ON p.id=ci.product_id WHERE c.user_id=$1`, [req.user!.id]); res.json({ items: result.rows }) }))
app.put('/api/cart/items/:productId', authenticate, asyncRoute(async (req, res) => {
  const quantity = z.object({ quantity: z.number().int().min(1).max(20) }).parse(req.body).quantity
  const result = await pool.query(`WITH c AS (INSERT INTO carts(user_id) VALUES($1) ON CONFLICT(user_id) DO UPDATE SET updated_at=now() RETURNING id), p AS (SELECT id FROM products WHERE id::text=$2 OR slug=$2) INSERT INTO cart_items(cart_id,product_id,quantity) SELECT c.id,p.id,$3 FROM c,p ON CONFLICT(cart_id,product_id) DO UPDATE SET quantity=$3 RETURNING product_id`, [req.user!.id, req.params.productId, quantity]); if(!result.rowCount) return res.status(404).json({error:'Product not found'}); res.status(204).end()
}))
app.delete('/api/cart/items/:productId', authenticate, asyncRoute(async (req, res) => { await pool.query('DELETE FROM cart_items WHERE product_id=(SELECT id FROM products WHERE id::text=$1 OR slug=$1) AND cart_id=(SELECT id FROM carts WHERE user_id=$2)', [req.params.productId, req.user!.id]); res.status(204).end() }))
app.delete('/api/cart', authenticate, asyncRoute(async (req,res) => { await pool.query('DELETE FROM cart_items WHERE cart_id=(SELECT id FROM carts WHERE user_id=$1)',[req.user!.id]); res.status(204).end() }))
app.get('/api/wishlist', authenticate, asyncRoute(async (req, res) => { const result = await pool.query('SELECT p.* FROM wishlists w JOIN products p ON p.id=w.product_id WHERE w.user_id=$1 ORDER BY w.created_at DESC', [req.user!.id]); res.json({ products: result.rows }) }))
app.put('/api/wishlist/:productId', authenticate, asyncRoute(async (req, res) => { await pool.query('INSERT INTO wishlists(user_id,product_id) SELECT $1,id FROM products WHERE id::text=$2 OR slug=$2 ON CONFLICT DO NOTHING', [req.user!.id, req.params.productId]); res.status(204).end() }))
app.delete('/api/wishlist/:productId', authenticate, asyncRoute(async (req, res) => { await pool.query('DELETE FROM wishlists WHERE user_id=$1 AND product_id=(SELECT id FROM products WHERE id::text=$2 OR slug=$2)', [req.user!.id, req.params.productId]); res.status(204).end() }))

const orderSchema = z.object({ items: z.array(z.object({ productId: z.uuid(), quantity: z.number().int().min(1).max(20) })).min(1).max(30), shippingAddress: z.record(z.string(), z.unknown()), shippingOption: z.object({ id: z.enum(['standard','express']), pricePaise: z.number().int().min(0).max(100000) }), deliveryNote: z.string().max(500).optional(), gift: z.object({ enabled: z.boolean(), note: z.string().max(180).optional() }).optional() })
app.post('/api/orders', authenticate, asyncRoute(async (req, res) => {
  const input = orderSchema.parse(req.body)
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const ids = input.items.map((item) => item.productId)
    const found = await client.query("SELECT * FROM products WHERE id=ANY($1::uuid[]) AND state='active' FOR UPDATE", [ids])
    if (found.rowCount !== ids.length) throw Object.assign(new Error('One or more products are unavailable'), { status: 409 })
    const byId = new Map(found.rows.map((product) => [product.id, product]))
    let subtotal = 0
    for (const item of input.items) { const product = byId.get(item.productId); if (!product || (!product.allow_backorder && product.stock - product.reserved_stock < item.quantity)) throw Object.assign(new Error(`${product?.name || 'Product'} does not have enough stock`), { status: 409 }); subtotal += product.price_paise * item.quantity }
    const tax = Math.round(subtotal * .18)
    const total = subtotal + tax + input.shippingOption.pricePaise
    const created = await client.query(`INSERT INTO orders(user_id,subtotal_paise,tax_paise,shipping_paise,total_paise,shipping_address,shipping_option,delivery_note,gift,cancellable_until) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,now()+interval '4 hours') RETURNING *`, [req.user!.id, subtotal, tax, input.shippingOption.pricePaise, total, input.shippingAddress, input.shippingOption, input.deliveryNote || null, input.gift || null])
    const order = created.rows[0]
    for (const item of input.items) { const product = byId.get(item.productId); await client.query('INSERT INTO order_items(order_id,product_id,sku,name,image_url,unit_price_paise,quantity,tax_paise,total_paise) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)', [order.id, product.id, product.sku, product.name, product.media?.[0]?.url || null, product.price_paise, item.quantity, Math.round(product.price_paise * item.quantity * .18), Math.round(product.price_paise * item.quantity * 1.18)]); await client.query(`UPDATE products SET stock=stock-$1,stock_mode=CASE WHEN stock-$1<=0 THEN 'out_of_stock'::stock_mode WHEN stock-$1<=low_stock_threshold THEN 'low_stock'::stock_mode ELSE stock_mode END,updated_at=now() WHERE id=$2`, [item.quantity, item.productId]) }
    await client.query("INSERT INTO order_events(order_id,status,note) VALUES($1,'new','Order placed by customer')", [order.id])
    await client.query(`INSERT INTO notifications(role_target,kind,title,body,data) VALUES('admin','new_order',$1,$2,$3)`, [`New order #${order.order_number}`, `${req.user!.name} placed an order for ₹${(total/100).toFixed(2)}`, JSON.stringify({ orderId: order.id, orderNumber: order.order_number, customerName: req.user!.name, totalPaise: total, paymentStatus: order.payment_status, products: found.rows.map((p) => p.name), timestamp: order.created_at })])
    await audit(client, req, 'order.create', 'order', order.id, undefined, order)
    await client.query('COMMIT')
    io.to('admins').emit('order:new', { orderNumber: order.order_number, customerName: req.user!.name, totalPaise: total, paymentStatus: order.payment_status, products: found.rows.map((p) => p.name), timestamp: order.created_at })
    res.status(201).json({ order })
  } catch (error) { await client.query('ROLLBACK'); throw error } finally { client.release() }
}))
app.get('/api/orders', authenticate, asyncRoute(async (req, res) => { const result = await pool.query('SELECT o.*,json_agg(oi.*) items FROM orders o LEFT JOIN order_items oi ON oi.order_id=o.id WHERE o.user_id=$1 GROUP BY o.id ORDER BY o.created_at DESC', [req.user!.id]); res.json({ orders: result.rows }) }))
app.get('/api/orders/:id/invoice', authenticate, asyncRoute(async (req,res) => { const result=await pool.query('SELECT o.*,u.name customer_name,u.email customer_email,json_agg(oi.* ORDER BY oi.id) items FROM orders o JOIN users u ON u.id=o.user_id JOIN order_items oi ON oi.order_id=o.id WHERE o.id=$1 AND o.user_id=$2 GROUP BY o.id,u.name,u.email',[req.params.id,req.user!.id]); if(!result.rowCount) return res.status(404).json({error:'Invoice not found'}); res.setHeader('Content-Disposition',`attachment; filename="invoice-${result.rows[0].order_number}.json"`); res.json({invoice:result.rows[0],seller:{name:'Rare & Real Botanics',country:'IN'}}) }))
app.post('/api/orders/:id/cancel', authenticate, asyncRoute(async (req, res) => {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const result = await client.query("UPDATE orders SET status='cancelled',cancelled_at=now(),updated_at=now() WHERE id=$1 AND user_id=$2 AND status IN ('new','confirmed','processing') AND cancellable_until>now() RETURNING *", [req.params.id, req.user!.id])
    if (!result.rowCount) { await client.query('ROLLBACK'); return res.status(409).json({ error: 'Order can no longer be cancelled' }) }
    await client.query('UPDATE products p SET stock=p.stock+oi.quantity,stock_mode=CASE WHEN p.stock+oi.quantity>p.low_stock_threshold THEN \'in_stock\'::stock_mode ELSE p.stock_mode END FROM order_items oi WHERE oi.order_id=$1 AND oi.product_id=p.id', [req.params.id])
    await client.query("INSERT INTO order_events(order_id,status,note) VALUES($1,'cancelled','Cancelled by customer')", [req.params.id])
    await audit(client, req, 'order.cancel', 'order', String(req.params.id), undefined, result.rows[0])
    await client.query('COMMIT')
    io.to('admins').emit('order:cancelled', result.rows[0]); res.json({ order: result.rows[0] })
  } catch (error) { await client.query('ROLLBACK'); throw error } finally { client.release() }
}))
app.post('/api/orders/:id/return-request', authenticate, asyncRoute(async (req, res) => {
  const input = z.object({ reason: z.string().min(10).max(600), items: z.array(z.uuid()).min(1) }).parse(req.body)
  const order = await pool.query("SELECT * FROM orders WHERE id=$1 AND user_id=$2 AND status='delivered' AND updated_at>now()-interval '14 days'", [req.params.id, req.user!.id])
  if (!order.rowCount) return res.status(409).json({ error: 'This order is not eligible for a return' })
  await pool.query("INSERT INTO notifications(role_target,kind,title,body,data) VALUES('support','return_requested',$1,$2,$3)", [`Return requested · ${order.rows[0].order_number}`, input.reason, JSON.stringify({ orderId: req.params.id, itemIds: input.items })])
  io.to('admins').emit('return:requested', { orderId: req.params.id, orderNumber: order.rows[0].order_number, reason: input.reason })
  res.status(202).json({ message: 'Return request received. Our care team will reply within one working day.' })
}))

app.post('/api/payments/razorpay/order', authenticate, asyncRoute(async (req, res) => {
  if (!config.razorpayKey || !config.razorpaySecret) return res.status(503).json({ error: 'Payment provider is not configured' })
  const input = z.object({ orderId: z.uuid() }).parse(req.body)
  const found = await pool.query('SELECT * FROM orders WHERE id=$1 AND user_id=$2 AND payment_status=$3', [input.orderId, req.user!.id, 'pending'])
  if (!found.rowCount) return res.status(404).json({ error: 'Payable order not found' })
  const order = found.rows[0]
  const response = await fetch('https://api.razorpay.com/v1/orders', { method: 'POST', headers: { Authorization: `Basic ${Buffer.from(`${config.razorpayKey}:${config.razorpaySecret}`).toString('base64')}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ amount: order.total_paise, currency: 'INR', receipt: order.order_number, notes: { internalOrderId: order.id } }) })
  if (!response.ok) throw Object.assign(new Error('Unable to initialise payment'), { status: 502 })
  const providerOrder = await response.json() as { id: string }
  await pool.query("UPDATE orders SET payment_provider='razorpay',payment_reference=$1 WHERE id=$2", [providerOrder.id, order.id])
  res.json({ key: config.razorpayKey, providerOrder, internalOrderId: order.id })
}))
app.post('/api/payments/razorpay/verify', authenticate, asyncRoute(async (req, res) => {
  const input = z.object({ internalOrderId: z.uuid(), razorpay_order_id: z.string(), razorpay_payment_id: z.string(), razorpay_signature: z.string() }).parse(req.body)
  const expected = crypto.createHmac('sha256', config.razorpaySecret).update(`${input.razorpay_order_id}|${input.razorpay_payment_id}`).digest('hex')
  if (expected.length !== input.razorpay_signature.length || !crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(input.razorpay_signature))) return res.status(400).json({ error: 'Payment signature verification failed' })
  const result = await pool.query("UPDATE orders SET payment_status='paid',payment_reference=$1,status='confirmed',updated_at=now() WHERE id=$2 AND user_id=$3 RETURNING *", [input.razorpay_payment_id, input.internalOrderId, req.user!.id])
  io.to(`user:${req.user!.id}`).emit('order:updated', result.rows[0]); io.to('admins').emit('payment:successful', result.rows[0]); res.json({ order: result.rows[0] })
}))

const adminRoles: Role[] = ['support','catalogue_manager','fulfilment','admin','super_admin']
app.get('/api/admin/dashboard', authenticate, allow(...adminRoles), asyncRoute(async (_req, res) => { const [revenue, statuses, customers, lowStock] = await Promise.all([pool.query("SELECT COALESCE(sum(total_paise),0) revenue,count(*) orders FROM orders WHERE payment_status='paid' AND created_at>=date_trunc('month',now())"), pool.query('SELECT status,count(*) FROM orders GROUP BY status'), pool.query("SELECT count(*) total,count(*) FILTER (WHERE created_at>=date_trunc('month',now())) new FROM users WHERE role='customer'"), pool.query('SELECT id,name,sku,stock,low_stock_threshold FROM products WHERE state=$1 AND stock<=low_stock_threshold ORDER BY stock', ['active'])]); res.json({ revenue: revenue.rows[0], orderStatuses: statuses.rows, customers: customers.rows[0], lowStock: lowStock.rows }) }))
app.get('/api/admin/orders', authenticate, allow(...adminRoles), asyncRoute(async (req, res) => { const state = z.string().optional().parse(req.query.status); const result = await pool.query(`SELECT o.*,u.name customer_name,u.email customer_email,json_agg(oi.*) items FROM orders o JOIN users u ON u.id=o.user_id LEFT JOIN order_items oi ON oi.order_id=o.id WHERE ($1::text IS NULL OR o.status::text=$1) GROUP BY o.id,u.name,u.email ORDER BY o.created_at DESC LIMIT 100`, [state || null]); res.json({ orders: result.rows }) }))
app.patch('/api/admin/orders/:id/status', authenticate, allow('fulfilment','admin','super_admin'), asyncRoute(async (req, res) => { const status = z.enum(['confirmed','processing','packed','shipped','out_for_delivery','delivered','cancelled','returned','refunded']).parse(req.body.status); const client = await pool.connect(); try { await client.query('BEGIN'); const before = await client.query('SELECT * FROM orders WHERE id=$1 FOR UPDATE', [req.params.id]); if (!before.rowCount) return res.status(404).json({ error: 'Order not found' }); const updated = await client.query('UPDATE orders SET status=$1,tracking_number=COALESCE($2,tracking_number),updated_at=now() WHERE id=$3 RETURNING *', [status, req.body.trackingNumber || null, req.params.id]); await client.query('INSERT INTO order_events(order_id,status,actor_id,note) VALUES($1,$2,$3,$4)', [req.params.id,status,req.user!.id,req.body.note || null]); await client.query('INSERT INTO notifications(user_id,kind,title,body,data) SELECT user_id,$1,$2,$3,$4 FROM orders WHERE id=$5', [`order_${status}`,`Order ${status.replaceAll('_',' ')}`,`Your Rare & Real order is now ${status.replaceAll('_',' ')}.`,JSON.stringify({ orderId:req.params.id,status }),req.params.id]); await audit(client,req,'order.status_update','order',String(req.params.id),before.rows[0],updated.rows[0]); await client.query('COMMIT'); io.to(`user:${updated.rows[0].user_id}`).emit('order:updated',updated.rows[0]); res.json({ order: updated.rows[0] }) } catch(error) { await client.query('ROLLBACK'); throw error } finally { client.release() } }))
app.post('/api/admin/orders/:id/refund', authenticate, allow('admin','super_admin'), asyncRoute(async (req,res) => {
  if(!config.razorpayKey||!config.razorpaySecret) return res.status(503).json({error:'Payment provider is not configured'})
  const input=z.object({amountPaise:z.number().int().positive().optional(),reason:z.string().min(4).max(240)}).parse(req.body)
  const found=await pool.query("SELECT * FROM orders WHERE id=$1 AND payment_status='paid' AND payment_provider='razorpay'",[req.params.id])
  if(!found.rowCount) return res.status(409).json({error:'Order is not eligible for a Razorpay refund'})
  const order=found.rows[0]; const amount=input.amountPaise||order.total_paise
  if(amount>order.total_paise) return res.status(400).json({error:'Refund cannot exceed the captured amount'})
  const response=await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(order.payment_reference)}/refund`,{method:'POST',headers:{Authorization:`Basic ${Buffer.from(`${config.razorpayKey}:${config.razorpaySecret}`).toString('base64')}`,'Content-Type':'application/json'},body:JSON.stringify({amount,notes:{reason:input.reason,orderId:order.id}})})
  if(!response.ok) throw Object.assign(new Error('Refund provider rejected the request'),{status:502})
  const refund=await response.json() as {id:string}
  const updated=await pool.query("UPDATE orders SET payment_status='refunded',status='refunded',metadata=metadata||$1::jsonb,updated_at=now() WHERE id=$2 RETURNING *",[JSON.stringify({refundId:refund.id,refundAmountPaise:amount,refundReason:input.reason}),order.id])
  await pool.query("INSERT INTO order_events(order_id,status,actor_id,note) VALUES($1,'refunded',$2,$3)",[order.id,req.user!.id,input.reason])
  io.to(`user:${order.user_id}`).emit('order:updated',updated.rows[0]); res.json({order:updated.rows[0],refund})
}))
app.get('/api/admin/products', authenticate, allow('catalogue_manager','admin','super_admin'), asyncRoute(async (_req,res) => { const result=await pool.query('SELECT p.*,c.name category FROM products p LEFT JOIN categories c ON c.id=p.category_id ORDER BY p.updated_at DESC'); res.json({products:result.rows}) }))
app.post('/api/admin/products', authenticate, allow('catalogue_manager','admin','super_admin'), asyncRoute(async (req, res) => { const input = z.object({ name:z.string().min(2),slug:z.string().regex(/^[a-z0-9-]+$/),description:z.string().min(20),sku:z.string().min(3),pricePaise:z.number().int().nonnegative(),stock:z.number().int().nonnegative(),ingredients:z.array(z.record(z.string(),z.unknown())).default([]),media:z.array(z.object({ url:z.url(),alt:z.string().max(160) })).max(12).default([]) }).parse(req.body); const result = await pool.query('INSERT INTO products(name,slug,description,sku,price_paise,stock,ingredients,media) VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *',[input.name,input.slug,input.description,input.sku,input.pricePaise,input.stock,JSON.stringify(input.ingredients),JSON.stringify(input.media)]); await pool.query('INSERT INTO audit_logs(actor_id,action,entity_type,entity_id,after_data,ip,user_agent,request_id) VALUES($1,$2,$3,$4,$5,$6,$7,$8)',[req.user!.id,'product.create','product',result.rows[0].id,JSON.stringify(result.rows[0]),req.ip,req.get('user-agent'),req.requestId]); res.status(201).json({ product:result.rows[0] }) }))
app.patch('/api/admin/products/:id', authenticate, allow('catalogue_manager','admin','super_admin'), asyncRoute(async (req,res) => { const input=z.object({name:z.string().min(2).optional(),description:z.string().min(20).optional(),pricePaise:z.number().int().nonnegative().optional(),stock:z.number().int().nonnegative().optional(),state:z.enum(['draft','scheduled','active','archived']).optional(),launchAt:z.iso.datetime().nullable().optional(),version:z.number().int().positive()}).parse(req.body); const before=await pool.query('SELECT * FROM products WHERE id=$1',[req.params.id]); if(!before.rowCount) return res.status(404).json({error:'Product not found'}); const result=await pool.query('UPDATE products SET name=COALESCE($1,name),description=COALESCE($2,description),price_paise=COALESCE($3,price_paise),stock=COALESCE($4,stock),state=COALESCE($5,state),launch_at=COALESCE($6,launch_at),version=version+1,updated_at=now() WHERE id=$7 AND version=$8 RETURNING *',[input.name||null,input.description||null,input.pricePaise??null,input.stock??null,input.state||null,input.launchAt??null,req.params.id,input.version]); if(!result.rowCount) return res.status(409).json({error:'Product was changed by another administrator. Refresh and try again.'}); io.emit('catalogue:updated',{productId:req.params.id,version:result.rows[0].version}); res.json({product:result.rows[0]}) }))
app.post('/api/admin/products/:id/duplicate', authenticate, allow('catalogue_manager','admin','super_admin'), asyncRoute(async (req,res) => { const suffix=crypto.randomBytes(3).toString('hex'); const result=await pool.query("INSERT INTO products(category_id,name,slug,subtitle,description,benefit,state,price_paise,compare_at_paise,currency,sku,size,stock,low_stock_threshold,ingredients,benefits,usage,specifications,media,seo) SELECT category_id,name||' Copy',slug||'-copy-'||$1,subtitle,description,benefit,'draft',price_paise,compare_at_paise,currency,sku||'-'||upper($1),size,0,low_stock_threshold,ingredients,benefits,usage,specifications,media,seo FROM products WHERE id=$2 RETURNING *",[suffix,req.params.id]); if(!result.rowCount) return res.status(404).json({error:'Product not found'}); res.status(201).json({product:result.rows[0]}) }))
app.post('/api/admin/products/:id/archive', authenticate, allow('catalogue_manager','admin','super_admin'), asyncRoute(async (req,res) => { const result=await pool.query("UPDATE products SET state='archived',archived_at=now(),version=version+1,updated_at=now() WHERE id=$1 RETURNING *",[req.params.id]); if(!result.rowCount) return res.status(404).json({error:'Product not found'}); io.emit('catalogue:updated',{productId:req.params.id,state:'archived'}); res.json({product:result.rows[0]}) }))
app.post('/api/admin/products/:id/restore', authenticate, allow('catalogue_manager','admin','super_admin'), asyncRoute(async (req,res) => { const result=await pool.query("UPDATE products SET state='draft',archived_at=null,version=version+1,updated_at=now() WHERE id=$1 AND state='archived' RETURNING *",[req.params.id]); if(!result.rowCount) return res.status(409).json({error:'Only archived products can be restored'}); res.json({product:result.rows[0]}) }))
app.get('/api/admin/cms', authenticate, allow('catalogue_manager','admin','super_admin'), asyncRoute(async (_req,res) => { const result=await pool.query('SELECT * FROM cms_entries ORDER BY updated_at DESC'); res.json({entries:result.rows}) }))
app.put('/api/admin/cms/:key', authenticate, allow('catalogue_manager','admin','super_admin'), asyncRoute(async (req,res) => { const input=z.object({type:z.string().min(2).max(50),title:z.string().max(180).optional(),content:z.record(z.string(),z.unknown()),state:z.enum(['draft','scheduled','active','archived']).default('draft'),publishAt:z.iso.datetime().nullable().optional()}).parse(req.body); const result=await pool.query('INSERT INTO cms_entries(key,type,title,content,state,publish_at,updated_by) VALUES($1,$2,$3,$4,$5,$6,$7) ON CONFLICT(key) DO UPDATE SET type=$2,title=$3,content=$4,state=$5,publish_at=$6,updated_by=$7,version=cms_entries.version+1,updated_at=now() RETURNING *',[req.params.key,input.type,input.title||null,JSON.stringify(input.content),input.state,input.publishAt||null,req.user!.id]); io.emit('cms:updated',{key:req.params.key,version:result.rows[0].version}); res.json({entry:result.rows[0]}) }))

io.use((socket, next) => { try { const token = socket.handshake.auth.token || socket.request.headers.cookie?.match(/rr_access=([^;]+)/)?.[1]; if (!token) return next(new Error('Authentication required')); const payload = jwt.verify(decodeURIComponent(token), config.accessSecret) as JwtPayload; socket.data.user = { id: payload.sub, role: payload.role }; next() } catch { next(new Error('Invalid session')) } })
io.on('connection', (socket) => { const user = socket.data.user as { id: string; role: Role }; socket.join(`user:${user.id}`); if (adminRoles.includes(user.role)) socket.join('admins'); socket.emit('realtime:ready', { connectedAt: new Date().toISOString() }) })

app.use((_req, res) => res.status(404).json({ error: 'Endpoint not found' }))
app.use((error: unknown, req: Request, res: Response, _next: NextFunction) => {
  const err = error as { status?: number; message?: string; issues?: unknown }
  if (error instanceof z.ZodError) return res.status(400).json({ error: 'Validation failed', fields: error.flatten(), requestId: req.requestId })
  const status = err.status || 500
  if (status >= 500) console.error(JSON.stringify({ level:'error',requestId:req.requestId,message:err.message,stack:(error as Error).stack }))
  res.status(status).json({ error: status >= 500 ? 'An unexpected error occurred' : err.message, requestId: req.requestId })
})

server.listen(config.port, () => console.info(`Rare & Real API listening on http://localhost:${config.port}`))
export { app, server, pool }
