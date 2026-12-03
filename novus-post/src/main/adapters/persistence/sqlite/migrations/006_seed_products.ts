import type Database from 'better-sqlite3'
import type { Migration } from './index'

interface SeedProduct {
  code: string
  name: string
  category: string
  costPrice: number
  salePrice: number
  stock: number
  minStock: number
  maxStock: number
  unit: string
  imageUrl: string | null
  description: string
}

const SEED_CATEGORIES = [
  { name: 'Bebidas y Refrescos', description: 'Gaseosas, jugos, aguas minerales y cervezas' },
  { name: 'Lácteos y Huevos', description: 'Leche, quesos, cremas, mantequilla y huevos frescos' },
  {
    name: 'Abarrotes y Despensa',
    description: 'Arroz, frijol, aceites, pastas, enlatados y condimentos'
  },
  { name: 'Snacks y Golosinas', description: 'Papas, frituras, galletas y chocolates' },
  { name: 'Panadería y Dulces', description: 'Pan de caja, pan dulce, donas y tostadas' },
  { name: 'Limpieza del Hogar', description: 'Detergentes, suavizantes, cloro y papel higiénico' },
  { name: 'Cuidado Personal', description: 'Jabón corporal, shampoo, pasta dental y desodorantes' },
  { name: 'Frutas y Verduras', description: 'Frutas frescas y hortalizas por kilogramo' },
  { name: 'Carnicería y Charcutería', description: 'Carnes, embutidos y productos de charcutería' },
  { name: 'Frutas y Hortalizas', description: 'Frutas, verduras y hortalizas frescas' },
  { name: 'Granos y Legumbres', description: 'Arroz, caraotas, lentejas y otros granos' },
  { name: 'Mascotas', description: 'Alimentos y artículos para mascotas' }
]

const SEED_PRODUCTS: SeedProduct[] = [
  {
    code: '7501055300075',
    name: 'Coca-Cola Original 600ml Desechable',
    category: 'Bebidas y Refrescos',
    costPrice: 16.5,
    salePrice: 22.0,
    stock: 48,
    minStock: 12,
    maxStock: 120,
    unit: 'Pieza (pza)',
    imageUrl: null,
    description: 'Refresco clásico sabor cola en botella PET desechable'
  },
  {
    code: '7501020512341',
    name: 'Leche Entera Alpura Clásica 1L',
    category: 'Lácteos y Huevos',
    costPrice: 20.0,
    salePrice: 27.5,
    stock: 42,
    minStock: 12,
    maxStock: 96,
    unit: 'Litro (lt)',
    imageUrl: null,
    description: 'Leche entera pasteurizada adicionada con vitaminas A y D'
  },
  {
    code: '7501018310012',
    name: 'Arroz Grano Largo Valle Verde 1kg',
    category: 'Abarrotes y Despensa',
    costPrice: 19.5,
    salePrice: 28.0,
    stock: 50,
    minStock: 15,
    maxStock: 100,
    unit: 'Kilogramo (kg)',
    imageUrl: null,
    description: 'Arroz súper extra blanco de primera calidad'
  },
  {
    code: '7501011122334',
    name: 'Papas Sabritas Sal 45g',
    category: 'Snacks y Golosinas',
    costPrice: 14.5,
    salePrice: 21.0,
    stock: 60,
    minStock: 15,
    maxStock: 120,
    unit: 'Pieza (pza)',
    imageUrl: null,
    description: 'Papas fritas con sal de grano clásica'
  },
  {
    code: '7501000111209',
    name: 'Pan Blanco Bimbo Grande 680g',
    category: 'Panadería y Dulces',
    costPrice: 37.0,
    salePrice: 50.0,
    stock: 28,
    minStock: 8,
    maxStock: 50,
    unit: 'Pieza (pza)',
    imageUrl: null,
    description: 'Pan de caja tradicional con leche'
  }
]

export function seedDemoCatalogCategories(db: Database.Database): void {
  const now = new Date().toISOString()
  const insertCategory = db.prepare(
    `INSERT OR IGNORE INTO categories (id, name, description, active, deleted, created_at, updated_at)
     VALUES (?, ?, ?, 1, 0, ?, ?)`
  )

  for (let i = 0; i < SEED_CATEGORIES.length; i++) {
    const category = SEED_CATEGORIES[i]
    insertCategory.run(`cat-seed-${i + 1}`, category.name, category.description, now, now)
  }
}

export function seedDemoCatalogProducts(db: Database.Database): void {
  const now = new Date().toISOString()
  const insertProduct = db.prepare(
    `INSERT OR IGNORE INTO products (
      id, code, name, category, cost_price, sale_price, stock, min_stock, max_stock,
      unit, has_tax, active, deleted, description, image_url, created_at, updated_at
    ) VALUES (
      ?, ?, ?, ?, ?, ?, ?, ?, ?,
      ?, 1, 1, 0, ?, ?, ?, ?
    )`
  )

  for (let i = 0; i < SEED_PRODUCTS.length; i++) {
    const product = SEED_PRODUCTS[i]
    insertProduct.run(
      `prod-seed-${i + 1}`,
      product.code,
      product.name,
      product.category,
      product.costPrice,
      product.salePrice,
      product.stock,
      product.minStock,
      product.maxStock,
      product.unit,
      product.description,
      product.imageUrl,
      now,
      now
    )
  }
}

export const migration006SeedProducts: Migration = {
  version: 6,
  name: 'seed_5_products',
  up(db: Database.Database): void {
    seedDemoCatalogCategories(db)
    seedDemoCatalogProducts(db)
  }
}
