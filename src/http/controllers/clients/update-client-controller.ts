import { PrismaClientRepository } from '@/repositories/prisma/client-repository'
import { UpdateClientUseCase } from '@/use-cases/update-client-use-case'
import { ClientNotFoundError } from '@/use-cases/errors/client-not-found-error'
import { FastifyReply, FastifyRequest } from 'fastify'
import { z } from 'zod'

export async function updateClient(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const updateClientParamsSchema = z.object({
    id: z.string(),
  })

  const updateClientBodySchema = z.object({
    name: z.string().min(3).optional(),
    instagram_name: z.string().optional(),
    email: z.string().email().optional(),
  })

  const { id } = updateClientParamsSchema.parse(request.params)
  const data = updateClientBodySchema.parse(request.body)

  try {
    const clientRepository = new PrismaClientRepository()
    const updateClientUseCase = new UpdateClientUseCase(clientRepository)

    const client = await updateClientUseCase.execute({
      id,
      user_id: request.user_id,
      ...data,
    })

    return reply.status(200).send(client)
  } catch (error) {
    if (error instanceof ClientNotFoundError) {
      return reply.status(404).send({ message: error.message })
    }

    throw error
  }
}
