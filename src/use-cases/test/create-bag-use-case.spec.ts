import { InMemoryBagRepository } from '@/repositories/in-memory/in-memory-bag-repository'
import { InMemoryClientRepository } from '@/repositories/in-memory/in-memory-client-repository'
import { describe, it, expect, beforeEach } from 'vitest'
import { CreateBagUseCase } from '../create-bag-use-case'
import { ClientAreadyHaveActiveBag } from '../errors/client-already-have-active-bag-error'
import { ClientNotFoundError } from '../errors/client-not-found-error'
import { randomUUID } from 'crypto'

let bagRepository: InMemoryBagRepository
let clientRepository: InMemoryClientRepository
let createBagUseCase: CreateBagUseCase
let user_id: string

async function createClient(owner = user_id) {
  const client = await clientRepository.create({
    name: 'Ana',
    instagram_name: '@ana',
    email: 'ana@example.com',
    user_id: owner,
  })

  return client.id
}

describe('CreateBagUseCase', () => {
  beforeEach(() => {
    bagRepository = new InMemoryBagRepository()
    clientRepository = new InMemoryClientRepository()
    createBagUseCase = new CreateBagUseCase(bagRepository, clientRepository)
    user_id = randomUUID()
  })

  it('should create a new bag if client does not have an active bag', async () => {
    const client_id = await createClient()

    await createBagUseCase.execute({ client_id, user_id })

    const activeBag = await bagRepository.findActiveBagByClientId(
      client_id,
      user_id,
    )
    expect(activeBag).toBeDefined()
    expect(activeBag?.client_id).toBe(client_id)
    expect(activeBag?.is_delivered).toBe(false)
  })

  it('should throw an error if client already has an active bag', async () => {
    const client_id = await createClient()

    // cria uma bag ativa manualmente
    await bagRepository.create({ client_id, user_id })

    await expect(() =>
      createBagUseCase.execute({ client_id, user_id }),
    ).rejects.toBeInstanceOf(ClientAreadyHaveActiveBag)
  })

  it('stores the tenant user_id on the created bag', async () => {
    const client_id = await createClient()

    await createBagUseCase.execute({ client_id, user_id })

    const stored = await bagRepository.findActiveBagByClientId(
      client_id,
      user_id,
    )
    expect(stored?.user_id).toBe(user_id)
  })

  it('rejects a client of another tenant with ClientNotFoundError', async () => {
    const client_id = await createClient(randomUUID())

    await expect(() =>
      createBagUseCase.execute({ client_id, user_id }),
    ).rejects.toBeInstanceOf(ClientNotFoundError)

    await expect(() =>
      createBagUseCase.execute({ client_id, user_id }),
    ).rejects.toThrowError('Client not found')
  })

  it('creates no bag when the client belongs to another tenant', async () => {
    const otherTenant = randomUUID()
    const client_id = await createClient(otherTenant)

    await expect(() =>
      createBagUseCase.execute({ client_id, user_id }),
    ).rejects.toBeInstanceOf(ClientNotFoundError)

    expect(await bagRepository.findAll({ user_id })).toEqual([])
    expect(await bagRepository.findAll({ user_id: otherTenant })).toEqual([])
  })

  it('rejects a deleted client of the tenant with ClientNotFoundError', async () => {
    const client_id = await createClient()
    await clientRepository.softDelete(client_id, user_id)

    await expect(() =>
      createBagUseCase.execute({ client_id, user_id }),
    ).rejects.toBeInstanceOf(ClientNotFoundError)

    await expect(() =>
      createBagUseCase.execute({ client_id, user_id }),
    ).rejects.toThrowError('Client not found')
  })
})
