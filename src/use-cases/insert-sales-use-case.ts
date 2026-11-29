import { IProductRepository } from '@/repositories/i-products-repository'
import {
  ISaleEffect,
  ISalesRepository,
} from '@/repositories/i-sales-repository'
import { ProductNotFoundError } from './errors/product-not-found-error'
import { ProductAlreadySoldError } from './errors/product-already-sold-error'

interface SalesUseCaseRequest {
  product_list: string[]
  client_id?: string
  bag_id?: string
}

export class InsertSalesUseCase {
  constructor(
    private salesRepository: ISalesRepository,
    private productRepository: IProductRepository,
  ) {
    this.salesRepository = salesRepository
    this.productRepository = productRepository
  }

  async execute(data: SalesUseCaseRequest) {
    const products = await this.productRepository.findManyByIds(
      data.product_list,
    )

    const productsById = new Map(
      products.map((product) => [product.id, product]),
    )

    // Cada linha de uma mesma transacao compartilha o sale_id
    const lastSaleId = await this.salesRepository.getLastSaleId()
    const sale_id = lastSaleId ? lastSaleId + 1n : 1n

    const effect: ISaleEffect = { rows: [], updates: [] }

    // estado de trabalho: a mesma peca listada duas vezes precisa enxergar o
    // efeito da ocorrencia anterior, que ainda nao foi gravado
    const soldInThisSale = new Set<string>()

    // a lista inteira e validada antes da primeira escrita
    for (const product_id of data.product_list) {
      const product = productsById.get(product_id)

      if (!product) {
        throw new ProductNotFoundError()
      }

      if (product.is_sold || soldInThisSale.has(product_id)) {
        throw new ProductAlreadySoldError()
      }

      effect.rows.push({
        sale_id,
        product_id,
        client_id: data.client_id,
        bag_id: data.bag_id,
      })

      // Produtos de estoque unico sao marcados como vendidos
      if (product.stock_type === 'single') {
        soldInThisSale.add(product_id)
        effect.updates.push({
          id: product.id,
          stock: product.stock,
          is_sold: true,
        })
      }
    }

    await this.salesRepository.insertTransaction(effect)
  }
}
