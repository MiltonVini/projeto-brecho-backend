import { Prisma, Product, StockType } from '@prisma/client'

export interface ProductUpdateInput {
  id: string
  description?: string
  price?: number
  cost?: number
  stock?: number | null
  stock_type?: StockType
  updated_at: Date
}

export type IProductFindInput = {
  is_sold?: boolean
  search?: string
}

export interface IProductRepository {
  create(data: Prisma.ProductCreateInput): Promise<Product>
  update(data: ProductUpdateInput): Promise<void>
  findById(id: string): Promise<Product | null>
  findManyByIds(ids: string[]): Promise<Product[]>
  softDelete(id: string): Promise<void>
  updateToSold(id: string): Promise<void>
  clearSold(id: string): Promise<void>
  findProductStockType(id: string): Promise<StockType | null>
  findAll(data: IProductFindInput): Promise<Product[]>
}
