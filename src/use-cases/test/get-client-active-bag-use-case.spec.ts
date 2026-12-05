import { describe, it, expect, beforeEach } from 'vitest'
import { randomUUID } from 'crypto'
import { InMemoryBagRepository } from '@/repositories/in-memory/in-memory-bag-repository'
import { InMemoryClientRepository } from '@/repositories/in-memory/in-memory-client-repository'
import { GetActiveClientBagUseCase } from '../get-client-active-bag-use-case'
import { ClientNotFoundError } from '../errors/client-not-found-error'

let bagRepository: InMemoryBagRepository
let clientRepository: InMemoryClientRepository
let sut: GetActiveClientBagUseCase
let user_id: string

async function createClient(owner = user_id) {
  return clientRepository.create({
    name: 'Ana',
    instagram_name: '@ana',
    email: 'ana@example.com',
    user_id: owner,
  })
}

describe('GetActiveClientBagUseCase', () => {
  beforeEach(() => {
    bagRepository = new InMemoryBagRepository()
    clientRepository = new InMemoryClientRepository()
    sut = new GetActiveClientBagUseCase(bagRepository, clientRepository)
    user_id = randomUUID()
  })

  it('returns the active bag of a client of the tenant', async () => {
    const client = await createClient()
    const bag = await bagRepository.create({ client_id: client.id, user_id })

    const found = await sut.execute({ client_id: client.id, user_id })

    expect(found?.id).toBe(bag.id)
  })

  it('rejects a client of another tenant with ClientNotFoundError', async () => {
    const otherTenant = randomUUID()
    const foreign = await createClient(otherTenant)
    await bagRepository.create({ client_id: foreign.id, user_id: otherTenant })

    await expect(() =>
      sut.execute({ client_id: foreign.id, user_id }),
    ).rejects.toBeInstanceOf(ClientNotFoundError)

    await expect(() =>
      sut.execute({ client_id: foreign.id, user_id }),
    ).rejects.toThrowError('Client not found')
  })

  it('rejects a deleted client of the tenant with ClientNotFoundError', async () => {
    const client = await createClient()
    await clientRepository.softDelete(client.id, user_id)

    await expect(() =>
      sut.execute({ client_id: client.id, user_id }),
    ).rejects.toBeInstanceOf(ClientNotFoundError)

    await expect(() =>
      sut.execute({ client_id: client.id, user_id }),
    ).rejects.toThrowError('Client not found')
  })
})
