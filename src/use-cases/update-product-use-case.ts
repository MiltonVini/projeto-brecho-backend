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
  user_id: string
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

    const product = await this.productRepository.findById(data.id, data.user_id)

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

    // repor estoque de uma peca de estoque multiplo esgotada devolve ela ao
    // catalogo; vai na mesma escrita do update, para nao existir estado
    // intermediario com stock > 0 e is_sold verdadeiro
    const stockType = data.stock_type ?? product.stock_type
    const restocked =
      stockType === 'multiple' &&
      product.is_sold &&
      data.stock !== undefined &&
      data.stock > 0

    const update: ProductUpdateInput = {
      id: data.id,
      user_id: data.user_id,
      description: data.description,
      price: data.price,
      cost: data.cost,
      stock: data.stock,
      stock_type: data.stock_type,
      is_sold: restocked ? false : undefined,
      updated_at: new Date(),
    }

    await this.productRepository.update(update)

    const updated = await this.productRepository.findById(data.id, data.user_id)

    if (!updated) {
      throw new ProductNotFoundError()
    }

    return updated
  }
}
