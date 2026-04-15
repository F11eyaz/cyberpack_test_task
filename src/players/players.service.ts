import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PlayersRepository } from './players.repository';

@Injectable()
export class PlayersService {
  private readonly logger = new Logger(PlayersService.name);

  constructor(private readonly playersRepository: PlayersRepository) {}

  async getSummary(playerId: string) {
    const summary = await this.playersRepository.getPlayerSummary(playerId);
    if (!summary) {
      this.logger.warn(`Summary not found for player: ${playerId}`);
      throw new NotFoundException(`No sessions found for player ${playerId}`);
    }
    this.logger.log(`Summary fetched for player: ${playerId}`);
    return summary;
  }
}
