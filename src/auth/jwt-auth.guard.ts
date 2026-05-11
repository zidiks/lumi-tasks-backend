import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import {
  AuthenticatedRequest,
  AuthenticatedUser,
} from '../common/current-user.decorator';

interface AccessTokenPayload {
  sub: string;
  email: string;
  sessionId: string;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = this.extractBearerToken(request);
    if (!token) {
      throw new UnauthorizedException('Missing bearer token');
    }

    try {
      const payload = await this.jwt.verifyAsync<AccessTokenPayload>(token, {
        secret: this.requiredSecret('JWT_ACCESS_SECRET'),
      });
      request.user = {
        userId: payload.sub,
        email: payload.email,
        sessionId: payload.sessionId,
      } satisfies AuthenticatedUser;
      return true;
    } catch {
      throw new UnauthorizedException('Invalid bearer token');
    }
  }

  private extractBearerToken(request: Request): string | null {
    const header = request.headers.authorization;
    if (!header) {
      return null;
    }
    const [type, token] = header.split(' ');
    return type === 'Bearer' && token ? token : null;
  }

  private requiredSecret(name: string): string {
    const value = this.config.get<string>(name);
    if (value) {
      return value;
    }
    if (this.config.get<string>('NODE_ENV') === 'production') {
      throw new Error(`${name} is required in production`);
    }
    return 'dev-only-change-me';
  }
}
