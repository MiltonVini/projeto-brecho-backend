import { describe, it, expect, beforeEach } from 'vitest'
import { randomUUID } from 'crypto'
import { InMemoryClientRepository } from '@/repositories/in-memory/in-memory-client-repository'
import { GetAllClientsUseCase } from '../get-all-clients-use-case'

let clientRepository: InMemoryClientRepository
let sut: GetAllClientsUseCase
let user_id: string

async function createClient(name: string, owner: string) {
  return clientRepository.create({
    name,
    instagram_name: `@${name.toLowerCase()}`,
    email: `${name.toLowerCase()}@example.com`,
    user_id: owner,
  })
}

describe('GetAllClientsUseCase', () => {
  beforeEach(() => {
    clientRepository = new InMemoryClientRepository()
    sut = new GetAllClientsUseCase(clientRepository)
    user_id = randomUUID()
  })

  it('lists only clients of the tenant', async () => {
    const otherTenant = randomUUID()
    const own = await createClient('Ana', user_id)
    await createClient('Bruna', otherTenant)
    await createClient('Carla', otherTenant)

    const clients = await sut.execute({ user_id })

    expect(clients).toEqual([own])
  })

  it('returns an empty list for a new tenant', async () => {
    await createClient('Ana', randomUUID())

    const clients = await sut.execute({ user_id: randomUUID() })

    expect(clients).toEqual([])
  })
})
