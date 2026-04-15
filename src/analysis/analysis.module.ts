import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Analysis } from './entities/analysis.entity';
import { Session } from '../sessions/entities/session.entity';
import { AnalysisService } from './analysis.service';
import { AnalysisRepository } from './analysis.repository';

@Module({
  imports: [TypeOrmModule.forFeature([Analysis, Session])],
  providers: [AnalysisService, AnalysisRepository],
  exports: [AnalysisService],
})
export class AnalysisModule {}
