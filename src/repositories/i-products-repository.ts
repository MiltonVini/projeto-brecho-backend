import { Product, StockType } from '@prisma/client'

export interface IProductCreateInput {
  description: string
  price: number
  cost: number
  stock?: number | null
  stock_type: StockType
  user_id: string
}

export interface ProductUpdateInput {
  id: string
  user_id: string
  description?: string
  price?: number
  cost?: number
  stock?: number | null
  stock_type?: StockType
  is_sold?: boolean
  updated_at: Date
}

export type IProductFindInput = {
  user_id: string
  is_sold?: boolean
  search?: string
}

export interface IProductRepository {
  create(data: IProductCreateInput): Promise<Product>
  update(data: ProductUpdateInput): Promise<void>
  findById(id: string, user_id: string): Promise<Product | null>
  findManyByIds(ids: string[], user_id: string): Promise<Product[]>
  softDelete(id: string, user_id: string): Promise<void>
  findAll(data: IProductFindInput): Promise<Product[]>
}
