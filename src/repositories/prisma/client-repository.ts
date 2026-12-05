import { Prisma } from '@prisma/client'
import { ClientUpdateInput, IClientRepository } from '../i-client-repository'
import { prisma } from '@/lib/prisma'

export class PrismaClientRepository implements IClientRepository {
  async create(data: Prisma.ClientsCreateInput) {
    const client = await prisma.clients.create({
      data: {
        name: data.name,
        instagram_name: data.instagram_name,
        email: data.email,
      },
    })
    return client
  }

  async update(data: ClientUpdateInput) {
    await prisma.clients.update({
      where: { id: data.id },
      data: {
        name: data.name,
        instagram_name: data.instagram_name,
        email: data.email,
      },
    })
  }

  async softDelete(id: string) {
    await prisma.clients.update({
      where: { id },
      data: { deleted_at: new Date() },
    })
  }

  async findClient(email: string) {
    const client = await prisma.clients.findFirst({
      where: {
        email,
      },
    })

    return client
  }

  async findById(id: string) {
    const client = await prisma.clients.findFirst({
      where: {
        id,
      },
    })

    return client
  }

  async findAll() {
    const clients = await prisma.clients.findMany({
      where: { deleted_at: null },
    })

    return clients
  }
}
