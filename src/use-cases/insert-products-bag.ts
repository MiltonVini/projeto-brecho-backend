import { IBagProductsRepository } from '@/repositories/i-bag-products'
import { IBagRepository } from '@/repositories/i-bag-repository'
import { IProductRepository } from '@/repositories/i-products-repository'
import { ProductNotSold } from './errors/product-not-sold-error'
import { ClientHasNoActiveBagError } from './errors/client-has-no-active-bag-error'
import { ProductNotFoundError } from './errors/product-not-found-error'
import { EmptyProductListError } from './errors/empty-product-list-error'

export interface inserProductsInBagRequest {
  client_id: string
  product_list: string[]
  user_id: string
}

export class InsertProductsInBagUseCase {
  constructor(
    private bagRepository: IBagRepository,
    private bagProductsRepository: IBagProductsRepository,
    private productRepository: IProductRepository,
  ) {
    this.bagRepository = bagRepository
    this.bagProductsRepository = bagProductsRepository
    this.productRepository = productRepository
  }

  async execute(data: inserProductsInBagRequest) {
    if (data.product_list.length === 0) {
      throw new EmptyProductListError()
    }

    const clientActiveBag = await this.bagRepository.findActiveBagByClientId(
      data.client_id,
      data.user_id,
    )

    if (!clientActiveBag) {
      throw new ClientHasNoActiveBagError()
    }

    const products = await this.productRepository.findManyByIds(
      data.product_list,
      data.user_id,
    )

    const productsById = new Map(
      products.map((product) => [product.id, product]),
    )

    // a lista inteira e validada antes da primeira escrita
    for (const product_id of data.product_list) {
      const product = productsById.get(product_id)

      if (!product) {
        throw new ProductNotFoundError()
      }

      if (!product.is_sold) {
        throw new ProductNotSold()
      }
    }

    await this.bagProductsRepository.createMany(
      data.product_list.map((product_id) => ({
        bag_id: clientActiveBag.id,
        product_id,
      })),
    )
  }
}
