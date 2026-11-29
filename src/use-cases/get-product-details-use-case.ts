import { IProductRepository } from '@/repositories/i-products-repository'
import { ProductNotFoundError } from './errors/product-not-found-error'

export class GetProductDetailsUseCase {
  constructor(private productRepository: IProductRepository) {
    this.productRepository = productRepository
  }

  async execute(id: string) {
    const product = await this.productRepository.findById(id)

    if (!product || product.deleted_at) {
      throw new ProductNotFoundError()
    }

    return product
  }
}
