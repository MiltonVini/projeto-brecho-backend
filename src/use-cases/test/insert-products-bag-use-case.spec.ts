import { describe, it, expect, beforeEach } from 'vitest'
import { randomUUID } from 'crypto'
import { StockType } from '@prisma/client'
import { InMemoryBagRepository } from '@/repositories/in-memory/in-memory-bag-repository'
import { InMemoryBagProductsRepository } from '@/repositories/in-memory/in-memory-bag-products-repository'
import { InMemoryProductRepository } from '@/repositories/in-memory/in-memory-products-repository'
import { InMemoryClientRepository } from '@/repositories/in-memory/in-memory-client-repository'
import { InsertProductsInBagUseCase } from '../insert-products-bag'
import { ClientHasNoActiveBagError } from '../errors/client-has-no-active-bag-error'
import { ProductNotFoundError } from '../errors/product-not-found-error'
import { ProductNotSold } from '../errors/product-not-sold-error'
import { EmptyProductListError } from '../errors/empty-product-list-error'
import { ClientNotFoundError } from '../errors/client-not-found-error'

let bagRepository: InMemoryBagRepository
let bagProductsRepository: InMemoryBagProductsRepository
let productRepository: InMemoryProductRepository
let clientRepository: InMemoryClientRepository
let sut: InsertProductsInBagUseCase
let user_id: string

async function createClient(owner = user_id) {
  const client = await clientRepository.create({
    name: 'Ana',
    instagram_name: '@ana',
    email: 'ana@example.com',
    user_id: owner,
  })

  return client.id
}

async function createSoldProduct(sold = true, owner = user_id) {
  const product = await productRepository.create({
    description: 'Saia midi',
    price: 90,
    cost: 30,
    stock: 1,
    stock_type: StockType.single,
    user_id: owner,
  })

  if (sold) {
    productRepository.applySaleUpdate(
      {
        id: product.id,
        stock: 1,
        is_sold: true,
      },
      owner,
    )
  }

  return product
}

describe('InsertProductsInBagUseCase', () => {
  beforeEach(() => {
    bagRepository = new InMemoryBagRepository()
    bagProductsRepository = new InMemoryBagProductsRepository()
    productRepository = new InMemoryProductRepository()
    clientRepository = new InMemoryClientRepository()
    sut = new InsertProductsInBagUseCase(
      bagRepository,
      bagProductsRepository,
      productRepository,
      clientRepository,
    )
    user_id = randomUUID()
  })

  it('rejects when the client has no active bag', async () => {
    const noBagClient = await createClient()
    const product = await productRepository.create({
      description: 'Saia midi',
      price: 90,
      cost: 30,
      stock: 1,
      stock_type: StockType.single,
      user_id,
    })
    productRepository.applySaleUpdate(
      {
        id: product.id,
        stock: 1,
        is_sold: true,
      },
      user_id,
    )

    await expect(() =>
      sut.execute({
        user_id,
        client_id: noBagClient,
        product_list: [product.id],
      }),
    ).rejects.toBeInstanceOf(ClientHasNoActiveBagError)

    await expect(() =>
      sut.execute({
        user_id,
        client_id: noBagClient,
        product_list: [product.id],
      }),
    ).rejects.toThrowError('Client does not have an active bag.')
  })

  it('creates no bag product when the client has no active bag', async () => {
    const noBagClient = await createClient()
    const product = await productRepository.create({
      description: 'Saia midi',
      price: 90,
      cost: 30,
      stock: 1,
      stock_type: StockType.single,
      user_id,
    })
    productRepository.applySaleUpdate(
      {
        id: product.id,
        stock: 1,
        is_sold: true,
      },
      user_id,
    )

    await expect(() =>
      sut.execute({
        user_id,
        client_id: noBagClient,
        product_list: [product.id],
      }),
    ).rejects.toBeInstanceOf(ClientHasNoActiveBagError)

    expect(bagProductsRepository.bagProducts).toHaveLength(0)
  })

  it('rejects when a product in the list does not exist', async () => {
    const client_id = await createClient()
    await bagRepository.create({ client_id, user_id })
    const product = await createSoldProduct()

    await expect(() =>
      sut.execute({
        user_id,
        client_id,
        product_list: [product.id, randomUUID()],
      }),
    ).rejects.toBeInstanceOf(ProductNotFoundError)

    await expect(() =>
      sut.execute({
        user_id,
        client_id,
        product_list: [product.id, randomUUID()],
      }),
    ).rejects.toThrowError('Product not found')

    expect(bagProductsRepository.bagProducts).toHaveLength(0)
  })

  it('creates no bag product when a product in the list is not sold', async () => {
    const client_id = await createClient()
    await bagRepository.create({ client_id, user_id })
    const sold = await createSoldProduct()
    const notSold = await createSoldProduct(false)

    await expect(() =>
      sut.execute({ user_id, client_id, product_list: [sold.id, notSold.id] }),
    ).rejects.toBeInstanceOf(ProductNotSold)

    expect(bagProductsRepository.bagProducts).toHaveLength(0)
  })

  it('persists every product in a single call', async () => {
    const client_id = await createClient()
    const bag = await bagRepository.create({ client_id, user_id })
    const first = await createSoldProduct()
    const second = await createSoldProduct()
    const third = await createSoldProduct()

    await sut.execute({
      user_id,
      client_id,
      product_list: [first.id, second.id, third.id],
    })

    expect(bagProductsRepository.createManyCalls).toBe(1)
    expect(bagProductsRepository.bagProducts).toHaveLength(3)
    expect(
      bagProductsRepository.bagProducts.every((bp) => bp.bag_id === bag.id),
    ).toBe(true)
  })

  it('rejects an empty product list', async () => {
    const client_id = await createClient()
    await bagRepository.create({ client_id, user_id })

    await expect(() =>
      sut.execute({ user_id, client_id, product_list: [] }),
    ).rejects.toBeInstanceOf(EmptyProductListError)

    expect(bagProductsRepository.createManyCalls).toBe(0)
    expect(bagProductsRepository.bagProducts).toHaveLength(0)
  })
  it('rejects a product of another tenant with ProductNotFoundError', async () => {
    const client_id = await createClient()
    await bagRepository.create({ client_id, user_id })
    const own = await createSoldProduct()
    const foreign = await createSoldProduct(true, randomUUID())

    await expect(() =>
      sut.execute({ user_id, client_id, product_list: [own.id, foreign.id] }),
    ).rejects.toBeInstanceOf(ProductNotFoundError)

    await expect(() =>
      sut.execute({ user_id, client_id, product_list: [foreign.id] }),
    ).rejects.toThrowError('Product not found')

    expect(bagProductsRepository.bagProducts).toHaveLength(0)
  })
  it('rejects a client of another tenant with ClientNotFoundError', async () => {
    const otherTenant = randomUUID()
    const foreignClient = await createClient(otherTenant)
    await bagRepository.create({
      client_id: foreignClient,
      user_id: otherTenant,
    })
    const product = await createSoldProduct()

    await expect(() =>
      sut.execute({
        user_id,
        client_id: foreignClient,
        product_list: [product.id],
      }),
    ).rejects.toBeInstanceOf(ClientNotFoundError)

    await expect(() =>
      sut.execute({
        user_id,
        client_id: foreignClient,
        product_list: [product.id],
      }),
    ).rejects.toThrowError('Client not found')
  })

  it('creates no bag product when client or product belongs to another tenant', async () => {
    const otherTenant = randomUUID()
    const foreignClient = await createClient(otherTenant)
    await bagRepository.create({
      client_id: foreignClient,
      user_id: otherTenant,
    })
    const ownClient = await createClient()
    await bagRepository.create({ client_id: ownClient, user_id })
    const own = await createSoldProduct()
    const foreignProduct = await createSoldProduct(true, otherTenant)

    await expect(() =>
      sut.execute({
        user_id,
        client_id: foreignClient,
        product_list: [own.id],
      }),
    ).rejects.toBeInstanceOf(ClientNotFoundError)

    await expect(() =>
      sut.execute({
        user_id,
        client_id: ownClient,
        product_list: [own.id, foreignProduct.id],
      }),
    ).rejects.toBeInstanceOf(ProductNotFoundError)

    expect(bagProductsRepository.bagProducts).toHaveLength(0)
    expect(bagProductsRepository.createManyCalls).toBe(0)
  })

  it('rejects a deleted client of the tenant with ClientNotFoundError', async () => {
    const client_id = await createClient()
    await clientRepository.softDelete(client_id, user_id)
    const product = await createSoldProduct()

    await expect(() =>
      sut.execute({ user_id, client_id, product_list: [product.id] }),
    ).rejects.toBeInstanceOf(ClientNotFoundError)

    await expect(() =>
      sut.execute({ user_id, client_id, product_list: [product.id] }),
    ).rejects.toThrowError('Client not found')

    expect(bagProductsRepository.bagProducts).toHaveLength(0)
  })
})
