import { describe, it, expect, beforeEach } from 'vitest'
import { randomUUID } from 'crypto'
import { StockType } from '@prisma/client'
import { InMemoryProductRepository } from '@/repositories/in-memory/in-memory-products-repository'
import { InMemorySalesRepository } from '@/repositories/in-memory/in-memory-sales-repository'
import { InMemoryClientRepository } from '@/repositories/in-memory/in-memory-client-repository'
import { InMemoryBagRepository } from '@/repositories/in-memory/in-memory-bag-repository'
import { InsertSalesUseCase } from '../insert-sales-use-case'
import { ProductAlreadySoldError } from '../errors/product-already-sold-error'
import { InsufficientStockError } from '../errors/insufficient-stock-error'
import { EmptyProductListError } from '../errors/empty-product-list-error'
import { ProductNotFoundError } from '../errors/product-not-found-error'
import { ClientNotFoundError } from '../errors/client-not-found-error'
import { BagNotFoundError } from '../errors/bag-not-found-error'

let productRepository: InMemoryProductRepository
let salesRepository: InMemorySalesRepository
let clientRepository: InMemoryClientRepository
let bagRepository: InMemoryBagRepository
let sut: InsertSalesUseCase
let user_id: string

async function createProduct(
  stock_type: StockType,
  stock: number,
  owner = user_id,
) {
  return productRepository.create({
    description: 'Blazer de alfaiataria',
    price: 180,
    cost: 60,
    stock,
    stock_type,
    user_id: owner,
  })
}

describe('InsertSalesUseCase', () => {
  beforeEach(() => {
    productRepository = new InMemoryProductRepository()
    salesRepository = new InMemorySalesRepository(productRepository)
    clientRepository = new InMemoryClientRepository()
    bagRepository = new InMemoryBagRepository(productRepository)
    sut = new InsertSalesUseCase(
      salesRepository,
      productRepository,
      clientRepository,
      bagRepository,
    )
    user_id = randomUUID()
  })

  it('rejects the sale when a product is already sold', async () => {
    const available = await createProduct(StockType.single, 1)
    const sold = await createProduct(StockType.single, 1)

    await sut.execute({ user_id, product_list: [sold.id] })

    await expect(() =>
      sut.execute({ user_id, product_list: [available.id, sold.id] }),
    ).rejects.toBeInstanceOf(ProductAlreadySoldError)

    await expect(() =>
      sut.execute({ user_id, product_list: [available.id, sold.id] }),
    ).rejects.toThrowError('Product already sold.')
  })

  it('persists no sale row when a product is already sold', async () => {
    const available = await createProduct(StockType.single, 1)
    const sold = await createProduct(StockType.single, 1)

    await sut.execute({ user_id, product_list: [sold.id] })
    const rowsBefore = salesRepository.sales.length

    await expect(() =>
      sut.execute({ user_id, product_list: [available.id, sold.id] }),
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
    const bag = await bagRepository.create({ client_id: randomUUID(), user_id })

    await sut.execute({
      user_id,
      product_list: [first.id, second.id, third.id],
      bag_id: bag.id,
    })

    expect(salesRepository.insertTransactionCalls).toBe(1)
    expect(salesRepository.sales).toHaveLength(3)
    expect(
      new Set(salesRepository.sales.map((sale) => sale.sale_id)).size,
    ).toBe(1)
    expect(salesRepository.sales.every((sale) => sale.bag_id === bag.id)).toBe(
      true,
    )
  })

  it('rejects the sale when the same single product is listed twice', async () => {
    const piece = await createProduct(StockType.single, 1)

    await expect(() =>
      sut.execute({ user_id, product_list: [piece.id, piece.id] }),
    ).rejects.toBeInstanceOf(ProductAlreadySoldError)

    expect(salesRepository.sales).toHaveLength(0)
  })

  it('decreases stock by one unit for a multiple stock product', async () => {
    const product = await createProduct(StockType.multiple, 3)

    await sut.execute({ user_id, product_list: [product.id] })

    const stored = await productRepository.findById(product.id, user_id)
    expect(stored?.stock).toBe(2)
    expect(stored?.is_sold).toBe(false)
  })

  it('marks a multiple stock product as sold when stock reaches zero', async () => {
    const product = await createProduct(StockType.multiple, 2)

    await sut.execute({ user_id, product_list: [product.id, product.id] })

    const stored = await productRepository.findById(product.id, user_id)
    expect(stored?.stock).toBe(0)
    expect(stored?.is_sold).toBe(true)
  })

  it('rejects the sale when stock is insufficient', async () => {
    const product = await createProduct(StockType.multiple, 0)

    await expect(() =>
      sut.execute({ user_id, product_list: [product.id] }),
    ).rejects.toBeInstanceOf(InsufficientStockError)

    await expect(() =>
      sut.execute({ user_id, product_list: [product.id] }),
    ).rejects.toThrowError('Insufficient stock.')

    expect(salesRepository.sales).toHaveLength(0)
  })

  it('never produces a negative stock', async () => {
    const product = await createProduct(StockType.multiple, 2)

    await expect(() =>
      sut.execute({
        user_id,
        product_list: [product.id, product.id, product.id],
      }),
    ).rejects.toBeInstanceOf(InsufficientStockError)

    const stored = await productRepository.findById(product.id, user_id)
    expect(stored?.stock).toBe(2)
    expect(salesRepository.sales).toHaveLength(0)
  })

  it('rejects an empty product list', async () => {
    await expect(() =>
      sut.execute({ user_id, product_list: [] }),
    ).rejects.toBeInstanceOf(EmptyProductListError)

    await expect(() =>
      sut.execute({ user_id, product_list: [] }),
    ).rejects.toThrowError('Product list cannot be empty.')

    expect(salesRepository.insertTransactionCalls).toBe(0)
    expect(salesRepository.sales).toHaveLength(0)
  })
  it('rejects a product of another tenant with ProductNotFoundError', async () => {
    const own = await createProduct(StockType.single, 1)
    const foreign = await createProduct(StockType.single, 1, randomUUID())

    await expect(() =>
      sut.execute({ user_id, product_list: [own.id, foreign.id] }),
    ).rejects.toBeInstanceOf(ProductNotFoundError)

    await expect(() =>
      sut.execute({ user_id, product_list: [foreign.id] }),
    ).rejects.toThrowError('Product not found')
  })

  it('persists nothing and keeps every product unchanged when a product belongs to another tenant', async () => {
    const otherTenant = randomUUID()
    const own = await createProduct(StockType.multiple, 3)
    const foreignSingle = await createProduct(StockType.single, 1, otherTenant)
    const foreignMultiple = await createProduct(
      StockType.multiple,
      5,
      otherTenant,
    )
    const snapshot = [{ ...own }, { ...foreignSingle }, { ...foreignMultiple }]

    await expect(() =>
      sut.execute({
        user_id,
        product_list: [own.id, foreignSingle.id, foreignMultiple.id],
      }),
    ).rejects.toBeInstanceOf(ProductNotFoundError)

    expect(salesRepository.sales).toHaveLength(0)
    expect(salesRepository.insertTransactionCalls).toBe(0)
    expect(await productRepository.findById(own.id, user_id)).toEqual(
      snapshot[0],
    )
    expect(
      await productRepository.findById(foreignSingle.id, otherTenant),
    ).toEqual(snapshot[1])
    expect(
      await productRepository.findById(foreignMultiple.id, otherTenant),
    ).toEqual(snapshot[2])
  })
  it('stores the tenant user_id on every sale row', async () => {
    const first = await createProduct(StockType.single, 1)
    const second = await createProduct(StockType.multiple, 2)

    await sut.execute({ user_id, product_list: [first.id, second.id] })

    expect(salesRepository.sales).toHaveLength(2)
    expect(salesRepository.sales.map((sale) => sale.user_id)).toEqual([
      user_id,
      user_id,
    ])
  })

  it('starts sale_id at 1 for a tenant with no sales', async () => {
    const otherTenant = randomUUID()
    const foreign = await createProduct(StockType.multiple, 10, otherTenant)
    await salesRepository.insert({
      sale_id: 41n,
      product_id: foreign.id,
      user_id: otherTenant,
    })
    const product = await createProduct(StockType.single, 1)

    await sut.execute({ user_id, product_list: [product.id] })

    const own = salesRepository.sales.filter((s) => s.user_id === user_id)
    expect(own).toHaveLength(1)
    expect(own[0].sale_id).toBe(1n)
  })

  it('increments sale_id from the highest sale of the same tenant', async () => {
    const otherTenant = randomUUID()
    const foreign = await createProduct(StockType.multiple, 10, otherTenant)
    const product = await createProduct(StockType.multiple, 10)

    await salesRepository.insert({
      sale_id: 7n,
      product_id: product.id,
      user_id,
    })
    await salesRepository.insert({
      sale_id: 99n,
      product_id: foreign.id,
      user_id: otherTenant,
    })

    await sut.execute({ user_id, product_list: [product.id, product.id] })

    const created = salesRepository.sales.filter(
      (s) => s.user_id === user_id && s.sale_id !== 7n,
    )
    expect(created).toHaveLength(2)
    expect(created.every((s) => s.sale_id === 8n)).toBe(true)
  })
  it('rejects a client of another tenant and persists no sale', async () => {
    const otherTenant = randomUUID()
    const foreignClient = await clientRepository.create({
      name: 'Ana',
      instagram_name: '@ana',
      email: 'ana@example.com',
      user_id: otherTenant,
    })
    const product = await createProduct(StockType.single, 1)

    await expect(() =>
      sut.execute({
        user_id,
        product_list: [product.id],
        client_id: foreignClient.id,
      }),
    ).rejects.toBeInstanceOf(ClientNotFoundError)

    await expect(() =>
      sut.execute({
        user_id,
        product_list: [product.id],
        client_id: foreignClient.id,
      }),
    ).rejects.toThrowError('Client not found')

    expect(salesRepository.sales).toHaveLength(0)
    expect(
      (await productRepository.findById(product.id, user_id))?.is_sold,
    ).toBe(false)
  })

  it('rejects a bag of another tenant and persists no sale', async () => {
    const otherTenant = randomUUID()
    const foreignBag = await bagRepository.create({
      client_id: randomUUID(),
      user_id: otherTenant,
    })
    const product = await createProduct(StockType.single, 1)

    await expect(() =>
      sut.execute({
        user_id,
        product_list: [product.id],
        bag_id: foreignBag.id,
      }),
    ).rejects.toBeInstanceOf(BagNotFoundError)

    await expect(() =>
      sut.execute({
        user_id,
        product_list: [product.id],
        bag_id: foreignBag.id,
      }),
    ).rejects.toThrowError('Bag not found')

    expect(salesRepository.sales).toHaveLength(0)
    expect(
      (await productRepository.findById(product.id, user_id))?.is_sold,
    ).toBe(false)
  })

  it('rejects a deleted client of the tenant and persists no sale', async () => {
    const client = await clientRepository.create({
      name: 'Ana',
      instagram_name: '@ana',
      email: 'ana@example.com',
      user_id,
    })
    await clientRepository.softDelete(client.id, user_id)
    const product = await createProduct(StockType.single, 1)

    await expect(() =>
      sut.execute({
        user_id,
        product_list: [product.id],
        client_id: client.id,
      }),
    ).rejects.toBeInstanceOf(ClientNotFoundError)

    await expect(() =>
      sut.execute({
        user_id,
        product_list: [product.id],
        client_id: client.id,
      }),
    ).rejects.toThrowError('Client not found')

    expect(salesRepository.sales).toHaveLength(0)
    expect(
      (await productRepository.findById(product.id, user_id))?.is_sold,
    ).toBe(false)
  })
})
