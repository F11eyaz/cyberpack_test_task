import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { CreateSessionDto } from './dto/create-session.dto';
import { SessionsRepository } from './sessions.repository';
import { AnalysisService } from '../analysis/analysis.service';

@Injectable()
export class SessionsService {
  private readonly logger = new Logger(SessionsService.name);

  constructor(
    private readonly sessionsRepository: SessionsRepository,
    private readonly analysisService: AnalysisService,
  ) {}

  async create(dto: CreateSessionDto) {
    await this.sessionsRepository.create(dto);
    this.logger.log(`Session created: ${dto.sessionId} for player ${dto.playerId}`);
    return { status: 'created' };
  }

  async findById(sessionId: string) {
    const session = await this.sessionsRepository.findBySessionId(sessionId);
    if (!session) {
      this.logger.warn(`Session not found: ${sessionId}`);
      throw new NotFoundException(`Session ${sessionId} not found`);
    }
    return session;
  }

  async triggerAnalysis(sessionId: string) {
    const session = await this.sessionsRepository.findBySessionId(sessionId);
    if (!session) {
      this.logger.warn(`Trigger analysis failed — session not found: ${sessionId}`);
      throw new NotFoundException(`Session ${sessionId} not found`);
    }
    this.logger.log(`Analysis triggered for session: ${sessionId}`);
    return this.analysisService.triggerAnalysis(sessionId);
  }

  async getAnalysisStatus(sessionId: string) {
    const session = await this.sessionsRepository.findBySessionId(sessionId);
    if (!session) {
      this.logger.warn(`Status check failed — session not found: ${sessionId}`);
      throw new NotFoundException(`Session ${sessionId} not found`);
    }
    return this.analysisService.getStatus(sessionId);
  }

  async getAnalysis(sessionId: string) {
    const session = await this.sessionsRepository.findBySessionId(sessionId);
    if (!session) {
      this.logger.warn(`Get analysis failed — session not found: ${sessionId}`);
      throw new NotFoundException(`Session ${sessionId} not found`);
    }
    return this.analysisService.getAnalysis(sessionId);
  }
}
