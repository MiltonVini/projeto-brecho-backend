import { describe, it, expect, beforeEach } from 'vitest'
import { randomUUID } from 'crypto'
import { StockType } from '@prisma/client'
import { InMemoryBagRepository } from '@/repositories/in-memory/in-memory-bag-repository'
import { InMemoryBagProductsRepository } from '@/repositories/in-memory/in-memory-bag-products-repository'
import { InMemoryProductRepository } from '@/repositories/in-memory/in-memory-products-repository'
import { InsertProductsInBagUseCase } from '../insert-products-bag'
import { ClientHasNoActiveBagError } from '../errors/client-has-no-active-bag-error'

let bagRepository: InMemoryBagRepository
let bagProductsRepository: InMemoryBagProductsRepository
let productRepository: InMemoryProductRepository
let sut: InsertProductsInBagUseCase

describe('InsertProductsInBagUseCase', () => {
  beforeEach(() => {
    bagRepository = new InMemoryBagRepository()
    bagProductsRepository = new InMemoryBagProductsRepository()
    productRepository = new InMemoryProductRepository()
    sut = new InsertProductsInBagUseCase(
      bagRepository,
      bagProductsRepository,
      productRepository,
    )
  })

  it('rejects when the client has no active bag', async () => {
    const product = await productRepository.create({
      description: 'Saia midi',
      price: 90,
      cost: 30,
      stock: 1,
      stock_type: StockType.single,
    })
    productRepository.applySaleUpdate({
      id: product.id,
      stock: 1,
      is_sold: true,
    })

    await expect(() =>
      sut.execute({ client_id: randomUUID(), product_list: [product.id] }),
    ).rejects.toBeInstanceOf(ClientHasNoActiveBagError)
  })

  it('creates no bag product when the client has no active bag', async () => {
    const product = await productRepository.create({
      description: 'Saia midi',
      price: 90,
      cost: 30,
      stock: 1,
      stock_type: StockType.single,
    })
    productRepository.applySaleUpdate({
      id: product.id,
      stock: 1,
      is_sold: true,
    })

    await expect(() =>
      sut.execute({ client_id: randomUUID(), product_list: [product.id] }),
    ).rejects.toBeInstanceOf(ClientHasNoActiveBagError)

    expect(bagProductsRepository.bagProducts).toHaveLength(0)
  })
})
