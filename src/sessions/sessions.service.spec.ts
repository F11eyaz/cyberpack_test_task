import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { SessionsService } from './sessions.service';
import { SessionsRepository } from './sessions.repository';
import { AnalysisService } from '../analysis/analysis.service';
import { CreateSessionDto } from './dto/create-session.dto';

const mockSession = {
  id: 'uuid-1',
  sessionId: 'session_1',
  playerId: 'user_123',
  duration: 420,
  events: [
    { type: 'kill', value: 1, time: 10 },
    { type: 'death', value: 1, time: 20 },
    { type: 'loot', value: 3, time: 50 },
  ],
  createdAt: new Date(),
};

describe('SessionsService', () => {
  let service: SessionsService;
  let sessionsRepository: jest.Mocked<SessionsRepository>;
  let analysisService: jest.Mocked<AnalysisService>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SessionsService,
        {
          provide: SessionsRepository,
          useValue: {
            create: jest.fn(),
            findBySessionId: jest.fn(),
          },
        },
        {
          provide: AnalysisService,
          useValue: {
            triggerAnalysis: jest.fn(),
            getStatus: jest.fn(),
            getAnalysis: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<SessionsService>(SessionsService);
    sessionsRepository = module.get(SessionsRepository);
    analysisService = module.get(AnalysisService);
  });

  describe('create', () => {
    it('should create a session and return { status: created }', async () => {
      sessionsRepository.create.mockResolvedValue(mockSession as any);

      const dto: CreateSessionDto = {
        playerId: 'user_123',
        sessionId: 'session_1',
        duration: 420,
        events: [{ type: 'kill', value: 1, time: 10 }],
      };

      const result = await service.create(dto);

      expect(result).toEqual({ status: 'created' });
      expect(sessionsRepository.create).toHaveBeenCalledWith(dto);
    });
  });

  describe('findById', () => {
    it('should return session when found', async () => {
      sessionsRepository.findBySessionId.mockResolvedValue(mockSession as any);

      const result = await service.findById('session_1');

      expect(result).toEqual(mockSession);
      expect(sessionsRepository.findBySessionId).toHaveBeenCalledWith('session_1');
    });

    it('should throw NotFoundException when session does not exist', async () => {
      sessionsRepository.findBySessionId.mockResolvedValue(null);

      await expect(service.findById('missing')).rejects.toThrow(NotFoundException);
    });
  });

  describe('triggerAnalysis', () => {
    it('should delegate to analysisService when session exists', async () => {
      sessionsRepository.findBySessionId.mockResolvedValue(mockSession as any);
      analysisService.triggerAnalysis.mockResolvedValue({ status: 'processing' });

      const result = await service.triggerAnalysis('session_1');

      expect(result).toEqual({ status: 'processing' });
      expect(analysisService.triggerAnalysis).toHaveBeenCalledWith('session_1');
    });

    it('should throw NotFoundException when session does not exist', async () => {
      sessionsRepository.findBySessionId.mockResolvedValue(null);

      await expect(service.triggerAnalysis('missing')).rejects.toThrow(NotFoundException);
    });
  });

  describe('getAnalysisStatus', () => {
    it('should return status from analysisService', async () => {
      sessionsRepository.findBySessionId.mockResolvedValue(mockSession as any);
      analysisService.getStatus.mockResolvedValue({ status: 'completed' });

      const result = await service.getAnalysisStatus('session_1');

      expect(result).toEqual({ status: 'completed' });
    });

    it('should throw NotFoundException when session does not exist', async () => {
      sessionsRepository.findBySessionId.mockResolvedValue(null);

      await expect(service.getAnalysisStatus('missing')).rejects.toThrow(NotFoundException);
    });
  });

  describe('getAnalysis', () => {
    it('should return analysis result from analysisService', async () => {
      const analysisResult = {
        playStyle: 'aggressive',
        skillScore: 0.72,
        survivability: 0.4,
        recommendation: 'Play more defensively',
      };
      sessionsRepository.findBySessionId.mockResolvedValue(mockSession as any);
      analysisService.getAnalysis.mockResolvedValue(analysisResult);

      const result = await service.getAnalysis('session_1');

      expect(result).toEqual(analysisResult);
    });

    it('should throw NotFoundException when session does not exist', async () => {
      sessionsRepository.findBySessionId.mockResolvedValue(null);

      await expect(service.getAnalysis('missing')).rejects.toThrow(NotFoundException);
    });
  });
});
