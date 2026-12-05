import { describe, it, expect, beforeEach } from 'vitest'
import { randomUUID } from 'crypto'
import { StockType } from '@prisma/client'
import { InMemoryProductRepository } from '@/repositories/in-memory/in-memory-products-repository'
import { GetProductDetailsUseCase } from '../get-product-details-use-case'
import { ProductNotFoundError } from '../errors/product-not-found-error'

let productRepository: InMemoryProductRepository
let sut: GetProductDetailsUseCase
let user_id: string

describe('GetProductDetailsUseCase', () => {
  beforeEach(() => {
    productRepository = new InMemoryProductRepository()
    sut = new GetProductDetailsUseCase(productRepository)
    user_id = randomUUID()
  })

  it('rejects a missing or deleted product', async () => {
    await expect(() =>
      sut.execute({ id: randomUUID(), user_id }),
    ).rejects.toBeInstanceOf(ProductNotFoundError)

    const product = await productRepository.create({
      description: 'Blazer xadrez',
      price: 180,
      cost: 60,
      stock: 1,
      stock_type: StockType.single,
      user_id,
    })

    await productRepository.softDelete(product.id, user_id)

    await expect(() =>
      sut.execute({ id: product.id, user_id }),
    ).rejects.toThrowError('Product not found')
  })

  it('rejects a product of another tenant with ProductNotFoundError', async () => {
    const foreign = await productRepository.create({
      description: 'Blazer xadrez',
      price: 180,
      cost: 60,
      stock: 1,
      stock_type: StockType.single,
      user_id: randomUUID(),
    })

    await expect(() =>
      sut.execute({ id: foreign.id, user_id }),
    ).rejects.toBeInstanceOf(ProductNotFoundError)

    await expect(() =>
      sut.execute({ id: foreign.id, user_id }),
    ).rejects.toThrowError('Product not found')
  })
})
