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
      const current = this.products[index]

      this.products[index] = {
        ...current,
        description: data.description ?? current.description,
        price:
          data.price !== undefined
            ? new Decimal(data.price.toString())
            : current.price,
        cost:
          data.cost !== undefined
            ? new Decimal(data.cost.toString())
            : current.cost,
        stock: data.stock !== undefined ? data.stock : current.stock,
        stock_type: data.stock_type ?? current.stock_type,
        updated_at: data.updated_at,
      }
    }
  }

  async findById(id: string) {
    return this.products.find((p) => p.id === id) || null
  }

  async clearSold(id: string) {
    const index = this.products.findIndex((p) => p.id === id)

    if (index >= 0) {
      this.products[index].is_sold = false
    }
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

  async softDelete(id: string) {
    const index = this.products.findIndex((p) => p.id === id)

    if (index >= 0) {
      this.products[index].deleted_at = new Date()
    }
  }

  async findAll(data: IProductFindInput) {
    return this.products.filter((product) => {
      if (product.deleted_at !== null) {
        return false
      }

      // is_sold indefinido significa sem filtro, como no Prisma
      if (data.is_sold !== undefined && product.is_sold !== data.is_sold) {
        return false
      }

      if (
        data.search &&
        !product.description.toLowerCase().includes(data.search.toLowerCase())
      ) {
        return false
      }

      return true
    })
  }
}
