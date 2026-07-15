import { describe, expect, it } from 'vitest'
import { formatPrice, products } from './products'

describe('product catalogue', () => {
  it('has unique, URL-safe product identifiers', () => {
    const ids = products.map((product) => product.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids.every((id) => /^[a-z0-9-]+$/.test(id))).toBe(true)
  })

  it('never exposes negative pricing or inventory', () => {
    expect(products.every((product) => product.price > 0 && product.stock >= 0)).toBe(true)
  })

  it('formats Indian Rupee pricing for the storefront', () => {
    expect(formatPrice(2890)).toContain('2,890')
    expect(formatPrice(2890)).toMatch(/₹|INR/)
  })
})
