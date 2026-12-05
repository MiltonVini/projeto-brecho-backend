import { Clients } from '@prisma/client'
import {
  ClientUpdateInput,
  IClientCreateInput,
  IClientRepository,
} from '../i-client-repository'
import { randomUUID } from 'crypto'

export class InMemoryClientRepository implements IClientRepository {
  private clients: Clients[] = []

  async create(data: IClientCreateInput) {
    const client: Clients = {
      id: randomUUID(),
      name: data.name,
      instagram_name: data.instagram_name,
      email: data.email,
      deleted_at: null,
      user_id: data.user_id,
    }

    this.clients.push(client)
    return client
  }

  async update(data: ClientUpdateInput) {
    const index = this.clients.findIndex(
      (c) => c.id === data.id && c.user_id === data.user_id,
    )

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

  async softDelete(id: string, user_id: string) {
    const index = this.clients.findIndex(
      (c) => c.id === id && c.user_id === user_id,
    )

    if (index >= 0) {
      this.clients[index].deleted_at = new Date()
    }
  }

  async findClient(email: string, user_id: string) {
    return (
      this.clients.find((c) => c.email === email && c.user_id === user_id) ??
      null
    )
  }

  async findById(id: string, user_id: string) {
    return (
      this.clients.find((c) => c.id === id && c.user_id === user_id) ?? null
    )
  }

  async findAll(user_id: string): Promise<Clients[]> {
    return this.clients.filter(
      (client) => client.user_id === user_id && client.deleted_at === null,
    )
  }
}
