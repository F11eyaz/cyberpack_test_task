import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsNumber, IsString, Min, ValidateNested } from 'class-validator';

export class GameEventDto {
  @ApiProperty({ example: 'kill', description: 'Тип события: kill, death, loot' })
  @IsString()
  type: string;

  @ApiProperty({ example: 1, description: 'Значение события' })
  @IsNumber()
  @Min(0)
  value: number;

  @ApiProperty({ example: 10, description: 'Время события в секундах от начала сессии' })
  @IsNumber()
  @Min(0)
  time: number;
}

export class CreateSessionDto {
  @ApiProperty({ example: 'user_123', description: 'Идентификатор игрока' })
  @IsString()
  playerId: string;

  @ApiProperty({ example: 'session_1', description: 'Уникальный идентификатор сессии' })
  @IsString()
  sessionId: string;

  @ApiProperty({ example: 420, description: 'Длительность сессии в секундах' })
  @IsNumber()
  @Min(0)
  duration: number;

  @ApiProperty({
    description: 'Список игровых событий',
    type: [GameEventDto],
    example: [
      { type: 'kill', value: 1, time: 10 },
      { type: 'death', value: 1, time: 20 },
      { type: 'loot', value: 3, time: 50 },
    ],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => GameEventDto)
  events: GameEventDto[];
}
