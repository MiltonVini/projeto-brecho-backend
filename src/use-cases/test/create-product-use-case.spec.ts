import { describe, it, expect, beforeEach } from 'vitest'
import { randomUUID } from 'crypto'
import { StockType } from '@prisma/client'
import { InMemoryProductRepository } from '@/repositories/in-memory/in-memory-products-repository'
import { CreateProductUseCase } from '../create-product'
import { InvalidStockError } from '../errors/invalid-stock-error'

let productRepository: InMemoryProductRepository
let sut: CreateProductUseCase // System Under Test
let user_id: string

describe('CreateProductUseCase', () => {
  beforeEach(() => {
    productRepository = new InMemoryProductRepository()
    sut = new CreateProductUseCase(productRepository)
    user_id = randomUUID()
  })

  it("should be able to create a product with stock_type 'multiple'", async () => {
    const { product } = await sut.execute({
      description: 'Camiseta Azul',
      price: 100,
      cost: 50,
      stock: 10,
      stock_type: StockType.multiple,
      user_id,
    })

    expect(product.id).toBeDefined()
    expect(product.description).toBe('Camiseta Azul')
    expect(product.stock).toBe(10)
    expect(product.stock_type).toBe(StockType.multiple)
  })

  it("should set stock = 1 if stock_type is 'single'", async () => {
    const { product } = await sut.execute({
      description: 'Calça Jeans Customizada',
      price: 200,
      cost: 100,
      stock: 99,
      stock_type: StockType.single,
      user_id,
    })

    expect(product.stock).toBe(1)
    expect(product.stock_type).toBe(StockType.single)
  })

  it('rejects a negative stock on creation', async () => {
    await expect(() =>
      sut.execute({
        description: 'Camiseta Azul',
        price: 100,
        cost: 50,
        stock: -5,
        stock_type: StockType.multiple,
        user_id,
      }),
    ).rejects.toBeInstanceOf(InvalidStockError)

    const products = await productRepository.findAll({ user_id })
    expect(products).toHaveLength(0)
  })

  it('stores the tenant user_id on the created product', async () => {
    const { product } = await sut.execute({
      description: 'Camiseta Azul',
      price: 100,
      cost: 50,
      stock: 10,
      stock_type: StockType.multiple,
      user_id,
    })

    const stored = await productRepository.findById(product.id, user_id)

    expect(product.user_id).toBe(user_id)
    expect(stored?.user_id).toBe(user_id)
  })
})
