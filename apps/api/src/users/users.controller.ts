import { Body, Controller, Delete, Get, HttpCode, Post, UseGuards } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Equals, IsBoolean, IsOptional, IsString, Length } from 'class-validator';
import { Repository } from 'typeorm';
import { CurrentUser, UserGuard } from '../common/current-user.js';
import { Appointment, Medication, Message, Symptom, User, VisitSummary } from '../entities/index.js';

class CreateUserDto {
  @IsOptional() @IsString() @Length(1, 60) displayName?: string;
  /** The user must confirm they will only enter synthetic (made-up) data (N-07). */
  @IsBoolean() @Equals(true) acceptSyntheticDataOnly: boolean;
}

@Controller()
export class UsersController {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(Medication) private readonly meds: Repository<Medication>,
    @InjectRepository(Symptom) private readonly symptoms: Repository<Symptom>,
    @InjectRepository(Appointment) private readonly appts: Repository<Appointment>,
    @InjectRepository(Message) private readonly messages: Repository<Message>,
    @InjectRepository(VisitSummary) private readonly summaries: Repository<VisitSummary>,
  ) {}

  @Post('users')
  create(@Body() dto: CreateUserDto) {
    return this.users.save(this.users.create({ displayName: dto.displayName ?? null, consentedAt: new Date() }));
  }

  @Get('me')
  @UseGuards(UserGuard)
  me(@CurrentUser() user: User) {
    return user;
  }

  /** N-06 / GDPR art. 20: everything stored about the user, in one JSON document. */
  @Get('me/export')
  @UseGuards(UserGuard)
  async export(@CurrentUser() user: User) {
    const where = { userId: user.id };
    const [medications, symptoms, appointments, messages, visitSummaries] = await Promise.all([
      this.meds.findBy(where),
      this.symptoms.findBy(where),
      this.appts.findBy(where),
      this.messages.find({ where, order: { createdAt: 'ASC' } }),
      this.summaries.findBy(where),
    ]);
    return { exportedAt: new Date().toISOString(), user, medications, symptoms, appointments, messages, visitSummaries };
  }

  /** N-06 / GDPR art. 17: delete the user and, through ON DELETE CASCADE, everything they own. */
  @Delete('me')
  @UseGuards(UserGuard)
  @HttpCode(204)
  async remove(@CurrentUser() user: User) {
    await this.users.delete({ id: user.id });
  }
}
