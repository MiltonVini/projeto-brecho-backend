import {
  IProductRepository,
  ProductUpdateInput,
} from '@/repositories/i-products-repository'
import { ISalesRepository } from '@/repositories/i-sales-repository'
import { Product, StockType } from '@prisma/client'
import { ProductNotFoundError } from './errors/product-not-found-error'
import { ProductAlreadySoldError } from './errors/product-already-sold-error'
import { InvalidStockError } from './errors/invalid-stock-error'

interface UpdateProductUseCaseRequest {
  id: string
  description?: string
  price?: number
  cost?: number
  stock?: number
  stock_type?: StockType
}

export class UpdateProductUseCase {
  constructor(
    private productRepository: IProductRepository,
    private salesRepository: ISalesRepository,
  ) {
    this.productRepository = productRepository
    this.salesRepository = salesRepository
  }

  async execute(data: UpdateProductUseCaseRequest): Promise<Product> {
    if (data.stock !== undefined && data.stock < 0) {
      throw new InvalidStockError()
    }

    const product = await this.productRepository.findById(data.id)

    if (!product || product.deleted_at) {
      throw new ProductNotFoundError()
    }

    // AD-003: o total da sacola le products.price, entao alterar preco ou
    // custo reescreveria o valor de vendas ja registradas
    const changesPrice =
      data.price !== undefined && !product.price.equals(data.price)
    const changesCost =
      data.cost !== undefined && !product.cost.equals(data.cost)

    if (changesPrice || changesCost) {
      const hasSales = await this.salesRepository.hasSalesForProduct(product.id)

      if (hasSales) {
        throw new ProductAlreadySoldError(
          'Cannot change price or cost of a sold product.',
        )
      }
    }

    const update: ProductUpdateInput = {
      id: data.id,
      description: data.description,
      price: data.price,
      cost: data.cost,
      stock: data.stock,
      stock_type: data.stock_type,
      updated_at: new Date(),
    }

    await this.productRepository.update(update)

    // repor estoque de uma peca de estoque multiplo esgotada devolve ela ao
    // catalogo; sem isso is_sold ficaria verdadeiro para sempre
    const stockType = data.stock_type ?? product.stock_type
    const restocked =
      stockType === 'multiple' &&
      product.is_sold &&
      data.stock !== undefined &&
      data.stock > 0

    if (restocked) {
      await this.productRepository.clearSold(data.id)
    }

    const updated = await this.productRepository.findById(data.id)

    if (!updated) {
      throw new ProductNotFoundError()
    }

    return updated
  }
}
