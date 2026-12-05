import { describe, it, expect, beforeEach } from 'vitest'
import { StockType } from '@prisma/client'
import { InMemoryProductRepository } from '@/repositories/in-memory/in-memory-products-repository'
import { GetProductsUseCase } from '../get-all-products-use-case'

let productRepository: InMemoryProductRepository
let sut: GetProductsUseCase

async function createProduct(description: string) {
  return productRepository.create({
    description,
    price: 120,
    cost: 40,
    stock: 1,
    stock_type: StockType.single,
  })
}

describe('GetProductsUseCase', () => {
  beforeEach(() => {
    productRepository = new InMemoryProductRepository()
    sut = new GetProductsUseCase(productRepository)
  })

  it('omits deleted products from the listing', async () => {
    const kept = await createProduct('Blazer xadrez')
    const removed = await createProduct('Vestido longo')

    await productRepository.softDelete(removed.id)

    const products = await sut.execute({})

    expect(products).toHaveLength(1)
    expect(products[0].id).toBe(kept.id)
  })

  it('filters products by description ignoring case', async () => {
    const blazer = await createProduct('Blazer de alfaiataria')
    await createProduct('Vestido longo')

    const products = await sut.execute({ search: 'BLAZER' })

    expect(products).toHaveLength(1)
    expect(products[0].id).toBe(blazer.id)
  })

  it('returns an empty list when search matches nothing', async () => {
    await createProduct('Blazer de alfaiataria')
    await createProduct('Vestido longo')

    const products = await sut.execute({ search: 'camiseta' })

    expect(products).toEqual([])
  })
})
