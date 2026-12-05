import { Bags } from '@prisma/client'
import {
  IBagCreateInput,
  IbagFindInput,
  IBagRepository,
} from '../i-bag-repository'
import { randomUUID } from 'crypto'
import { InMemoryProductRepository } from './in-memory-products-repository'

export class InMemoryBagRepository implements IBagRepository {
  private bags: Bags[] = []
  private sales: {
    bag_id: string
    product_id: string
    price: number
    user_id: string
  }[] = []

  private products: { id: string; price: number }[] = []
  private productRepository?: InMemoryProductRepository

  constructor(productRepository?: InMemoryProductRepository) {
    this.productRepository = productRepository
  }

  async create(data: IBagCreateInput): Promise<Bags> {
    const bag: Bags = {
      id: randomUUID(),
      client_id: data.client_id,
      created_at: new Date(),
      is_delivered: false,
      delivered_at: null,
      user_id: data.user_id,
    }

    this.bags.push(bag)
    return bag
  }

  async findActiveBagByClientId(id: string, user_id: string) {
    return (
      this.bags.find(
        (bag) =>
          bag.client_id === id &&
          bag.user_id === user_id &&
          bag.is_delivered === false,
      ) ?? null
    )
  }

  async findById(id: string, user_id: string) {
    const bag = this.bags.find((b) => b.id === id && b.user_id === user_id)
    if (!bag) return null

    const salesForBag = this.sales.filter((s) => s.bag_id === bag.id)

    // o total vem do preco do produto, como na juncao do $queryRaw;
    // produto excluido logicamente continua compondo o total
    let total_amount = 0

    for (const sale of salesForBag) {
      // sem fallback: o total depende da juncao com products, como o
      // SUM(p.price) do $queryRaw. Com fallback o teste de STAB-16 nao falharia
      const product = await this.productRepository?.findById(
        sale.product_id,
        sale.user_id,
      )
      total_amount += product ? product.price.toNumber() : 0
    }

    const bagOutput = {
      id: bag.id,
      created_at: bag.created_at,
      is_delivered: bag.is_delivered,
      delivered_at: bag.delivered_at,
      total_amount,
    }

    return bagOutput
  }

  async updateToDelivered(id: string, user_id: string) {
    const bag = this.bags.find((b) => b.id === id && b.user_id === user_id)
    if (!bag) throw new Error('Bag not found')

    bag.is_delivered = true
    bag.delivered_at = new Date()

    return bag
  }

  async findAll(data: IbagFindInput) {
    return (
      this.bags
        // is_delivered indefinido significa sem filtro, como no Prisma
        .filter(
          (b) =>
            b.user_id === data.user_id &&
            (data.is_delivered === undefined ||
              b.is_delivered === data.is_delivered),
        )
        .map((bag) => ({
          id: bag.id,
          created_at: bag.created_at,
          is_delivered: bag.is_delivered,
          delivered_at: bag.delivered_at,
          client: {
            id: bag.client_id,
            name: `Client-${bag.client_id}`, // mock
            instagram_name: `@mock_${bag.client_id}`, // mock
          },
        }))
        .sort((a, b) => b.created_at.getTime() - a.created_at.getTime())
    )
  }

  /**
   * Métodos extras úteis para teste unitário
   */
  addSale(bag_id: string, product_id: string, price: number, user_id: string) {
    this.sales.push({ bag_id, product_id, price, user_id })
  }

  addProduct(id: string, price: number) {
    this.products.push({ id, price })
  }
}
