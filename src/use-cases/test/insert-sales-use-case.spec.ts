import { describe, it, expect, beforeEach } from 'vitest'
import { StockType } from '@prisma/client'
import { InMemoryProductRepository } from '@/repositories/in-memory/in-memory-products-repository'
import { InMemorySalesRepository } from '@/repositories/in-memory/in-memory-sales-repository'
import { InsertSalesUseCase } from '../insert-sales-use-case'
import { ProductAlreadySoldError } from '../errors/product-already-sold-error'
import { InsufficientStockError } from '../errors/insufficient-stock-error'
import { EmptyProductListError } from '../errors/empty-product-list-error'

let productRepository: InMemoryProductRepository
let salesRepository: InMemorySalesRepository
let sut: InsertSalesUseCase

async function createProduct(stock_type: StockType, stock: number) {
  return productRepository.create({
    description: 'Blazer de alfaiataria',
    price: 180,
    cost: 60,
    stock,
    stock_type,
  })
}

describe('InsertSalesUseCase', () => {
  beforeEach(() => {
    productRepository = new InMemoryProductRepository()
    salesRepository = new InMemorySalesRepository(productRepository)
    sut = new InsertSalesUseCase(salesRepository, productRepository)
  })

  it('rejects the sale when a product is already sold', async () => {
    const available = await createProduct(StockType.single, 1)
    const sold = await createProduct(StockType.single, 1)

    await sut.execute({ product_list: [sold.id] })

    await expect(() =>
      sut.execute({ product_list: [available.id, sold.id] }),
    ).rejects.toBeInstanceOf(ProductAlreadySoldError)

    await expect(() =>
      sut.execute({ product_list: [available.id, sold.id] }),
    ).rejects.toThrowError('Product already sold.')
  })

  it('persists no sale row when a product is already sold', async () => {
    const available = await createProduct(StockType.single, 1)
    const sold = await createProduct(StockType.single, 1)

    await sut.execute({ product_list: [sold.id] })
    const rowsBefore = salesRepository.sales.length

    await expect(() =>
      sut.execute({ product_list: [available.id, sold.id] }),
    ).rejects.toBeInstanceOf(ProductAlreadySoldError)

    expect(salesRepository.sales).toHaveLength(rowsBefore)
    expect(
      salesRepository.sales.filter((sale) => sale.product_id === available.id),
    ).toHaveLength(0)
  })

  it('persists every row in a single transaction call', async () => {
    const first = await createProduct(StockType.single, 1)
    const second = await createProduct(StockType.single, 1)
    const third = await createProduct(StockType.single, 1)

    await sut.execute({
      product_list: [first.id, second.id, third.id],
      bag_id: 'bag-1',
    })

    expect(salesRepository.insertTransactionCalls).toBe(1)
    expect(salesRepository.sales).toHaveLength(3)
    expect(
      new Set(salesRepository.sales.map((sale) => sale.sale_id)).size,
    ).toBe(1)
    expect(salesRepository.sales.every((sale) => sale.bag_id === 'bag-1')).toBe(
      true,
    )
  })

  it('rejects the sale when the same single product is listed twice', async () => {
    const piece = await createProduct(StockType.single, 1)

    await expect(() =>
      sut.execute({ product_list: [piece.id, piece.id] }),
    ).rejects.toBeInstanceOf(ProductAlreadySoldError)

    expect(salesRepository.sales).toHaveLength(0)
  })

  it('decreases stock by one unit for a multiple stock product', async () => {
    const product = await createProduct(StockType.multiple, 3)

    await sut.execute({ product_list: [product.id] })

    const stored = await productRepository.findById(product.id)
    expect(stored?.stock).toBe(2)
    expect(stored?.is_sold).toBe(false)
  })

  it('marks a multiple stock product as sold when stock reaches zero', async () => {
    const product = await createProduct(StockType.multiple, 2)

    await sut.execute({ product_list: [product.id, product.id] })

    const stored = await productRepository.findById(product.id)
    expect(stored?.stock).toBe(0)
    expect(stored?.is_sold).toBe(true)
  })

  it('rejects the sale when stock is insufficient', async () => {
    const product = await createProduct(StockType.multiple, 0)

    await expect(() =>
      sut.execute({ product_list: [product.id] }),
    ).rejects.toBeInstanceOf(InsufficientStockError)

    await expect(() =>
      sut.execute({ product_list: [product.id] }),
    ).rejects.toThrowError('Insufficient stock.')

    expect(salesRepository.sales).toHaveLength(0)
  })

  it('never produces a negative stock', async () => {
    const product = await createProduct(StockType.multiple, 2)

    await expect(() =>
      sut.execute({ product_list: [product.id, product.id, product.id] }),
    ).rejects.toBeInstanceOf(InsufficientStockError)

    const stored = await productRepository.findById(product.id)
    expect(stored?.stock).toBe(2)
    expect(salesRepository.sales).toHaveLength(0)
  })

  it('rejects an empty product list', async () => {
    await expect(() =>
      sut.execute({ product_list: [] }),
    ).rejects.toBeInstanceOf(EmptyProductListError)

    await expect(() => sut.execute({ product_list: [] })).rejects.toThrowError(
      'Product list cannot be empty.',
    )

    expect(salesRepository.insertTransactionCalls).toBe(0)
    expect(salesRepository.sales).toHaveLength(0)
  })
})
