import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { GameEvent } from '../../common/types/game-event.type';

@Entity('sessions')
export class Session {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  sessionId: string;

  @Column()
  playerId: string;

  @Column()
  duration: number;

  @Column('jsonb')
  events: GameEvent[];

  @CreateDateColumn()
  createdAt: Date;
}
