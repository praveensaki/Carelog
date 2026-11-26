import { Body, Controller, Get, NotFoundException, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ArrayMaxSize, IsArray, IsOptional, IsString, IsUUID, Length } from 'class-validator';
import { In, Repository } from 'typeorm';
import { CurrentUser, UserGuard } from '../common/current-user.js';
import { Appointment, Medication, Symptom, User, VisitSummary } from '../entities/index.js';
import { stockholm } from '../profile/profile.service.js';

class CreateSummaryDto {
  @IsOptional() @IsUUID() appointmentId?: string;
  @IsArray() @ArrayMaxSize(50) @IsUUID('all', { each: true }) medicationIds: string[];
  @IsArray() @ArrayMaxSize(50) @IsUUID('all', { each: true }) symptomIds: string[];
  @IsArray() @ArrayMaxSize(10) @IsString({ each: true }) @Length(1, 200, { each: true }) questions: string[];
  @IsOptional() @IsString() @Length(0, 500) note?: string;
}

export function composeSummary(input: {
  appointment: Appointment | null;
  medications: Medication[];
  symptoms: Symptom[];
  questions: string[];
  note?: string;
}): string {
  const lines: string[] = ['Visit preparation (shared from Carelog)'];
  if (input.appointment) {
    const when = stockholm(input.appointment.startsAt);
    lines.push(`Appointment: ${input.appointment.title}${input.appointment.clinic ? `, ${input.appointment.clinic}` : ''}, ${when}`);
  }
  lines.push('', 'Current medications:');
  lines.push(...(input.medications.length
    ? input.medications.map((m) => `• ${m.name}${m.dose ? ` ${m.dose}` : ''}${m.schedule ? `, ${m.schedule}` : ''}`)
    : ['• None selected']));
  lines.push('', 'Symptoms I want to mention:');
  lines.push(...(input.symptoms.length
    ? input.symptoms.map((s) => `• ${s.notedOn}: ${s.description}${s.severity ? ` (${s.severity}/5)` : ''}`)
    : ['• None selected']));
  if (input.questions.length) lines.push('', 'My questions:', ...input.questions.map((q) => `• ${q.trim()}`));
  if (input.note?.trim()) lines.push('', `Note: ${input.note.trim()}`);
  lines.push('', 'Written by the patient with Carelog. Not a medical record.');
  return lines.join('\n');
}

/**
 * Visit preparation (N-04): the user picks exactly what to include, reviews the
 * text, and only then marks it as shared. Nothing is sent to a clinic automatically.
 */
@Controller('visit-summaries')
@UseGuards(UserGuard)
export class VisitsController {
  constructor(
    @InjectRepository(VisitSummary) private readonly summaries: Repository<VisitSummary>,
    @InjectRepository(Medication) private readonly meds: Repository<Medication>,
    @InjectRepository(Symptom) private readonly symptoms: Repository<Symptom>,
    @InjectRepository(Appointment) private readonly appts: Repository<Appointment>,
  ) {}

  @Get()
  list(@CurrentUser() user: User) {
    return this.summaries.find({ where: { userId: user.id }, order: { createdAt: 'DESC' }, take: 20 });
  }

  @Post()
  async create(@CurrentUser() user: User, @Body() dto: CreateSummaryDto) {
    const userId = user.id;
    const [medications, symptoms, appointment] = await Promise.all([
      dto.medicationIds.length ? this.meds.findBy({ userId, id: In(dto.medicationIds) }) : [],
      dto.symptomIds.length ? this.symptoms.findBy({ userId, id: In(dto.symptomIds) }) : [],
      dto.appointmentId ? this.appts.findOneBy({ userId, id: dto.appointmentId }) : null,
    ]);
    const body = composeSummary({ appointment, medications, symptoms, questions: dto.questions, note: dto.note });
    return this.summaries.save(
      this.summaries.create({ userId, appointmentId: appointment?.id ?? null, body, status: 'draft', sharedAt: null }),
    );
  }

  @Post(':id/share')
  async share(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string) {
    const s = await this.summaries.findOneBy({ id, userId: user.id });
    if (!s) throw new NotFoundException();
    s.status = 'shared';
    s.sharedAt = new Date();
    return this.summaries.save(s);
  }
}
