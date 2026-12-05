import { describe, it, expect, beforeEach } from 'vitest'
import { randomUUID } from 'crypto'
import { InMemoryBagRepository } from '@/repositories/in-memory/in-memory-bag-repository'
import { GetBagDetailsUseCase } from '../get-bag-details-use-case'
import { BagNotFoundError } from '../errors/bag-not-found-error'

let bagRepository: InMemoryBagRepository
let sut: GetBagDetailsUseCase
let user_id: string

describe('GetBagDetailsUseCase', () => {
  beforeEach(() => {
    bagRepository = new InMemoryBagRepository()
    sut = new GetBagDetailsUseCase(bagRepository)
    user_id = randomUUID()
  })

  it('returns a bag of the tenant', async () => {
    const bag = await bagRepository.create({ client_id: randomUUID(), user_id })

    const found = await sut.execute({ id: bag.id, user_id })

    expect(found.id).toBe(bag.id)
    expect(found.is_delivered).toBe(false)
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
})
