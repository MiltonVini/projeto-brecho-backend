import {
  ClientUpdateInput,
  IClientCreateInput,
  IClientRepository,
} from '../i-client-repository'
import { prisma } from '@/lib/prisma'

export class PrismaClientRepository implements IClientRepository {
  async create(data: IClientCreateInput) {
    const client = await prisma.clients.create({
      data: {
        name: data.name,
        instagram_name: data.instagram_name,
        email: data.email,
        user: {
          connect: { id: data.user_id },
        },
      },
    })
    return client
  }

  async update(data: ClientUpdateInput) {
    await prisma.clients.update({
      where: { id: data.id, user_id: data.user_id },
      data: {
        name: data.name,
        instagram_name: data.instagram_name,
        email: data.email,
      },
    })
  }

  async softDelete(id: string, user_id: string) {
    await prisma.clients.update({
      where: { id, user_id },
      data: { deleted_at: new Date() },
    })
  }

  async findClient(email: string, user_id: string) {
    const client = await prisma.clients.findFirst({
      where: {
        email,
        user_id,
      },
    })

    return client
  }

  async findById(id: string, user_id: string) {
    const client = await prisma.clients.findFirst({
      where: {
        id,
        user_id,
      },
    })

    return client
  }

  async findAll(user_id: string) {
    const clients = await prisma.clients.findMany({
      where: { user_id, deleted_at: null },
    })

    return clients
  }
}
