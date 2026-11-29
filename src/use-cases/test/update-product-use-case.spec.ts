import { describe, it, expect, beforeEach } from 'vitest'
import { randomUUID } from 'crypto'
import { StockType } from '@prisma/client'
import { InMemoryProductRepository } from '@/repositories/in-memory/in-memory-products-repository'
import { InMemorySalesRepository } from '@/repositories/in-memory/in-memory-sales-repository'
import { UpdateProductUseCase } from '../update-product-use-case'
import { DeleteProductUseCase } from '../delete-product-use-case'
import { ProductNotFoundError } from '../errors/product-not-found-error'

let productRepository: InMemoryProductRepository
let salesRepository: InMemorySalesRepository
let sut: UpdateProductUseCase
let deleteProduct: DeleteProductUseCase

async function createProduct() {
  return productRepository.create({
    description: 'Blazer xadrez',
    price: 180,
    cost: 60,
    stock: 1,
    stock_type: StockType.single,
  })
}

describe('UpdateProductUseCase', () => {
  beforeEach(() => {
    productRepository = new InMemoryProductRepository()
    salesRepository = new InMemorySalesRepository(productRepository)
    sut = new UpdateProductUseCase(productRepository, salesRepository)
    deleteProduct = new DeleteProductUseCase(productRepository)
  })

  it('updates every field of a product without sales', async () => {
    const product = await createProduct()

    const updated = await sut.execute({
      id: product.id,
      description: 'Blazer xadrez forrado',
      price: 210,
      cost: 70,
      stock: 4,
      stock_type: StockType.multiple,
    })

    expect(updated.description).toBe('Blazer xadrez forrado')
    expect(updated.price.toNumber()).toBe(210)
    expect(updated.cost.toNumber()).toBe(70)
    expect(updated.stock).toBe(4)
    expect(updated.stock_type).toBe(StockType.multiple)
  })

  it('rejects a price change on a sold product', async () => {
    const product = await createProduct()
    await salesRepository.insert({ sale_id: 1n, product_id: product.id })

    await expect(() =>
      sut.execute({ id: product.id, price: 300 }),
    ).rejects.toThrowError('Cannot change price or cost of a sold product.')

    const stored = await productRepository.findById(product.id)
    expect(stored?.price.toNumber()).toBe(180)
  })

  it('updates the description of a sold product', async () => {
    const product = await createProduct()
    await salesRepository.insert({ sale_id: 1n, product_id: product.id })

    const updated = await sut.execute({
      id: product.id,
      description: 'Blazer xadrez (com defeito na manga)',
    })

    expect(updated.description).toBe('Blazer xadrez (com defeito na manga)')
    expect(updated.price.toNumber()).toBe(180)
  })

  it('rejects update and delete of a missing product', async () => {
    const missing = randomUUID()

    await expect(() =>
      sut.execute({ id: missing, description: 'inexistente' }),
    ).rejects.toBeInstanceOf(ProductNotFoundError)

    await expect(() => deleteProduct.execute(missing)).rejects.toBeInstanceOf(
      ProductNotFoundError,
    )

    const deleted = await createProduct()
    await productRepository.softDelete(deleted.id)

    await expect(() =>
      sut.execute({ id: deleted.id, description: 'excluido' }),
    ).rejects.toBeInstanceOf(ProductNotFoundError)

    await expect(() =>
      deleteProduct.execute(deleted.id),
    ).rejects.toBeInstanceOf(ProductNotFoundError)
  })
})
