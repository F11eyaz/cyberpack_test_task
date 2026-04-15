import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { AnalysisService } from './analysis.service';
import { AnalysisRepository } from './analysis.repository';
import { Session } from '../sessions/entities/session.entity';

const mockAnalysisRepository = {
  findBySessionId: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  setStatus: jest.fn(),
};

const mockSessionRepository = {
  findOne: jest.fn(),
};

describe('AnalysisService', () => {
  let service: AnalysisService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AnalysisService,
        { provide: AnalysisRepository, useValue: mockAnalysisRepository },
        { provide: getRepositoryToken(Session), useValue: mockSessionRepository },
      ],
    }).compile();

    service = module.get<AnalysisService>(AnalysisService);
    jest.clearAllMocks();
  });

  // ------------------------------------------------------------------ //
  //  calculateAnalysis — pure logic, no DB calls                        //
  // ------------------------------------------------------------------ //
  describe('calculateAnalysis', () => {
    it('should return aggressive playStyle when kills dominate', () => {
      const events = [
        { type: 'kill', value: 6, time: 10 },
        { type: 'death', value: 2, time: 30 },
      ];
      const result = service.calculateAnalysis(events, 420);
      expect(result.playStyle).toBe('aggressive'); // 6 > 2 * 1.5
    });

    it('should return passive playStyle when deaths dominate', () => {
      const events = [
        { type: 'kill', value: 1, time: 10 },
        { type: 'death', value: 5, time: 20 },
      ];
      const result = service.calculateAnalysis(events, 420);
      expect(result.playStyle).toBe('passive'); // 5 > 1 * 1.5
    });

    it('should return balanced playStyle with equal kills and deaths', () => {
      const events = [
        { type: 'kill', value: 3, time: 10 },
        { type: 'death', value: 3, time: 20 },
      ];
      const result = service.calculateAnalysis(events, 420);
      expect(result.playStyle).toBe('balanced');
    });

    it('should return survivability of 1.0 when there are no deaths', () => {
      const events = [{ type: 'kill', value: 5, time: 10 }];
      const result = service.calculateAnalysis(events, 420);
      expect(result.survivability).toBe(1.0);
    });

    it('should decrease survivability as deaths increase', () => {
      const twoDeaths = service.calculateAnalysis(
        [{ type: 'death', value: 2, time: 10 }],
        420,
      );
      const fiveDeaths = service.calculateAnalysis(
        [{ type: 'death', value: 5, time: 10 }],
        420,
      );
      expect(twoDeaths.survivability).toBeGreaterThan(fiveDeaths.survivability);
    });

    it('should keep skillScore in [0, 1] range', () => {
      const events = [
        { type: 'kill', value: 10, time: 5 },
        { type: 'death', value: 2, time: 15 },
        { type: 'loot', value: 3, time: 25 },
      ];
      const result = service.calculateAnalysis(events, 300);
      expect(result.skillScore).toBeGreaterThanOrEqual(0);
      expect(result.skillScore).toBeLessThanOrEqual(1);
    });

    it('should recommend defensive play for aggressive player with low survivability', () => {
      // kills=6, deaths=2 → aggressive; survivability=1/3≈0.33 < 0.5
      const events = [
        { type: 'kill', value: 6, time: 10 },
        { type: 'death', value: 2, time: 20 },
      ];
      const result = service.calculateAnalysis(events, 420);
      expect(result.recommendation).toBe('Play more defensively');
    });

    it('should recommend aggression for passive player', () => {
      const events = [
        { type: 'kill', value: 1, time: 10 },
        { type: 'death', value: 5, time: 20 },
      ];
      const result = service.calculateAnalysis(events, 420);
      expect(result.recommendation).toContain('aggressive');
    });
  });

  // ------------------------------------------------------------------ //
  //  triggerAnalysis                                                     //
  // ------------------------------------------------------------------ //
  describe('triggerAnalysis', () => {
    it('should return completed status without recomputing if already done', async () => {
      mockAnalysisRepository.findBySessionId.mockResolvedValue({ status: 'completed' });

      const result = await service.triggerAnalysis('session_1');

      expect(result).toEqual({ status: 'completed' });
      expect(mockAnalysisRepository.create).not.toHaveBeenCalled();
    });

    it('should create a new analysis record and return processing', async () => {
      mockAnalysisRepository.findBySessionId.mockResolvedValue(null);
      mockAnalysisRepository.create.mockResolvedValue({
        sessionId: 'session_1',
        status: 'processing',
      });
      // runAnalysis will fail gracefully because findOne returns null
      mockSessionRepository.findOne.mockResolvedValue(null);

      const result = await service.triggerAnalysis('session_1');

      expect(result).toEqual({ status: 'processing' });
      expect(mockAnalysisRepository.create).toHaveBeenCalledWith({
        sessionId: 'session_1',
        status: 'processing',
      });

      // Let the fire-and-forget microtask settle
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    it('should reset status to processing if previously failed', async () => {
      mockAnalysisRepository.findBySessionId.mockResolvedValue({ status: 'failed' });
      mockAnalysisRepository.setStatus.mockResolvedValue(undefined);
      mockSessionRepository.findOne.mockResolvedValue(null);

      const result = await service.triggerAnalysis('session_1');

      expect(result).toEqual({ status: 'processing' });
      expect(mockAnalysisRepository.setStatus).toHaveBeenCalledWith('session_1', 'processing');

      await new Promise((resolve) => setTimeout(resolve, 0));
    });
  });

  // ------------------------------------------------------------------ //
  //  getStatus                                                           //
  // ------------------------------------------------------------------ //
  describe('getStatus', () => {
    it('should return not_started when no analysis record exists', async () => {
      mockAnalysisRepository.findBySessionId.mockResolvedValue(null);

      const result = await service.getStatus('session_1');

      expect(result).toEqual({ status: 'not_started' });
    });

    it('should return the current status of the analysis', async () => {
      mockAnalysisRepository.findBySessionId.mockResolvedValue({ status: 'processing' });

      const result = await service.getStatus('session_1');

      expect(result).toEqual({ status: 'processing' });
    });
  });

  // ------------------------------------------------------------------ //
  //  getAnalysis                                                         //
  // ------------------------------------------------------------------ //
  describe('getAnalysis', () => {
    it('should return analysis result when status is completed', async () => {
      const mockAnalysis = {
        status: 'completed',
        playStyle: 'aggressive',
        skillScore: 0.72,
        survivability: 0.33,
        recommendation: 'Play more defensively',
      };
      mockAnalysisRepository.findBySessionId.mockResolvedValue(mockAnalysis);

      const result = await service.getAnalysis('session_1');

      expect(result).toEqual({
        playStyle: 'aggressive',
        skillScore: 0.72,
        survivability: 0.33,
        recommendation: 'Play more defensively',
      });
    });

    it('should throw NotFoundException when analysis is still processing', async () => {
      mockAnalysisRepository.findBySessionId.mockResolvedValue({ status: 'processing' });

      await expect(service.getAnalysis('session_1')).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException when no analysis record exists', async () => {
      mockAnalysisRepository.findBySessionId.mockResolvedValue(null);

      await expect(service.getAnalysis('session_1')).rejects.toThrow(NotFoundException);
    });
  });
});
