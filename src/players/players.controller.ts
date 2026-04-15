import { Controller, Get, Param } from '@nestjs/common';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { PlayersService } from './players.service';

@ApiTags('Players')
@Controller('players')
export class PlayersController {
  constructor(private readonly playersService: PlayersService) {}

  @Get(':playerId/summary')
  @ApiOperation({
    summary: 'Статистика игрока',
    description:
      'Возвращает агрегированную статистику по всем сессиям игрока: ' +
      'общее количество сессий, средний skillScore и доминирующий стиль игры.',
  })
  @ApiParam({ name: 'playerId', example: 'user_123', description: 'Идентификатор игрока' })
  @ApiResponse({ status: 200, description: 'Агрегированная статистика игрока' })
  @ApiResponse({ status: 404, description: 'Игрок не найден или у него нет сессий' })
  getSummary(@Param('playerId') playerId: string) {
    return this.playersService.getSummary(playerId);
  }
}
