import { IClientRepository } from '@/repositories/i-client-repository'
import { ClientNotFoundError } from './errors/client-not-found-error'

interface GetClientUseCaseRequest {
  id: string
  user_id: string
}

export class GetClientUseCase {
  constructor(private clientsRepository: IClientRepository) {
    this.clientsRepository = clientsRepository
  }

  async execute(data: GetClientUseCaseRequest) {
    const client = await this.clientsRepository.findById(data.id, data.user_id)

    if (!client) {
      throw new ClientNotFoundError()
    }

    return client
  }
}
