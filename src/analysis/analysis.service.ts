import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AnalysisRepository } from './analysis.repository';
import { Session } from '../sessions/entities/session.entity';
import { GameEvent } from '../common/types/game-event.type';

@Injectable()
export class AnalysisService {
  private readonly logger = new Logger(AnalysisService.name);

  constructor(
    private readonly analysisRepository: AnalysisRepository,
    @InjectRepository(Session)
    private readonly sessionRepo: Repository<Session>,
  ) {}

  async triggerAnalysis(sessionId: string): Promise<{ status: string }> {
    const existing = await this.analysisRepository.findBySessionId(sessionId);

    // Caching: if already completed, don't recompute
    if (existing?.status === 'completed') {
      return { status: 'completed' };
    }

    if (!existing) {
      await this.analysisRepository.create({ sessionId, status: 'processing' });
    } else {
      await this.analysisRepository.setStatus(sessionId, 'processing');
    }

    // Simplest async queue: fire and forget
    Promise.resolve()
      .then(() => this.runAnalysis(sessionId))
      .catch((err) =>
        this.logger.error(`Unhandled analysis error for ${sessionId}`, err.message),
      );

    return { status: 'processing' };
  }

  private async runAnalysis(sessionId: string): Promise<void> {
    try {
      const session = await this.sessionRepo.findOne({ where: { sessionId } });
      if (!session) throw new Error(`Session ${sessionId} not found`);

      const result = this.calculateAnalysis(session.events, session.duration);
      await this.analysisRepository.update(sessionId, { ...result, status: 'completed' });
      this.logger.log(`Analysis completed for session ${sessionId}`);
    } catch (error) {
      this.logger.error(`Analysis failed for session ${sessionId}: ${error.message}`);
      await this.analysisRepository.setStatus(sessionId, 'failed');
    }
  }

  calculateAnalysis(events: GameEvent[], duration: number) {
    const kills = events
      .filter((e) => e.type === 'kill')
      .reduce((s, e) => s + e.value, 0);
    const deaths = events
      .filter((e) => e.type === 'death')
      .reduce((s, e) => s + e.value, 0);

    // Play style: based on kill/death dominance
    let playStyle: string;
    if (kills > deaths * 1.5) playStyle = 'aggressive';
    else if (deaths > kills * 1.5) playStyle = 'passive';
    else playStyle = 'balanced';

    // Survivability: inversely proportional to total deaths (0–1 scale)
    const survivability = parseFloat((1 / (1 + deaths)).toFixed(2));

    // Skill score: combination of k/d ratio and event pace (faster = better)
    const kdRatio = deaths === 0 ? kills : kills / deaths;
    const eventRate = events.length / Math.max(duration / 60, 1); // events per minute
    const skillScore = parseFloat(
      Math.min(1, Math.max(0, kdRatio * 0.6 + Math.min(eventRate / 10, 1) * 0.4)).toFixed(2),
    );

    // Recommendation — designed to be extensible for ML/AI later
    let recommendation: string;
    if (playStyle === 'aggressive' && survivability < 0.5) {
      recommendation = 'Play more defensively';
    } else if (playStyle === 'passive') {
      recommendation = 'Try to be more aggressive to improve your score';
    } else if (skillScore > 0.7) {
      recommendation = 'Excellent performance, keep it up';
    } else {
      recommendation = 'Focus on improving your kill/death ratio';
    }

    return { playStyle, skillScore, survivability, recommendation };
  }

  async getStatus(sessionId: string): Promise<{ status: string }> {
    const analysis = await this.analysisRepository.findBySessionId(sessionId);
    if (!analysis) return { status: 'not_started' };
    return { status: analysis.status };
  }

  async getAnalysis(sessionId: string) {
    const analysis = await this.analysisRepository.findBySessionId(sessionId);
    if (!analysis || analysis.status !== 'completed') {
      throw new NotFoundException(
        `Analysis for session ${sessionId} is not completed yet`,
      );
    }
    return {
      playStyle: analysis.playStyle,
      skillScore: analysis.skillScore,
      survivability: analysis.survivability,
      recommendation: analysis.recommendation,
    };
  }
}
