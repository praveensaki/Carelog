import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

/**
 * Pseudonymous user. There is no name, e-mail or personal number on purpose:
 * Carelog is a demo that only ever stores synthetic health data (N-07).
 */
@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 60, nullable: true })
  displayName: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  consentedAt: Date | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}

abstract class Owned {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user?: User;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}

@Entity('medications')
export class Medication extends Owned {
  @Column({ length: 120 })
  name: string;

  @Column({ type: 'varchar', length: 60, nullable: true })
  dose: string | null;

  @Column({ type: 'varchar', length: 120, nullable: true })
  schedule: string | null;

  /** 'chat' when the assistant learned it, 'manual' when the user added it. */
  @Column({ type: 'varchar', length: 10, default: 'manual' })
  source: 'chat' | 'manual';
}

@Entity('symptoms')
export class Symptom extends Owned {
  @Column({ length: 160 })
  description: string;

  /** 1 (mild) to 5 (severe), as the user described it. */
  @Column({ type: 'smallint', nullable: true })
  severity: number | null;

  @Column({ type: 'date' })
  notedOn: string;

  @Column({ type: 'varchar', length: 10, default: 'manual' })
  source: 'chat' | 'manual';
}

@Entity('appointments')
export class Appointment extends Owned {
  @Column({ length: 120 })
  title: string;

  @Column({ type: 'varchar', length: 120, nullable: true })
  clinic: string | null;

  @Column({ type: 'timestamptz' })
  startsAt: Date;

  @Column({ type: 'varchar', length: 10, default: 'manual' })
  source: 'chat' | 'manual';
}

@Entity('messages')
export class Message extends Owned {
  @Column({ type: 'varchar', length: 10 })
  role: 'user' | 'assistant';

  @Column('text')
  content: string;

  /** Set when the safety layer escalated this turn: 'emergency' | 'urgent'. */
  @Column({ type: 'varchar', length: 10, nullable: true })
  escalation: 'emergency' | 'urgent' | null;
}

@Entity('visit_summaries')
export class VisitSummary extends Owned {
  @Column({ type: 'uuid', nullable: true })
  appointmentId: string | null;

  @Column('text')
  body: string;

  /** The user always reviews before anything leaves the app (N-04). */
  @Column({ type: 'varchar', length: 10, default: 'draft' })
  status: 'draft' | 'shared';

  @Column({ type: 'timestamptz', nullable: true })
  sharedAt: Date | null;
}

export const ENTITIES = [User, Medication, Symptom, Appointment, Message, VisitSummary];
