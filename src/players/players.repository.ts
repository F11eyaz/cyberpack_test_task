import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Session } from '../sessions/entities/session.entity';
import { Analysis } from '../analysis/entities/analysis.entity';

@Injectable()
export class PlayersRepository {
  constructor(
    @InjectRepository(Session)
    private readonly sessionRepo: Repository<Session>,
    @InjectRepository(Analysis)
    private readonly analysisRepo: Repository<Analysis>,
  ) {}

  async getPlayerSummary(playerId: string) {
    const sessions = await this.sessionRepo.find({ where: { playerId } });
    if (sessions.length === 0) return null;

    const sessionIds = sessions.map((s) => s.sessionId);
    const analyses = await this.analysisRepo.find({
      where: { sessionId: In(sessionIds), status: 'completed' },
    });

    const avgSkill =
      analyses.length > 0
        ? parseFloat(
            (analyses.reduce((sum, a) => sum + a.skillScore, 0) / analyses.length).toFixed(2),
          )
        : 0;

    const styleCounts: Record<string, number> = {};
    for (const a of analyses) {
      styleCounts[a.playStyle] = (styleCounts[a.playStyle] || 0) + 1;
    }
    const dominantPlayStyle =
      Object.entries(styleCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'unknown';

    return { totalSessions: sessions.length, avgSkill, dominantPlayStyle };
  }
}
