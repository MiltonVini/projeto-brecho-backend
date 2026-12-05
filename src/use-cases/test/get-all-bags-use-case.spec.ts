import { describe, it, expect, beforeEach } from 'vitest'
import { randomUUID } from 'crypto'
import { InMemoryBagRepository } from '@/repositories/in-memory/in-memory-bag-repository'
import { GetBagsUseCase } from '../get-all-bags-use-case'

let bagRepository: InMemoryBagRepository
let sut: GetBagsUseCase
let user_id: string

describe('GetBagsUseCase', () => {
  beforeEach(() => {
    bagRepository = new InMemoryBagRepository()
    sut = new GetBagsUseCase(bagRepository)
    user_id = randomUUID()
  })

  it('lists only bags of the tenant', async () => {
    const otherTenant = randomUUID()
    const own = await bagRepository.create({ client_id: randomUUID(), user_id })
    await bagRepository.create({
      client_id: randomUUID(),
      user_id: otherTenant,
    })
    await bagRepository.create({
      client_id: randomUUID(),
      user_id: otherTenant,
    })

    const bags = await sut.execute({ user_id })
    const active = await sut.execute({ user_id, is_delivered: false })

    expect(bags.map((bag) => bag.id)).toEqual([own.id])
    expect(active.map((bag) => bag.id)).toEqual([own.id])
  })

  it('returns an empty list for a new tenant', async () => {
    await bagRepository.create({ client_id: randomUUID(), user_id })

    const bags = await sut.execute({ user_id: randomUUID() })

    expect(bags).toEqual([])
  })
})
