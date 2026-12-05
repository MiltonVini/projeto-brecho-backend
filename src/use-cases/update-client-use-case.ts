import { IClientRepository } from '@/repositories/i-client-repository'
import { Clients } from '@prisma/client'
import { ClientNotFoundError } from './errors/client-not-found-error'

interface UpdateClientUseCaseRequest {
  id: string
  user_id: string
  name?: string
  instagram_name?: string
  email?: string
}

export class UpdateClientUseCase {
  constructor(private clientRepository: IClientRepository) {
    this.clientRepository = clientRepository
  }

  async execute(data: UpdateClientUseCaseRequest): Promise<Clients> {
    const client = await this.clientRepository.findById(data.id, data.user_id)

    if (!client || client.deleted_at) {
      throw new ClientNotFoundError()
    }

    await this.clientRepository.update(data)

    const updated = await this.clientRepository.findById(data.id, data.user_id)

    if (!updated) {
      throw new ClientNotFoundError()
    }

    return updated
  }
}
