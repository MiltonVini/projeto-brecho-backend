import { describe, it, expect, beforeEach } from 'vitest'
import { randomUUID } from 'crypto'
import { StockType } from '@prisma/client'
import { InMemoryProductRepository } from '@/repositories/in-memory/in-memory-products-repository'
import { InMemoryBagRepository } from '@/repositories/in-memory/in-memory-bag-repository'
import { DeleteProductUseCase } from '../delete-product-use-case'
import { ProductNotFoundError } from '../errors/product-not-found-error'

let productRepository: InMemoryProductRepository
let bagRepository: InMemoryBagRepository
let sut: DeleteProductUseCase
let user_id: string

async function createProduct(price: number, owner = user_id) {
  return productRepository.create({
    description: 'Blazer xadrez',
    price,
    cost: 60,
    stock: 1,
    stock_type: StockType.single,
    user_id: owner,
  })
}

describe('DeleteProductUseCase', () => {
  beforeEach(() => {
    productRepository = new InMemoryProductRepository()
    bagRepository = new InMemoryBagRepository(productRepository)
    sut = new DeleteProductUseCase(productRepository)
    user_id = randomUUID()
  })

  it('sets deleted_at when the product is deleted', async () => {
    const product = await createProduct(180)

    await sut.execute({ id: product.id, user_id })

    const stored = await productRepository.findById(product.id, user_id)
    expect(stored?.deleted_at).toBeInstanceOf(Date)
  })

  it('keeps the bag total unchanged after the product is deleted', async () => {
    const first = await createProduct(180)
    const second = await createProduct(90)

    const bag = await bagRepository.create({
      client_id: randomUUID(),
      user_id,
    })
    bagRepository.addSale(bag.id, first.id, 180, user_id)
    bagRepository.addSale(bag.id, second.id, 90, user_id)

    const before = await bagRepository.findById(bag.id, user_id)
    expect(before?.total_amount).toBe(270)

    await sut.execute({ id: second.id, user_id })

    const after = await bagRepository.findById(bag.id, user_id)
    expect(after?.total_amount).toBe(270)
  })

  it('rejects a product of another tenant and keeps it undeleted', async () => {
    const otherTenant = randomUUID()
    const foreign = await createProduct(180, otherTenant)

    await expect(() =>
      sut.execute({ id: foreign.id, user_id }),
    ).rejects.toBeInstanceOf(ProductNotFoundError)

    await expect(() =>
      sut.execute({ id: foreign.id, user_id }),
    ).rejects.toThrowError('Product not found')

    const stored = await productRepository.findById(foreign.id, otherTenant)
    expect(stored?.deleted_at).toBeNull()
  })
})
