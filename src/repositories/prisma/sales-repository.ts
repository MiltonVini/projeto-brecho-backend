import {
  ISaleEffect,
  ISalesCreateInput,
  ISalesRepository,
} from '../i-sales-repository'
import { prisma } from '@/lib/prisma'

export class PrismaSalesRepository implements ISalesRepository {
  async insert(data: ISalesCreateInput) {
    const sale = await prisma.sales.create({
      data: {
        sale_id: data.sale_id,
        transaction_date: new Date(),
        client_id: data.client_id,
        bag_id: data.bag_id,
        product: {
          connect: { id: data.product_id },
        },
        user: {
          connect: { id: data.user_id },
        },
      },
    })

    return sale
  }

  async insertTransaction(effect: ISaleEffect) {
    const transaction_date = new Date()

    await prisma.$transaction([
      ...effect.rows.map((row) =>
        prisma.sales.create({
          data: {
            sale_id: row.sale_id,
            transaction_date,
            client_id: row.client_id,
            bag_id: row.bag_id,
            product: {
              connect: { id: row.product_id },
            },
            user: {
              connect: { id: effect.user_id },
            },
          },
        }),
      ),
      ...effect.updates.map((update) =>
        prisma.product.update({
          where: { id: update.id, user_id: effect.user_id },
          data: {
            stock: update.stock,
            is_sold: update.is_sold,
            updated_at: transaction_date,
          },
        }),
      ),
    ])
  }

  async findSalesByBag(bagId: string, user_id: string) {
    const sales = await prisma.sales.findMany({
      where: {
        bag_id: bagId,
        user_id,
      },
      select: {
        id: true,
        sale_id: true,
        transaction_date: true,
        client_id: true,
        bag_id: true,
        product: {
          select: {
            id: true,
            description: true,
            price: true,
            cost: true,
          },
        },
      },
    })

    return sales
  }

  async hasSalesForProduct(productId: string) {
    const sale = await prisma.sales.findFirst({
      where: { product_id: productId },
      select: { id: true },
    })

    return sale !== null
  }

  async getLastSaleId(user_id: string) {
    const lastSale = await prisma.sales.findFirst({
      where: { user_id },
      orderBy: {
        sale_id: 'desc',
      },
    })
    return lastSale?.sale_id || null
  }
}
