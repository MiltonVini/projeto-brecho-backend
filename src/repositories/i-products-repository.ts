import { Prisma, Product, StockType } from '@prisma/client'

export interface ProductUpdateInput {
  id: string
  description: string
  price: number
  cost: number
  updated_at: Date
}

export type IProductFindInput = {
  is_sold?: boolean
}

export interface IProductRepository {
  create(data: Prisma.ProductCreateInput): Promise<Product>
  update(data: ProductUpdateInput): Promise<void>
  findById(id: string): Promise<Product | null>
  findManyByIds(ids: string[]): Promise<Product[]>
  updateToSold(id: string): Promise<void>
  findProductStockType(id: string): Promise<StockType | null>
  findAll(data: IProductFindInput): Promise<Product[]>
}
