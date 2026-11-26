import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { MoreThanOrEqual, Repository } from 'typeorm';
import { Appointment, Medication, Symptom } from '../entities/index.js';

export type Source = 'chat' | 'manual';

export interface ProfileSnapshot {
  medications: Medication[];
  symptoms: Symptom[];
  appointments: Appointment[];
}

export interface NewMedication { name: string; dose?: string | null; schedule?: string | null }
export interface NewSymptom { description: string; severity?: number | null; notedOn?: string }
export interface NewAppointment { title: string; clinic?: string | null; startsAt: string | Date }

export const stockholm = (d: Date) =>
  d.toLocaleString('sv-SE', { timeZone: 'Europe/Stockholm', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });

/** Today's calendar date in Sweden, as YYYY-MM-DD. */
export const today = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Stockholm' });

/** Everything Carelog remembers about a user (N-02). One place, so chat and UI never disagree. */
@Injectable()
export class ProfileService {
  constructor(
    @InjectRepository(Medication) private readonly meds: Repository<Medication>,
    @InjectRepository(Symptom) private readonly symptoms: Repository<Symptom>,
    @InjectRepository(Appointment) private readonly appts: Repository<Appointment>,
  ) {}

  async snapshot(userId: string): Promise<ProfileSnapshot> {
    const since = new Date(Date.now() - 24 * 3600 * 1000);
    const [medications, symptoms, appointments] = await Promise.all([
      this.meds.find({ where: { userId }, order: { name: 'ASC' } }),
      this.symptoms.find({ where: { userId }, order: { notedOn: 'DESC', createdAt: 'DESC' }, take: 30 }),
      this.appts.find({ where: { userId, startsAt: MoreThanOrEqual(since) }, order: { startsAt: 'ASC' } }),
    ]);
    return { medications, symptoms, appointments };
  }

  async addMedication(userId: string, m: NewMedication, source: Source): Promise<Medication> {
    const name = m.name.trim();
    const existing = await this.meds
      .createQueryBuilder('m')
      .where('m.userId = :userId AND lower(m.name) = lower(:name)', { userId, name })
      .getOne();
    if (existing) {
      // Update instead of duplicating: "I now take 1000 mg" should change the stored dose.
      existing.dose = m.dose ?? existing.dose;
      existing.schedule = m.schedule ?? existing.schedule;
      return this.meds.save(existing);
    }
    return this.meds.save(this.meds.create({ userId, name, dose: m.dose ?? null, schedule: m.schedule ?? null, source }));
  }

  async removeMedicationByName(userId: string, name: string): Promise<boolean> {
    const res = await this.meds
      .createQueryBuilder()
      .delete()
      .where('"userId" = :userId AND lower(name) = lower(:name)', { userId, name: name.trim() })
      .execute();
    return (res.affected ?? 0) > 0;
  }

  addSymptom(userId: string, s: NewSymptom, source: Source): Promise<Symptom> {
    const severity = s.severity == null ? null : Math.min(5, Math.max(1, Math.round(s.severity)));
    return this.symptoms.save(
      this.symptoms.create({ userId, description: s.description.trim(), severity, notedOn: s.notedOn ?? today(), source }),
    );
  }

  addAppointment(userId: string, a: NewAppointment, source: Source): Promise<Appointment> {
    return this.appts.save(
      this.appts.create({ userId, title: a.title.trim(), clinic: a.clinic ?? null, startsAt: new Date(a.startsAt), source }),
    );
  }

  async remove(userId: string, kind: 'medications' | 'symptoms' | 'appointments', id: string): Promise<void> {
    const repo = { medications: this.meds, symptoms: this.symptoms, appointments: this.appts }[kind] as Repository<
      Medication | Symptom | Appointment
    >;
    const res = await repo.delete({ id, userId });
    if (!res.affected) throw new NotFoundException();
  }

  /** Compact text form given to the language model as context. */
  static toPromptContext(p: ProfileSnapshot): string {
    const meds = p.medications.map((m) => `- ${m.name}${m.dose ? ` ${m.dose}` : ''}${m.schedule ? `, ${m.schedule}` : ''}`);
    const sym = p.symptoms.slice(0, 10).map((s) => `- ${s.notedOn}: ${s.description}${s.severity ? ` (severity ${s.severity}/5)` : ''}`);
    const appts = p.appointments.map((a) => `- ${stockholm(a.startsAt)} ${a.title}${a.clinic ? ` at ${a.clinic}` : ''}`);
    return [
      'Medications:', ...(meds.length ? meds : ['- none recorded']),
      'Recent symptoms:', ...(sym.length ? sym : ['- none recorded']),
      'Upcoming appointments:', ...(appts.length ? appts : ['- none recorded']),
    ].join('\n');
  }
}
