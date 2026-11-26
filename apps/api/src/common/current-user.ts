import {
  CanActivate,
  createParamDecorator,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../entities/index.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Demo-grade identification: the app creates a pseudonymous user once and sends
 * its id in the `X-User-Id` header. Replace with real authentication (e.g. BankID
 * via an identity provider) before any real health data is stored.
 */
@Injectable()
export class UserGuard implements CanActivate {
  constructor(@InjectRepository(User) private readonly users: Repository<User>) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest();
    const id = req.headers['x-user-id'];
    if (typeof id !== 'string' || !UUID.test(id)) throw new UnauthorizedException('Missing X-User-Id');
    const user = await this.users.findOneBy({ id });
    if (!user) throw new UnauthorizedException('Unknown user');
    req.user = user;
    return true;
  }
}

export const CurrentUser = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): User => ctx.switchToHttp().getRequest().user,
);
