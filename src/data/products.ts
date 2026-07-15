export type Product = {
  id: string
  name: string
  subtitle: string
  category: 'Serums' | 'Moisturisers' | 'Cleansers' | 'Mists' | 'Oils'
  price: number
  compareAt?: number
  rating: number
  reviews: number
  image: string
  hoverImage?: string
  badge?: string
  size: string
  stock: number
  description: string
  benefit: string
  ingredients: string[]
  featured?: boolean
}

export const products: Product[] = [
  {
    id: 'verdant-renewal-serum',
    name: 'Verdant Renewal Serum',
    subtitle: 'Barrier repair · luminous resilience',
    category: 'Serums',
    price: 2890,
    rating: 4.9,
    reviews: 184,
    image: '/images/product-serum.jpg',
    hoverImage: '/images/hero-botanical.jpg',
    badge: 'Bestseller',
    size: '30 ml',
    stock: 24,
    description: 'A concentrated botanical serum designed to strengthen the skin barrier, soften fine lines and restore calm luminosity without heaviness.',
    benefit: 'Clinically shown to support a 42% stronger moisture barrier in 28 days.',
    ingredients: ['Bakuchiol 1%', 'Centella Asiatica', 'Ectoin', 'Snow Mushroom'],
    featured: true,
  },
  {
    id: 'cloud-restoration-cream',
    name: 'Cloud Restoration Cream',
    subtitle: 'Deep comfort · weightless hydration',
    category: 'Moisturisers',
    price: 2450,
    rating: 4.8,
    reviews: 126,
    image: '/images/product-cream.jpg',
    hoverImage: '/images/ritual-model.jpg',
    badge: 'New',
    size: '50 g',
    stock: 18,
    description: 'An airy ceramide cream that melts into skin, cushioning dryness while supporting a balanced, resilient microbiome.',
    benefit: 'Long-lasting hydration with a soft, non-occlusive finish.',
    ingredients: ['Ceramide Complex', 'Oat Lipids', 'Beta Glucan', 'Meadowfoam'],
    featured: true,
  },
  {
    id: 'midnight-recovery-oil',
    name: 'Midnight Recovery Oil',
    subtitle: 'Overnight repair · supple radiance',
    category: 'Oils',
    price: 2680,
    rating: 4.9,
    reviews: 98,
    image: '/images/product-oil.jpg',
    hoverImage: '/images/ingredients-editorial.jpg',
    badge: 'Ritual favourite',
    size: '30 ml',
    stock: 7,
    description: 'A silken, fast-absorbing oil blend that works in harmony with the skin’s overnight renewal cycle.',
    benefit: 'Wake to visibly rested, supple and even-looking skin.',
    ingredients: ['Rosehip CO₂', 'Blue Tansy', 'Squalane', 'Sea Buckthorn'],
    featured: true,
  },
  {
    id: 'mineral-milk-cleanser',
    name: 'Mineral Milk Cleanser',
    subtitle: 'Gentle cleanse · balanced comfort',
    category: 'Cleansers',
    price: 1650,
    rating: 4.7,
    reviews: 73,
    image: '/images/product-cleanser.jpg',
    hoverImage: '/images/product-mist.jpg',
    size: '120 ml',
    stock: 38,
    description: 'A pH-balanced milky cleanser that removes sunscreen, makeup and daily buildup without disrupting the skin barrier.',
    benefit: 'Clean, comfortable skin—never tight or stripped.',
    ingredients: ['Colloidal Oat', 'Kaolin Milk', 'Allantoin', 'Aloe Vera'],
    featured: true,
  },
  {
    id: 'living-water-essence',
    name: 'Living Water Essence',
    subtitle: 'Mineral hydration · instant calm',
    category: 'Mists',
    price: 1890,
    rating: 4.8,
    reviews: 61,
    image: '/images/product-mist.jpg',
    hoverImage: '/images/product-serum.jpg',
    badge: 'New',
    size: '80 ml',
    stock: 31,
    description: 'A micro-fine essence mist rich in mineral ferment and polyglutamic acid to replenish dehydrated skin throughout the day.',
    benefit: 'Immediately refreshes and helps skin retain moisture.',
    ingredients: ['Mineral Ferment', 'Polyglutamic Acid', 'Green Tea', 'Panthenol'],
  },
  {
    id: 'clarity-concentrate',
    name: 'Clarity Concentrate',
    subtitle: 'Pore refining · clear equilibrium',
    category: 'Serums',
    price: 2250,
    rating: 4.6,
    reviews: 48,
    image: '/images/product-serum.jpg',
    hoverImage: '/images/ingredients-editorial.jpg',
    size: '30 ml',
    stock: 12,
    description: 'A gentle daily clarifying concentrate for congested skin, balancing visible oiliness while respecting barrier health.',
    benefit: 'Refines texture and the look of pores without sensitising skin.',
    ingredients: ['Azelaic Acid Derivative', 'Willowherb', 'Zinc PCA', 'Prebiotics'],
  },
  {
    id: 'ritual-duo',
    name: 'The Renewal Ritual',
    subtitle: 'Serum + cream · complete restoration',
    category: 'Moisturisers',
    price: 4690,
    compareAt: 5340,
    rating: 5,
    reviews: 42,
    image: '/images/hero-botanical.jpg',
    hoverImage: '/images/product-cream.jpg',
    badge: 'Save 12%',
    size: '2 full sizes',
    stock: 9,
    description: 'Our essential two-step ritual for resilient, deeply hydrated and naturally luminous skin.',
    benefit: 'A complete morning and evening ritual in two intuitive steps.',
    ingredients: ['Verdant Renewal Serum', 'Cloud Restoration Cream'],
  },
  {
    id: 'discovery-edit',
    name: 'The Discovery Edit',
    subtitle: 'Five formulas · fourteen rituals',
    category: 'Serums',
    price: 1950,
    rating: 4.9,
    reviews: 89,
    image: '/images/ingredients-editorial.jpg',
    hoverImage: '/images/product-oil.jpg',
    badge: 'Online exclusive',
    size: '5 minis',
    stock: 15,
    description: 'Meet the Rare & Real ritual with five travel-sized formulas curated for two weeks of conscious care.',
    benefit: 'Find your ideal ritual before committing to full sizes.',
    ingredients: ['5 travel sizes', 'Organic cotton ritual cloth', 'Ritual guide'],
  },
]

export const formatPrice = (price: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(price)

export const orders = [
  { id: 'RR-240718', date: '12 Jul 2026', total: 5340, status: 'Shipped', progress: 72, items: 2 },
  { id: 'RR-240391', date: '02 Jun 2026', total: 2680, status: 'Delivered', progress: 100, items: 1 },
  { id: 'RR-239882', date: '18 Apr 2026', total: 4540, status: 'Delivered', progress: 100, items: 2 },
]
