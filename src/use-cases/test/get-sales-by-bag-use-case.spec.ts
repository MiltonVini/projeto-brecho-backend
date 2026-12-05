import { describe, it, expect, beforeEach } from 'vitest'
import { randomUUID } from 'crypto'
import { StockType } from '@prisma/client'
import { InMemoryBagRepository } from '@/repositories/in-memory/in-memory-bag-repository'
import { InMemoryProductRepository } from '@/repositories/in-memory/in-memory-products-repository'
import { InMemorySalesRepository } from '@/repositories/in-memory/in-memory-sales-repository'
import { GetSalesByBagUseCase } from '../get-sales-by-bag-use-case'
import { BagNotFoundError } from '../errors/bag-not-found-error'

let productRepository: InMemoryProductRepository
let salesRepository: InMemorySalesRepository
let bagRepository: InMemoryBagRepository
let sut: GetSalesByBagUseCase
let user_id: string

async function createBagWithSale(owner: string) {
  const bag = await bagRepository.create({
    client_id: randomUUID(),
    user_id: owner,
  })
  const product = await productRepository.create({
    description: 'Saia midi',
    price: 90,
    cost: 30,
    stock: 1,
    stock_type: StockType.single,
    user_id: owner,
  })
  await salesRepository.insert({
    sale_id: 1n,
    product_id: product.id,
    bag_id: bag.id,
    user_id: owner,
  })

  return { bag, product }
}

describe('GetSalesByBagUseCase', () => {
  beforeEach(() => {
    productRepository = new InMemoryProductRepository()
    salesRepository = new InMemorySalesRepository(productRepository)
    bagRepository = new InMemoryBagRepository(productRepository)
    sut = new GetSalesByBagUseCase(salesRepository, bagRepository)
    user_id = randomUUID()
  })

  it('returns the sales of a bag of the tenant', async () => {
    const { bag, product } = await createBagWithSale(user_id)

    const sales = await sut.execute({ bag_id: bag.id, user_id })

    expect(sales).toHaveLength(1)
    expect(sales?.[0].product.id).toBe(product.id)
  })

  it('rejects a bag of another tenant with BagNotFoundError', async () => {
    const { bag } = await createBagWithSale(randomUUID())

    await expect(() =>
      sut.execute({ bag_id: bag.id, user_id }),
    ).rejects.toBeInstanceOf(BagNotFoundError)

    await expect(() =>
      sut.execute({ bag_id: bag.id, user_id }),
    ).rejects.toThrowError('Bag not found')
  })
})
