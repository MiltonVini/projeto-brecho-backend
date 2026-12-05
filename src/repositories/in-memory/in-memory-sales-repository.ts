import { Sales } from '@prisma/client'
import { randomUUID } from 'crypto'
import {
  ISaleEffect,
  ISalesCreateInput,
  ISalesRepository,
} from '../i-sales-repository'
import { InMemoryProductRepository } from './in-memory-products-repository'

export class InMemorySalesRepository implements ISalesRepository {
  public sales: Sales[] = []
  public insertTransactionCalls = 0

  private productRepository?: InMemoryProductRepository

  constructor(productRepository?: InMemoryProductRepository) {
    this.productRepository = productRepository
  }

  async insert(data: ISalesCreateInput) {
    const sale = this.buildSale(
      data.sale_id,
      data.product_id,
      data.client_id ?? null,
      data.bag_id ?? null,
      new Date(),
      data.user_id,
    )

    this.sales.push(sale)
    return sale
  }

  async insertTransaction(effect: ISaleEffect) {
    this.insertTransactionCalls += 1

    const transaction_date = new Date()

    for (const row of effect.rows) {
      this.sales.push(
        this.buildSale(
          row.sale_id,
          row.product_id,
          row.client_id ?? null,
          row.bag_id ?? null,
          transaction_date,
          effect.user_id,
        ),
      )
    }

    for (const update of effect.updates) {
      this.productRepository?.applySaleUpdate(update, effect.user_id)
    }
  }

  async hasSalesForProduct(productId: string) {
    return this.sales.some((sale) => sale.product_id === productId)
  }

  async getLastSaleId(user_id: string) {
    const tenantSales = this.sales.filter((sale) => sale.user_id === user_id)

    if (tenantSales.length === 0) {
      return null
    }

    return tenantSales.reduce(
      (greatest, sale) => (sale.sale_id > greatest ? sale.sale_id : greatest),
      0n,
    )
  }

  async findSalesByBag(bagId: string, user_id: string) {
    const sales = []

    const bagSales = this.sales.filter(
      (s) => s.bag_id === bagId && s.user_id === user_id,
    )

    for (const sale of bagSales) {
      const product = await this.productRepository?.findById(
        sale.product_id,
        user_id,
      )

      if (!product) {
        continue
      }

      sales.push({
        id: sale.id,
        sale_id: sale.sale_id,
        transaction_date: sale.transaction_date,
        client_id: sale.client_id,
        bag_id: sale.bag_id,
        product: {
          id: product.id,
          description: product.description,
          price: product.price,
          cost: product.cost,
        },
      })
    }

    return sales
  }

  private buildSale(
    sale_id: bigint,
    product_id: string,
    client_id: string | null,
    bag_id: string | null,
    transaction_date: Date,
    user_id: string,
  ): Sales {
    return {
      id: randomUUID(),
      sale_id,
      product_id,
      transaction_date,
      client_id,
      bag_id,
      user_id,
    }
  }
}
