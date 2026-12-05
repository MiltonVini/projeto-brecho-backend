import { describe, it, expect, beforeEach } from 'vitest'
import { randomUUID } from 'crypto'
import { StockType } from '@prisma/client'
import { InMemoryProductRepository } from '@/repositories/in-memory/in-memory-products-repository'
import { GetProductsUseCase } from '../get-all-products-use-case'

let productRepository: InMemoryProductRepository
let sut: GetProductsUseCase
let user_id: string

async function createProduct(description: string, owner = user_id) {
  return productRepository.create({
    description,
    price: 120,
    cost: 40,
    stock: 1,
    stock_type: StockType.single,
    user_id: owner,
  })
}

describe('GetProductsUseCase', () => {
  beforeEach(() => {
    productRepository = new InMemoryProductRepository()
    sut = new GetProductsUseCase(productRepository)
    user_id = randomUUID()
  })

  it('omits deleted products from the listing', async () => {
    const kept = await createProduct('Blazer xadrez')
    const removed = await createProduct('Vestido longo')

    await productRepository.softDelete(removed.id, user_id)

    const products = await sut.execute({ user_id })

    expect(products).toHaveLength(1)
    expect(products[0].id).toBe(kept.id)
  })

  it('filters products by description ignoring case', async () => {
    const blazer = await createProduct('Blazer de alfaiataria')
    await createProduct('Vestido longo')

    const products = await sut.execute({ user_id, search: 'BLAZER' })

    expect(products).toHaveLength(1)
    expect(products[0].id).toBe(blazer.id)
  })

  it('returns an empty list when search matches nothing', async () => {
    await createProduct('Blazer de alfaiataria')
    await createProduct('Vestido longo')

    const products = await sut.execute({ user_id, search: 'camiseta' })

    expect(products).toEqual([])
  })

  it('lists only products of the tenant', async () => {
    const otherTenant = randomUUID()
    const own = await createProduct('Blazer xadrez')
    await createProduct('Blazer xadrez', otherTenant)
    await createProduct('Vestido longo', otherTenant)

    const products = await sut.execute({ user_id })
    const searched = await sut.execute({ user_id, search: 'blazer' })

    expect(products).toEqual([own])
    expect(searched).toEqual([own])
  })

  it('returns an empty list for a new tenant', async () => {
    await createProduct('Blazer xadrez', randomUUID())

    const products = await sut.execute({ user_id: randomUUID() })

    expect(products).toEqual([])
  })
})
