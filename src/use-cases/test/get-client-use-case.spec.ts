import { describe, it, expect, beforeEach } from 'vitest'
import { randomUUID } from 'crypto'
import { InMemoryClientRepository } from '@/repositories/in-memory/in-memory-client-repository'
import { GetClientUseCase } from '../get-client-use-case'
import { ClientNotFoundError } from '../errors/client-not-found-error'

let clientRepository: InMemoryClientRepository
let sut: GetClientUseCase
let user_id: string

describe('GetClientUseCase', () => {
  beforeEach(() => {
    clientRepository = new InMemoryClientRepository()
    sut = new GetClientUseCase(clientRepository)
    user_id = randomUUID()
  })

  it('returns a client of the tenant', async () => {
    const client = await clientRepository.create({
      name: 'Ana',
      instagram_name: '@ana',
      email: 'ana@example.com',
      user_id,
    })

    const found = await sut.execute({ id: client.id, user_id })

    expect(found).toEqual(client)
  })

  it('rejects a client of another tenant with ClientNotFoundError', async () => {
    const foreign = await clientRepository.create({
      name: 'Ana',
      instagram_name: '@ana',
      email: 'ana@example.com',
      user_id: randomUUID(),
    })

    await expect(() =>
      sut.execute({ id: foreign.id, user_id }),
    ).rejects.toBeInstanceOf(ClientNotFoundError)

    await expect(() =>
      sut.execute({ id: foreign.id, user_id }),
    ).rejects.toThrowError('Client not found')
  })
})
