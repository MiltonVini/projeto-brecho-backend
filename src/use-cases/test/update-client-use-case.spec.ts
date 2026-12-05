import { describe, it, expect, beforeEach } from 'vitest'
import { randomUUID } from 'crypto'
import { InMemoryClientRepository } from '@/repositories/in-memory/in-memory-client-repository'
import { UpdateClientUseCase } from '../update-client-use-case'
import { DeleteClientUseCase } from '../delete-client-use-case'
import { InMemoryBagRepository } from '@/repositories/in-memory/in-memory-bag-repository'
import { ClientNotFoundError } from '../errors/client-not-found-error'

let clientRepository: InMemoryClientRepository
let sut: UpdateClientUseCase
let deleteClient: DeleteClientUseCase
let user_id: string

async function createClient(owner = user_id) {
  return clientRepository.create({
    name: 'Giovanna',
    instagram_name: '@unusual.brecho',
    email: 'giovanna@example.com',
    user_id: owner,
  })
}

describe('UpdateClientUseCase', () => {
  beforeEach(() => {
    clientRepository = new InMemoryClientRepository()
    sut = new UpdateClientUseCase(clientRepository)
    deleteClient = new DeleteClientUseCase(
      clientRepository,
      new InMemoryBagRepository(),
    )
    user_id = randomUUID()
  })

  it('updates name instagram_name and email', async () => {
    const client = await createClient()

    const updated = await sut.execute({
      id: client.id,
      user_id,
      name: 'Giovanna Athayde',
      instagram_name: '@unusual.brecho.oficial',
      email: 'contato@unusualshop.com.br',
    })

    expect(updated.name).toBe('Giovanna Athayde')
    expect(updated.instagram_name).toBe('@unusual.brecho.oficial')
    expect(updated.email).toBe('contato@unusualshop.com.br')
  })

  it('rejects update and delete of a missing client', async () => {
    const missing = randomUUID()

    await expect(() =>
      sut.execute({ id: missing, user_id, name: 'inexistente' }),
    ).rejects.toBeInstanceOf(ClientNotFoundError)

    await expect(() =>
      deleteClient.execute({ id: missing, user_id }),
    ).rejects.toBeInstanceOf(ClientNotFoundError)

    await expect(() =>
      deleteClient.execute({ id: missing, user_id }),
    ).rejects.toThrowError('Client not found')

    const removed = await createClient()
    await clientRepository.softDelete(removed.id, user_id)

    await expect(() =>
      sut.execute({ id: removed.id, user_id, name: 'excluido' }),
    ).rejects.toBeInstanceOf(ClientNotFoundError)

    await expect(() =>
      deleteClient.execute({ id: removed.id, user_id }),
    ).rejects.toBeInstanceOf(ClientNotFoundError)
  })

  it('rejects a client of another tenant and keeps it unchanged', async () => {
    const otherTenant = randomUUID()
    const foreign = await createClient(otherTenant)
    const snapshot = { ...foreign }

    await expect(() =>
      sut.execute({ id: foreign.id, user_id, name: 'Invasora' }),
    ).rejects.toBeInstanceOf(ClientNotFoundError)

    await expect(() =>
      sut.execute({ id: foreign.id, user_id, name: 'Invasora' }),
    ).rejects.toThrowError('Client not found')

    const stored = await clientRepository.findById(foreign.id, otherTenant)

    expect(stored).toEqual(snapshot)
  })
})
