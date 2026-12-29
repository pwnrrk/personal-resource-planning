import {
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { PUBLIC_KEY } from './public.decorator';

export interface AuthenticatedUser {
  sub: string;
  email: string;
}

@Injectable()
export class JwtAuthGuard {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwtService: JwtService,
  ) {}

  canActivate(
    context: ExecutionContext,
  ): boolean | Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(
      PUBLIC_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<{
      headers: Record<string, string | undefined>;
      user?: AuthenticatedUser;
    }>();
    const authorization = request.headers.authorization;
    const match = /^Bearer ([^\s]+)$/.exec(authorization ?? '');
    if (!match) {
      throw new UnauthorizedException();
    }

    return this.jwtService
      .verifyAsync<AuthenticatedUser>(match[1], {
        secret: process.env.JWT_ACCESS_SECRET,
      })
      .then((payload) => {
        if (
          typeof payload.sub !== 'string' ||
          typeof payload.email !== 'string'
        ) {
          throw new UnauthorizedException();
        }
        request.user = payload;
        return true;
      })
      .catch(() => {
        throw new UnauthorizedException();
      });
  }
}
