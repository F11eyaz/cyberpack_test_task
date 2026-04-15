import { Body, Controller, Get, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { SessionsService } from './sessions.service';
import { CreateSessionDto } from './dto/create-session.dto';

@ApiTags('Sessions')
@Controller('sessions')
export class SessionsController {
  constructor(private readonly sessionsService: SessionsService) {}

  @Post()
  @HttpCode(201)
  @ApiOperation({
    summary: 'Создать игровую сессию',
    description:
      'Сохраняет новую игровую сессию с событиями в базу данных. ' +
      'Если сессия с таким sessionId уже существует, вернёт ошибку 409.',
  })
  @ApiResponse({ status: 201, description: 'Сессия успешно создана' })
  @ApiResponse({ status: 400, description: 'Невалидные входные данные' })
  @ApiResponse({ status: 409, description: 'Сессия с таким sessionId уже существует' })
  create(@Body() dto: CreateSessionDto) {
    return this.sessionsService.create(dto);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Получить сессию',
    description: 'Возвращает данные сессии по её sessionId, включая все события.',
  })
  @ApiParam({ name: 'id', example: 'session_1', description: 'Идентификатор сессии' })
  @ApiResponse({ status: 200, description: 'Данные сессии' })
  @ApiResponse({ status: 404, description: 'Сессия не найдена' })
  findOne(@Param('id') id: string) {
    return this.sessionsService.findById(id);
  }

  @Post(':id/analyze')
  @HttpCode(202)
  @ApiOperation({
    summary: 'Запустить анализ сессии',
    description:
      'Запускает анализ поведения игрока в фоне, не блокируя API. ' +
      'Если анализ уже выполнен, повторного пересчёта не будет. ' +
      'Для получения результата используйте GET /sessions/:id/analysis.',
  })
  @ApiParam({ name: 'id', example: 'session_1', description: 'Идентификатор сессии' })
  @ApiResponse({ status: 202, description: 'Анализ запущен или уже завершён' })
  @ApiResponse({ status: 404, description: 'Сессия не найдена' })
  analyze(@Param('id') id: string) {
    return this.sessionsService.triggerAnalysis(id);
  }

  @Get(':id/analysis-status')
  @ApiOperation({
    summary: 'Статус анализа',
    description:
      'Возвращает текущий статус анализа: not_started, processing, completed или failed.',
  })
  @ApiParam({ name: 'id', example: 'session_1', description: 'Идентификатор сессии' })
  @ApiResponse({ status: 200, description: 'Текущий статус анализа' })
  @ApiResponse({ status: 404, description: 'Сессия не найдена' })
  getAnalysisStatus(@Param('id') id: string) {
    return this.sessionsService.getAnalysisStatus(id);
  }

  @Get(':id/analysis')
  @ApiOperation({
    summary: 'Результат анализа',
    description:
      'Возвращает результат анализа: стиль игры, skillScore, survivability и рекомендацию. ' +
      'Доступен только после того как статус стал completed.',
  })
  @ApiParam({ name: 'id', example: 'session_1', description: 'Идентификатор сессии' })
  @ApiResponse({ status: 200, description: 'Результат анализа' })
  @ApiResponse({ status: 404, description: 'Сессия не найдена или анализ ещё не завершён' })
  getAnalysis(@Param('id') id: string) {
    return this.sessionsService.getAnalysis(id);
  }
}
