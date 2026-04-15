import { Column, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

@Entity('analyses')
export class Analysis {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  sessionId: string;

  @Column({ default: 'pending' })
  status: string; // pending | processing | completed | failed

  @Column({ nullable: true })
  playStyle: string;

  @Column('float', { nullable: true })
  skillScore: number;

  @Column('float', { nullable: true })
  survivability: number;

  @Column({ nullable: true })
  recommendation: string;

  @UpdateDateColumn()
  updatedAt: Date;
}
