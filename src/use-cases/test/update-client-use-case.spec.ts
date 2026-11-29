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

async function createClient() {
  return clientRepository.create({
    name: 'Giovanna',
    instagram_name: '@unusual.brecho',
    email: 'giovanna@example.com',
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
  })

  it('updates name instagram_name and email', async () => {
    const client = await createClient()

    const updated = await sut.execute({
      id: client.id,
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
      sut.execute({ id: missing, name: 'inexistente' }),
    ).rejects.toBeInstanceOf(ClientNotFoundError)

    await expect(() => deleteClient.execute(missing)).rejects.toBeInstanceOf(
      ClientNotFoundError,
    )

    await expect(() => deleteClient.execute(missing)).rejects.toThrowError(
      'Client not found',
    )

    const removed = await createClient()
    await clientRepository.softDelete(removed.id)

    await expect(() =>
      sut.execute({ id: removed.id, name: 'excluido' }),
    ).rejects.toBeInstanceOf(ClientNotFoundError)

    await expect(() => deleteClient.execute(removed.id)).rejects.toBeInstanceOf(
      ClientNotFoundError,
    )
  })
})
