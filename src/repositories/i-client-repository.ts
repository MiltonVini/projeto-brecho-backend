import { Clients, Prisma } from '@prisma/client'

export interface ClientUpdateInput {
  id: string
  name?: string
  instagram_name?: string
  email?: string
}

export interface IClientRepository {
  create(data: Prisma.ClientsCreateInput): Promise<Clients>
  update(data: ClientUpdateInput): Promise<void>
  softDelete(id: string): Promise<void>
  findClient(name: string): Promise<Clients | null>
  findById(id: string): Promise<Clients | null>
  findAll(): Promise<Clients[]>
}
