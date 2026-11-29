import { describe, it, expect, beforeEach } from 'vitest'
import { randomUUID } from 'crypto'
import { StockType } from '@prisma/client'
import { InMemoryProductRepository } from '@/repositories/in-memory/in-memory-products-repository'
import { GetProductDetailsUseCase } from '../get-product-details-use-case'
import { ProductNotFoundError } from '../errors/product-not-found-error'

let productRepository: InMemoryProductRepository
let sut: GetProductDetailsUseCase

describe('GetProductDetailsUseCase', () => {
  beforeEach(() => {
    productRepository = new InMemoryProductRepository()
    sut = new GetProductDetailsUseCase(productRepository)
  })

  it('rejects a missing or deleted product', async () => {
    await expect(() => sut.execute(randomUUID())).rejects.toBeInstanceOf(
      ProductNotFoundError,
    )

    const product = await productRepository.create({
      description: 'Blazer xadrez',
      price: 180,
      cost: 60,
      stock: 1,
      stock_type: StockType.single,
    })

    await productRepository.softDelete(product.id)

    await expect(() => sut.execute(product.id)).rejects.toThrowError(
      'Product not found',
    )
  })
})
