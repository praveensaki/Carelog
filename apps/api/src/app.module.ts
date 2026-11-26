import { Controller, Get, Inject, Logger, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DemoResponder, MastraResponder, RESPONDER, Responder } from './agent/responder.js';
import { ChatController } from './chat/chat.controller.js';
import { ChatService } from './chat/chat.service.js';
import { UserGuard } from './common/current-user.js';
import { ENTITIES } from './entities/index.js';
import { ProfileController } from './profile/profile.controller.js';
import { ProfileService } from './profile/profile.service.js';
import { UsersController } from './users/users.controller.js';
import { VisitsController } from './visits/visits.js';

@Controller('health')
class HealthController {
  constructor(@Inject(RESPONDER) private readonly responder: Responder) {}
  @Get()
  get() {
    return { ok: true, mode: this.responder.mode };
  }
}

/** Picks the LLM responder when a model key is configured, otherwise offline demo mode. */
function responderFactory(profile: ProfileService): Responder {
  const model = process.env.CARELOG_MODEL ?? 'openai/gpt-4o-mini';
  const provider = model.split('/')[0].toUpperCase().replace(/-/g, '_');
  const hasKey = Boolean(process.env[`${provider}_API_KEY`]);
  const log = new Logger('Responder');
  if (process.env.CARELOG_DEMO === '1' || !hasKey) {
    log.warn(`No ${provider}_API_KEY set: running in demo mode.`);
    return new DemoResponder(profile);
  }
  log.log(`Using model ${model}`);
  return new MastraResponder(profile, model);
}

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      url: process.env.DATABASE_URL ?? 'postgres://carelog:carelog@localhost:5432/carelog',
      entities: ENTITIES,
      // Fine for a prototype. Switch to migrations before real users.
      synchronize: process.env.DB_SYNC !== '0',
    }),
    TypeOrmModule.forFeature(ENTITIES),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 120 }]),
  ],
  controllers: [HealthController, UsersController, ProfileController, ChatController, VisitsController],
  providers: [
    ProfileService,
    ChatService,
    UserGuard,
    { provide: RESPONDER, useFactory: responderFactory, inject: [ProfileService] },
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
export class AppModule {}
