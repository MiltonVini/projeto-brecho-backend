import { describe, it, expect, beforeEach } from 'vitest'
import { InMemoryClientRepository } from '@/repositories/in-memory/in-memory-client-repository'
import { InMemoryBagRepository } from '@/repositories/in-memory/in-memory-bag-repository'
import { DeleteClientUseCase } from '../delete-client-use-case'
import { GetAllClientsUseCase } from '../get-all-clients-use-case'
import { ClientHasActiveBagError } from '../errors/client-has-active-bag-error'

let clientRepository: InMemoryClientRepository
let bagRepository: InMemoryBagRepository
let sut: DeleteClientUseCase
let getAllClients: GetAllClientsUseCase

async function createClient(name = 'Giovanna') {
  return clientRepository.create({
    name,
    instagram_name: '@unusual.brecho',
    email: `${name.toLowerCase()}@example.com`,
  })
}

describe('DeleteClientUseCase', () => {
  beforeEach(() => {
    clientRepository = new InMemoryClientRepository()
    bagRepository = new InMemoryBagRepository()
    sut = new DeleteClientUseCase(clientRepository, bagRepository)
    getAllClients = new GetAllClientsUseCase(clientRepository)
  })

  it('sets deleted_at when the client has no active bag', async () => {
    const client = await createClient()

    await sut.execute(client.id)

    const stored = await clientRepository.findById(client.id)
    expect(stored?.deleted_at).toBeInstanceOf(Date)
  })

  it('rejects deleting a client with an active bag', async () => {
    const client = await createClient()
    await bagRepository.create({ client_id: client.id })

    await expect(() => sut.execute(client.id)).rejects.toBeInstanceOf(
      ClientHasActiveBagError,
    )

    await expect(() => sut.execute(client.id)).rejects.toThrowError(
      'Cannot delete a client with an active bag.',
    )

    const stored = await clientRepository.findById(client.id)
    expect(stored?.deleted_at).toBeNull()
  })

  it('omits deleted clients from the listing', async () => {
    const kept = await createClient('Ana')
    const removed = await createClient('Bruna')

    await sut.execute(removed.id)

    const clients = await getAllClients.execute()

    expect(clients).toHaveLength(1)
    expect(clients[0].id).toBe(kept.id)
  })
})
