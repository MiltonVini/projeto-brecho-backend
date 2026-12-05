import {
  IBagProductCreateInput,
  IBagProductsRepository,
} from '../i-bag-products'
import { prisma } from '@/lib/prisma'

export class PrismaBagProductsRepository implements IBagProductsRepository {
  async createMany(data: IBagProductCreateInput[]) {
    await prisma.bagProducts.createMany({
      data: data.map((bagProduct) => ({
        bag_id: bagProduct.bag_id,
        product_id: bagProduct.product_id,
      })),
    })
  }
}
