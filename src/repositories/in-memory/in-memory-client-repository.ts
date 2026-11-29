import { Clients, Prisma } from '@prisma/client'
import { ClientUpdateInput, IClientRepository } from '../i-client-repository'
import { randomUUID } from 'crypto'

export class InMemoryClientRepository implements IClientRepository {
  private clients: Clients[] = []

  async create(data: Prisma.ClientsCreateInput) {
    const client: Clients = {
      id: randomUUID(),
      name: data.name,
      instagram_name: data.instagram_name ?? null,
      email: data.email,
      deleted_at: null,
    }

    this.clients.push(client)
    return client
  }

  async update(data: ClientUpdateInput) {
    const index = this.clients.findIndex((c) => c.id === data.id)

    if (index >= 0) {
      const current = this.clients[index]

      this.clients[index] = {
        ...current,
        name: data.name ?? current.name,
        instagram_name: data.instagram_name ?? current.instagram_name,
        email: data.email ?? current.email,
      }
    }
  }

  async softDelete(id: string) {
    const index = this.clients.findIndex((c) => c.id === id)

    if (index >= 0) {
      this.clients[index].deleted_at = new Date()
    }
  }

  async findClient(email: string) {
    return this.clients.find((c) => c.email === email) ?? null
  }

  async findById(id: string) {
    return this.clients.find((c) => c.id === id) ?? null
  }

  async findAll(): Promise<Clients[]> {
    return this.clients.filter((client) => client.deleted_at === null)
  }
}
