import { Clients } from '@prisma/client'

export interface IClientCreateInput {
  name: string
  instagram_name: string
  email: string
  user_id: string
}

export interface ClientUpdateInput {
  id: string
  user_id: string
  name?: string
  instagram_name?: string
  email?: string
}

export interface IClientRepository {
  create(data: IClientCreateInput): Promise<Clients>
  update(data: ClientUpdateInput): Promise<void>
  softDelete(id: string, user_id: string): Promise<void>
  findClient(email: string, user_id: string): Promise<Clients | null>
  findById(id: string, user_id: string): Promise<Clients | null>
  findAll(user_id: string): Promise<Clients[]>
}
