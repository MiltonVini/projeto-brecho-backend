import { describe, it, expect, beforeEach } from 'vitest'
import { randomUUID } from 'crypto'
import { InMemoryBagRepository } from '@/repositories/in-memory/in-memory-bag-repository'
import { UpdateDeliveredBag } from '../update-delivered-bag-use-case'
import { BagNotFoundError } from '../errors/bag-not-found-error'

let bagRepository: InMemoryBagRepository
let sut: UpdateDeliveredBag
let user_id: string

describe('UpdateDeliveredBag', () => {
  beforeEach(() => {
    bagRepository = new InMemoryBagRepository()
    sut = new UpdateDeliveredBag(bagRepository)
    user_id = randomUUID()
  })

  it('marks a bag of the tenant as delivered', async () => {
    const bag = await bagRepository.create({ client_id: randomUUID(), user_id })

    const delivered = await sut.execute({ id: bag.id, user_id })

    expect(delivered.is_delivered).toBe(true)
    expect(delivered.delivered_at).toBeInstanceOf(Date)
  })

  it('rejects a bag of another tenant with BagNotFoundError', async () => {
    const foreign = await bagRepository.create({
      client_id: randomUUID(),
      user_id: randomUUID(),
    })

    await expect(() =>
      sut.execute({ id: foreign.id, user_id }),
    ).rejects.toBeInstanceOf(BagNotFoundError)

    await expect(() =>
      sut.execute({ id: foreign.id, user_id }),
    ).rejects.toThrowError('Bag not found')
  })

  it('keeps is_delivered and delivered_at unchanged when the bag belongs to another tenant', async () => {
    const otherTenant = randomUUID()
    const foreign = await bagRepository.create({
      client_id: randomUUID(),
      user_id: otherTenant,
    })

    await expect(() =>
      sut.execute({ id: foreign.id, user_id }),
    ).rejects.toBeInstanceOf(BagNotFoundError)

    const stored = await bagRepository.findById(foreign.id, otherTenant)

    expect(stored?.is_delivered).toBe(false)
    expect(stored?.delivered_at).toBeNull()
  })
})
