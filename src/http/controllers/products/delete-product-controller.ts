import { PrismaProductRepository } from '@/repositories/prisma/products-repository'
import { DeleteProductUseCase } from '@/use-cases/delete-product-use-case'
import { ProductNotFoundError } from '@/use-cases/errors/product-not-found-error'
import { FastifyReply, FastifyRequest } from 'fastify'
import { z } from 'zod'

export async function deleteProduct(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const deleteProductParamsSchema = z.object({
    id: z.string(),
  })

  const { id } = deleteProductParamsSchema.parse(request.params)

  try {
    const productRepository = new PrismaProductRepository()
    const deleteProductUseCase = new DeleteProductUseCase(productRepository)

    await deleteProductUseCase.execute({
      id,
      user_id: request.user_id,
    })

    return reply.status(204).send()
  } catch (error) {
    if (error instanceof ProductNotFoundError) {
      return reply.status(404).send({ message: error.message })
    }

    throw error
  }
}
