import { BagProducts } from '@prisma/client'
import { randomUUID } from 'crypto'
import {
  IBagProductCreateInput,
  IBagProductsRepository,
} from '../i-bag-products'

export class InMemoryBagProductsRepository implements IBagProductsRepository {
  public bagProducts: BagProducts[] = []
  public createManyCalls = 0

  async create(data: IBagProductCreateInput) {
    const bagProduct: BagProducts = {
      id: randomUUID(),
      bag_id: data.bag_id,
      product_id: data.product_id,
    }

    this.bagProducts.push(bagProduct)
    return bagProduct
  }

  async createMany(data: IBagProductCreateInput[]) {
    this.createManyCalls += 1

    for (const bagProduct of data) {
      this.bagProducts.push({
        id: randomUUID(),
        bag_id: bagProduct.bag_id,
        product_id: bagProduct.product_id,
      })
    }
  }
}
