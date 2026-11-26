import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { IsDateString, IsInt, IsOptional, IsString, Length, Max, Min } from 'class-validator';
import { CurrentUser, UserGuard } from '../common/current-user.js';
import { User } from '../entities/index.js';
import { ProfileService } from './profile.service.js';

class MedicationDto {
  @IsString() @Length(1, 120) name: string;
  @IsOptional() @IsString() @Length(1, 60) dose?: string;
  @IsOptional() @IsString() @Length(1, 120) schedule?: string;
}

class SymptomDto {
  @IsString() @Length(1, 160) description: string;
  @IsOptional() @IsInt() @Min(1) @Max(5) severity?: number;
  @IsOptional() @IsDateString() notedOn?: string;
}

class AppointmentDto {
  @IsString() @Length(1, 120) title: string;
  @IsOptional() @IsString() @Length(1, 120) clinic?: string;
  @IsDateString() startsAt: string;
}

/** "What Carelog knows about me": visible and editable by the user at any time (N-03). */
@Controller('profile')
@UseGuards(UserGuard)
export class ProfileController {
  constructor(private readonly profile: ProfileService) {}

  @Get()
  get(@CurrentUser() user: User) {
    return this.profile.snapshot(user.id);
  }

  @Post('medications')
  addMedication(@CurrentUser() user: User, @Body() dto: MedicationDto) {
    return this.profile.addMedication(user.id, dto, 'manual');
  }

  @Post('symptoms')
  addSymptom(@CurrentUser() user: User, @Body() dto: SymptomDto) {
    return this.profile.addSymptom(user.id, dto, 'manual');
  }

  @Post('appointments')
  addAppointment(@CurrentUser() user: User, @Body() dto: AppointmentDto) {
    return this.profile.addAppointment(user.id, dto, 'manual');
  }

  @Delete('medications/:id')
  @HttpCode(204)
  removeMedication(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.profile.remove(user.id, 'medications', id);
  }

  @Delete('symptoms/:id')
  @HttpCode(204)
  removeSymptom(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.profile.remove(user.id, 'symptoms', id);
  }

  @Delete('appointments/:id')
  @HttpCode(204)
  removeAppointment(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.profile.remove(user.id, 'appointments', id);
  }
}
