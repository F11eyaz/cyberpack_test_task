import { ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Session } from './entities/session.entity';
import { CreateSessionDto } from './dto/create-session.dto';

@Injectable()
export class SessionsRepository {
  constructor(
    @InjectRepository(Session)
    private readonly repo: Repository<Session>,
  ) {}

  async create(dto: CreateSessionDto): Promise<Session> {
    const existing = await this.repo.findOne({ where: { sessionId: dto.sessionId } });
    if (existing) {
      throw new ConflictException(`Session ${dto.sessionId} already exists`);
    }
    const session = this.repo.create(dto);
    return this.repo.save(session);
  }

  async findBySessionId(sessionId: string): Promise<Session | null> {
    return this.repo.findOne({ where: { sessionId } });
  }

  async findByPlayerId(playerId: string): Promise<Session[]> {
    return this.repo.find({ where: { playerId } });
  }
}
