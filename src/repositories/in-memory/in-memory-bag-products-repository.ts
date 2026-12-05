import { BagProducts } from '@prisma/client'
import { randomUUID } from 'crypto'
import {
  IBagProductCreateInput,
  IBagProductsRepository,
} from '../i-bag-products'

export class InMemoryBagProductsRepository implements IBagProductsRepository {
  public bagProducts: BagProducts[] = []
  public createManyCalls = 0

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
