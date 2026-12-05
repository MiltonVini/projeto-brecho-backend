import { IProductRepository } from '@/repositories/i-products-repository'
import { ProductNotFoundError } from './errors/product-not-found-error'

interface DeleteProductUseCaseRequest {
  id: string
  user_id: string
}

export class DeleteProductUseCase {
  constructor(private productRepository: IProductRepository) {
    this.productRepository = productRepository
  }

  async execute({ id, user_id }: DeleteProductUseCaseRequest): Promise<void> {
    const product = await this.productRepository.findById(id, user_id)

    if (!product || product.deleted_at) {
      throw new ProductNotFoundError()
    }

    await this.productRepository.softDelete(id, user_id)
  }
}
