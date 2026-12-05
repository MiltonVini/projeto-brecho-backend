import { randomUUID } from 'crypto'
import {
  IProductRepository,
  IProductFindInput,
  ProductUpdateInput,
  IProductCreateInput,
} from '../i-products-repository'
import { Product } from '@prisma/client'
import { IProductSaleUpdate } from '../i-sales-repository'
import { Decimal } from '@prisma/client/runtime/library'

export class InMemoryProductRepository implements IProductRepository {
  private products: Product[] = []

  async create(data: IProductCreateInput) {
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
      user_id: data.user_id,
    }

    this.products.push(product)
    return product
  }

  async update(data: ProductUpdateInput) {
    const index = this.products.findIndex(
      (p) => p.id === data.id && p.user_id === data.user_id,
    )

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
        is_sold: data.is_sold ?? current.is_sold,
        updated_at: data.updated_at,
      }
    }
  }

  async findById(id: string, user_id: string) {
    return (
      this.products.find((p) => p.id === id && p.user_id === user_id) || null
    )
  }

  async findManyByIds(ids: string[], user_id: string) {
    return this.products.filter(
      (p) =>
        ids.includes(p.id) && p.user_id === user_id && p.deleted_at === null,
    )
  }

  // espelha o efeito que o repositorio Prisma aplica dentro da transacao
  applySaleUpdate(update: IProductSaleUpdate, user_id: string) {
    const index = this.products.findIndex(
      (p) => p.id === update.id && p.user_id === user_id,
    )

    if (index >= 0) {
      this.products[index] = {
        ...this.products[index],
        stock: update.stock,
        is_sold: update.is_sold,
      }
    }
  }

  async softDelete(id: string, user_id: string) {
    const index = this.products.findIndex(
      (p) => p.id === id && p.user_id === user_id,
    )

    if (index >= 0) {
      this.products[index].deleted_at = new Date()
    }
  }

  async findAll(data: IProductFindInput) {
    return this.products.filter((product) => {
      if (product.user_id !== data.user_id || product.deleted_at !== null) {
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
