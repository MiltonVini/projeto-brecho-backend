import { IProductRepository } from '@/repositories/i-products-repository'
import { IClientRepository } from '@/repositories/i-client-repository'
import { IBagRepository } from '@/repositories/i-bag-repository'
import {
  IProductSaleUpdate,
  ISaleEffect,
  ISalesRepository,
} from '@/repositories/i-sales-repository'
import { ProductNotFoundError } from './errors/product-not-found-error'
import { ProductAlreadySoldError } from './errors/product-already-sold-error'
import { InsufficientStockError } from './errors/insufficient-stock-error'
import { EmptyProductListError } from './errors/empty-product-list-error'
import { ClientNotFoundError } from './errors/client-not-found-error'
import { BagNotFoundError } from './errors/bag-not-found-error'

interface SalesUseCaseRequest {
  product_list: string[]
  client_id?: string
  bag_id?: string
  user_id: string
}

export class InsertSalesUseCase {
  constructor(
    private salesRepository: ISalesRepository,
    private productRepository: IProductRepository,
    private clientRepository: IClientRepository,
    private bagRepository: IBagRepository,
  ) {
    this.salesRepository = salesRepository
    this.productRepository = productRepository
    this.clientRepository = clientRepository
    this.bagRepository = bagRepository
  }

  async execute(data: SalesUseCaseRequest) {
    if (data.product_list.length === 0) {
      throw new EmptyProductListError()
    }

    // a posse de cliente e sacola e validada antes dos produtos, para que nada
    // de outra loja entre no historico desta
    if (data.client_id) {
      const client = await this.clientRepository.findById(
        data.client_id,
        data.user_id,
      )

      if (!client || client.deleted_at) {
        throw new ClientNotFoundError()
      }
    }

    if (data.bag_id) {
      const bag = await this.bagRepository.findById(data.bag_id, data.user_id)

      if (!bag) {
        throw new BagNotFoundError()
      }
    }

    const products = await this.productRepository.findManyByIds(
      data.product_list,
      data.user_id,
    )

    const productsById = new Map(
      products.map((product) => [product.id, product]),
    )

    // Cada linha de uma mesma transacao compartilha o sale_id
    const lastSaleId = await this.salesRepository.getLastSaleId(data.user_id)
    const sale_id = lastSaleId ? lastSaleId + 1n : 1n

    const rows: ISaleEffect['rows'] = []

    // uma entrada por produto, com o estado final; a mesma peca listada duas
    // vezes precisa enxergar o efeito da ocorrencia anterior, ainda nao gravado
    const updates = new Map<string, IProductSaleUpdate>()

    // a lista inteira e validada antes da primeira escrita
    for (const product_id of data.product_list) {
      const product = productsById.get(product_id)

      if (!product) {
        throw new ProductNotFoundError()
      }

      const pending = updates.get(product_id)

      if (product.is_sold) {
        throw new ProductAlreadySoldError()
      }

      rows.push({
        sale_id,
        product_id,
        client_id: data.client_id,
        bag_id: data.bag_id,
      })

      // Produtos de estoque unico sao marcados como vendidos; a mesma peca
      // listada duas vezes na mesma venda e a mesma peca ja vendida
      if (product.stock_type === 'single') {
        if (pending) {
          throw new ProductAlreadySoldError()
        }

        updates.set(product_id, {
          id: product.id,
          stock: product.stock,
          is_sold: true,
        })
        continue
      }

      // Produtos de estoque multiplo tem baixa de uma unidade por item vendido
      const available = pending ? (pending.stock ?? 0) : (product.stock ?? 0)

      if (available <= 0) {
        throw new InsufficientStockError()
      }

      const remaining = available - 1

      updates.set(product_id, {
        id: product.id,
        stock: remaining,
        is_sold: remaining === 0,
      })
    }

    await this.salesRepository.insertTransaction({
      user_id: data.user_id,
      rows,
      updates: [...updates.values()],
    })
  }
}
