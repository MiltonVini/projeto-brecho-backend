import { describe, it, expect, beforeEach } from 'vitest'
import { randomUUID } from 'crypto'
import { InMemoryClientRepository } from '@/repositories/in-memory/in-memory-client-repository'
import { RegisterClientUseCase } from '../register-client'
import { ClientAlreadyExists } from '../errors/client-already-exists-error'

let clientRepository: InMemoryClientRepository
let registerClientUseCase: RegisterClientUseCase
let user_id: string

describe('RegisterClientUseCase', () => {
  beforeEach(() => {
    clientRepository = new InMemoryClientRepository()
    registerClientUseCase = new RegisterClientUseCase(clientRepository)
    user_id = randomUUID()
  })

  it('should register a new client successfully', async () => {
    const clientData = {
      name: 'Milton',
      instagram_name: '@milton',
      email: 'milton@example.com',
      user_id,
    }

    await registerClientUseCase.execute(clientData)

    const createdClient = await clientRepository.findClient(
      clientData.email,
      user_id,
    )
    expect(createdClient).toBeDefined()
    expect(createdClient?.name).toBe(clientData.name)
    expect(createdClient?.instagram_name).toBe(clientData.instagram_name)
    expect(createdClient?.email).toBe(clientData.email)
  })

  it('should throw an error if client already exists', async () => {
    const clientData = {
      name: 'Milton',
      instagram_name: '@milton',
      email: 'milton@example.com',
      user_id,
    }

    await clientRepository.create(clientData)

    await expect(() =>
      registerClientUseCase.execute(clientData),
    ).rejects.toBeInstanceOf(ClientAlreadyExists)
  })

  it('stores the tenant user_id on the created client', async () => {
    await registerClientUseCase.execute({
      name: 'Milton',
      instagram_name: '@milton',
      email: 'milton@example.com',
      user_id,
    })

    const [created] = await clientRepository.findAll(user_id)

    expect(created.user_id).toBe(user_id)
  })

  it('allows the same email in another tenant', async () => {
    const otherTenant = randomUUID()
    const email = 'cliente@example.com'

    await registerClientUseCase.execute({
      name: 'Ana',
      instagram_name: '@ana',
      email,
      user_id: otherTenant,
    })

    await registerClientUseCase.execute({
      name: 'Ana',
      instagram_name: '@ana',
      email,
      user_id,
    })

    const own = await clientRepository.findClient(email, user_id)
    const other = await clientRepository.findClient(email, otherTenant)

    expect(own?.user_id).toBe(user_id)
    expect(other?.user_id).toBe(otherTenant)
    expect(own?.id).not.toBe(other?.id)
  })

  it('rejects a duplicated email in the same tenant', async () => {
    const email = 'cliente@example.com'

    await registerClientUseCase.execute({
      name: 'Ana',
      instagram_name: '@ana',
      email,
      user_id,
    })

    await expect(() =>
      registerClientUseCase.execute({
        name: 'Ana 2',
        instagram_name: '@ana2',
        email,
        user_id,
      }),
    ).rejects.toBeInstanceOf(ClientAlreadyExists)

    await expect(() =>
      registerClientUseCase.execute({
        name: 'Ana 2',
        instagram_name: '@ana2',
        email,
        user_id,
      }),
    ).rejects.toThrowError('Client already exists')

    expect(await clientRepository.findAll(user_id)).toHaveLength(1)
  })
})
