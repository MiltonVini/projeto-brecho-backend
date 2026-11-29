import { randomUUID } from 'crypto'
import {
  IProductRepository,
  IProductFindInput,
  ProductUpdateInput,
} from '../i-products-repository'
import { Prisma, Product } from '@prisma/client'
import { IProductSaleUpdate } from '../i-sales-repository'
import { Decimal } from '@prisma/client/runtime/library'

export class InMemoryProductRepository implements IProductRepository {
  private products: Product[] = []

  async create(data: Prisma.ProductCreateInput) {
    const product: Product = {
      id: randomUUID(),
      description: data.description,
      price: new Decimal(data.price.toString()),
      cost: new Decimal(data.cost.toString()),
      stock: data.stock ?? null,
      stock_type: data.stock_type,
      created_at: new Date(),
      updated_at: new Date(),
      deleted_at: null,
      is_sold: false,
    }

    this.products.push(product)
    return product
  }

  async update(data: ProductUpdateInput) {
    const index = this.products.findIndex((p) => p.id === data.id)

    if (index >= 0) {
      this.products[index] = {
        ...this.products[index],
        description: data.description,
        price: new Decimal(data.price.toString()),
        cost: new Decimal(data.cost.toString()),
        updated_at: data.updated_at,
      }
    }
  }

  async findById(id: string) {
    return this.products.find((p) => p.id === id) || null
  }

  async findManyByIds(ids: string[]) {
    return this.products.filter(
      (p) => ids.includes(p.id) && p.deleted_at === null,
    )
  }

  async findProductStockType(id: string) {
    const product = this.products.find((p) => p.id === id)
    return product?.stock_type || null
  }

  async updateToSold(id: string) {
    const index = this.products.findIndex((p) => p.id === id)
    if (index >= 0) {
      this.products[index].is_sold = true
    }
  }

  // espelha o efeito que o repositorio Prisma aplica dentro da transacao
  applySaleUpdate(update: IProductSaleUpdate) {
    const index = this.products.findIndex((p) => p.id === update.id)

    if (index >= 0) {
      this.products[index] = {
        ...this.products[index],
        stock: update.stock,
        is_sold: update.is_sold,
      }
    }
  }

  async findAll(data: IProductFindInput) {
    return this.products.filter((p) => p.is_sold === data.is_sold)
  }
}
