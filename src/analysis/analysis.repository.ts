import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Analysis } from './entities/analysis.entity';

@Injectable()
export class AnalysisRepository {
  constructor(
    @InjectRepository(Analysis)
    private readonly repo: Repository<Analysis>,
  ) {}

  async create(data: Partial<Analysis>): Promise<Analysis> {
    const analysis = this.repo.create(data);
    return this.repo.save(analysis);
  }

  async findBySessionId(sessionId: string): Promise<Analysis | null> {
    return this.repo.findOne({ where: { sessionId } });
  }

  async update(sessionId: string, data: Partial<Analysis>): Promise<void> {
    await this.repo.update({ sessionId }, data);
  }

  async setStatus(sessionId: string, status: string): Promise<void> {
    await this.repo.update({ sessionId }, { status });
  }
}
