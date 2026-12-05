import { IProductRepository } from '@/repositories/i-products-repository'
import { ProductNotFoundError } from './errors/product-not-found-error'

interface GetProductDetailsUseCaseRequest {
  id: string
  user_id: string
}

export class GetProductDetailsUseCase {
  constructor(private productRepository: IProductRepository) {
    this.productRepository = productRepository
  }

  async execute({ id, user_id }: GetProductDetailsUseCaseRequest) {
    const product = await this.productRepository.findById(id, user_id)

    if (!product || product.deleted_at) {
      throw new ProductNotFoundError()
    }

    return product
  }
}
