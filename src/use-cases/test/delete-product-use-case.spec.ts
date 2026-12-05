import { describe, it, expect, beforeEach } from 'vitest'
import { randomUUID } from 'crypto'
import { StockType } from '@prisma/client'
import { InMemoryProductRepository } from '@/repositories/in-memory/in-memory-products-repository'
import { InMemoryBagRepository } from '@/repositories/in-memory/in-memory-bag-repository'
import { DeleteProductUseCase } from '../delete-product-use-case'

let productRepository: InMemoryProductRepository
let bagRepository: InMemoryBagRepository
let sut: DeleteProductUseCase

async function createProduct(price: number) {
  return productRepository.create({
    description: 'Blazer xadrez',
    price,
    cost: 60,
    stock: 1,
    stock_type: StockType.single,
  })
}

describe('DeleteProductUseCase', () => {
  beforeEach(() => {
    productRepository = new InMemoryProductRepository()
    bagRepository = new InMemoryBagRepository(productRepository)
    sut = new DeleteProductUseCase(productRepository)
  })

  it('sets deleted_at when the product is deleted', async () => {
    const product = await createProduct(180)

    await sut.execute(product.id)

    const stored = await productRepository.findById(product.id)
    expect(stored?.deleted_at).toBeInstanceOf(Date)
  })

  it('keeps the bag total unchanged after the product is deleted', async () => {
    const first = await createProduct(180)
    const second = await createProduct(90)

    const bag = await bagRepository.create({ client_id: randomUUID() })
    bagRepository.addSale(bag.id, first.id, 180)
    bagRepository.addSale(bag.id, second.id, 90)

    const before = await bagRepository.findById(bag.id)
    expect(before?.total_amount).toBe(270)

    await sut.execute(second.id)

    const after = await bagRepository.findById(bag.id)
    expect(after?.total_amount).toBe(270)
  })
})
