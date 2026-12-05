import { describe, it, expect, beforeEach } from 'vitest'
import { randomUUID } from 'crypto'
import { InMemoryClientRepository } from '@/repositories/in-memory/in-memory-client-repository'
import { InMemoryBagRepository } from '@/repositories/in-memory/in-memory-bag-repository'
import { DeleteClientUseCase } from '../delete-client-use-case'
import { GetAllClientsUseCase } from '../get-all-clients-use-case'
import { ClientHasActiveBagError } from '../errors/client-has-active-bag-error'
import { ClientNotFoundError } from '../errors/client-not-found-error'

let clientRepository: InMemoryClientRepository
let bagRepository: InMemoryBagRepository
let sut: DeleteClientUseCase
let getAllClients: GetAllClientsUseCase
let user_id: string

async function createClient(name = 'Giovanna', owner = user_id) {
  return clientRepository.create({
    name,
    instagram_name: '@unusual.brecho',
    email: `${name.toLowerCase()}@example.com`,
    user_id: owner,
  })
}

describe('DeleteClientUseCase', () => {
  beforeEach(() => {
    clientRepository = new InMemoryClientRepository()
    bagRepository = new InMemoryBagRepository()
    sut = new DeleteClientUseCase(clientRepository, bagRepository)
    getAllClients = new GetAllClientsUseCase(clientRepository)
    user_id = randomUUID()
  })

  it('sets deleted_at when the client has no active bag', async () => {
    const client = await createClient()

    await sut.execute({ id: client.id, user_id })

    const stored = await clientRepository.findById(client.id, user_id)
    expect(stored?.deleted_at).toBeInstanceOf(Date)
  })

  it('rejects deleting a client with an active bag', async () => {
    const client = await createClient()
    await bagRepository.create({ client_id: client.id, user_id })

    await expect(() =>
      sut.execute({ id: client.id, user_id }),
    ).rejects.toBeInstanceOf(ClientHasActiveBagError)

    await expect(() =>
      sut.execute({ id: client.id, user_id }),
    ).rejects.toThrowError('Cannot delete a client with an active bag.')

    const stored = await clientRepository.findById(client.id, user_id)
    expect(stored?.deleted_at).toBeNull()
  })

  it('omits deleted clients from the listing', async () => {
    const kept = await createClient('Ana')
    const removed = await createClient('Bruna')

    await sut.execute({ id: removed.id, user_id })

    const clients = await getAllClients.execute({ user_id })

    expect(clients).toHaveLength(1)
    expect(clients[0].id).toBe(kept.id)
  })

  it('rejects a client of another tenant and keeps it undeleted', async () => {
    const otherTenant = randomUUID()
    const foreign = await createClient('Carla', otherTenant)

    await expect(() =>
      sut.execute({ id: foreign.id, user_id }),
    ).rejects.toBeInstanceOf(ClientNotFoundError)

    await expect(() =>
      sut.execute({ id: foreign.id, user_id }),
    ).rejects.toThrowError('Client not found')

    const stored = await clientRepository.findById(foreign.id, otherTenant)
    expect(stored?.deleted_at).toBeNull()
  })
})
