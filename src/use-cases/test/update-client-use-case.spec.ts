import { describe, it, expect, beforeEach } from 'vitest'
import { randomUUID } from 'crypto'
import { InMemoryClientRepository } from '@/repositories/in-memory/in-memory-client-repository'
import { UpdateClientUseCase } from '../update-client-use-case'
import { ClientNotFoundError } from '../errors/client-not-found-error'

let clientRepository: InMemoryClientRepository
let sut: UpdateClientUseCase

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
    await expect(() =>
      sut.execute({ id: randomUUID(), name: 'inexistente' }),
    ).rejects.toBeInstanceOf(ClientNotFoundError)

    const removed = await createClient()
    await clientRepository.softDelete(removed.id)

    await expect(() =>
      sut.execute({ id: removed.id, name: 'excluido' }),
    ).rejects.toBeInstanceOf(ClientNotFoundError)
  })
})
