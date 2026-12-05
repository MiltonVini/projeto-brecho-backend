import { IProductRepository } from '@/repositories/i-products-repository'
import { Product, StockType } from '@prisma/client'
import { InvalidStockError } from './errors/invalid-stock-error'

interface ProductUseCaseRequest {
  description: string
  price: number
  cost: number
  stock?: number
  stock_type: StockType
  user_id: string
}

interface ProductUseCaseResponse {
  product: Product
}

export class CreateProductUseCase {
  constructor(private productRepository: IProductRepository) {
    this.productRepository = productRepository
  }

  async execute(data: ProductUseCaseRequest): Promise<ProductUseCaseResponse> {
    if (data.stock !== undefined && data.stock < 0) {
      throw new InvalidStockError()
    }

    const product = await this.productRepository.create({
      description: data.description,
      price: data.price,
      cost: data.cost,
      stock: data.stock_type === 'single' ? 1 : data.stock, // TODO: Criar uma regra para definir estoque com base no tipo de estoque
      stock_type: data.stock_type,
      user_id: data.user_id,
    })

    return {
      product,
    }
  }
}
