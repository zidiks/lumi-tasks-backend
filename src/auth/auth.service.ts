import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { createHash, randomBytes, randomInt, timingSafeEqual } from 'crypto';
import type { JWTPayload, JWTVerifyGetKey } from 'jose';
import { AuthProvider, User } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { UsersService } from '../users/users.service';
import { AuthResponseDto } from './dto/auth-response.dto';
import { DevMailService } from './dev-mail.service';

interface SocialIdentity {
  provider: AuthProvider;
  providerUserId: string;
  email: string;
  name?: string;
  avatarUrl?: string;
}

@Injectable()
export class AuthService {
  private googleJwks?: JWTVerifyGetKey;
  private appleJwks?: JWTVerifyGetKey;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly mail: DevMailService,
    private readonly users: UsersService,
  ) {}

  async requestEmailCode(emailInput: string): Promise<{ ok: true }> {
    const email = this.normalizeEmail(emailInput);
    const code = randomInt(0, 1_000_000).toString().padStart(6, '0');
    const ttlMinutes = this.readNumber('EMAIL_CODE_TTL_MINUTES', 10);
    const expiresAt = new Date(Date.now() + ttlMinutes * 60_000);

    await this.prisma.authCode.create({
      data: {
        email,
        codeHash: this.hashSecret(code),
        expiresAt,
      },
    });
    this.mail.sendEmailCode(email, code);
    return { ok: true };
  }

  async verifyEmailCode(
    emailInput: string,
    code: string,
  ): Promise<AuthResponseDto> {
    const email = this.normalizeEmail(emailInput);
    const authCode = await this.prisma.authCode.findFirst({
      where: {
        email,
        consumedAt: null,
      },
      orderBy: { createdAt: 'desc' },
    });

    const maxAttempts = this.readNumber('EMAIL_CODE_MAX_ATTEMPTS', 5);
    if (
      !authCode ||
      authCode.expiresAt.getTime() < Date.now() ||
      authCode.attempts >= maxAttempts
    ) {
      throw new UnauthorizedException('Invalid or expired email code');
    }

    const isValid = this.safeEqual(authCode.codeHash, this.hashSecret(code));
    if (!isValid) {
      await this.prisma.authCode.update({
        where: { id: authCode.id },
        data: { attempts: { increment: 1 } },
      });
      throw new UnauthorizedException('Invalid or expired email code');
    }

    await this.prisma.authCode.update({
      where: { id: authCode.id },
      data: { consumedAt: new Date() },
    });

    const user = await this.prisma.user.upsert({
      where: { email },
      update: {},
      create: {
        email,
        name: this.defaultName(email),
        identities: {
          create: {
            provider: AuthProvider.email,
            providerUserId: email,
            email,
          },
        },
      },
    });

    await this.ensureEmailIdentity(user.id, email);
    return this.issueAuthResponse(user);
  }

  async loginWithGoogle(idToken: string): Promise<AuthResponseDto> {
    const audience = this.requiredProviderClientId('GOOGLE_CLIENT_ID');
    const { jwtVerify } = await import('jose');
    const { payload } = await jwtVerify(idToken, await this.getGoogleJwks(), {
      issuer: ['accounts.google.com', 'https://accounts.google.com'],
      audience,
    });
    return this.loginWithSocialIdentity(
      this.payloadToIdentity(payload, AuthProvider.google),
    );
  }

  async loginWithApple(idToken: string): Promise<AuthResponseDto> {
    const audience = this.requiredProviderClientId('APPLE_CLIENT_ID');
    const { jwtVerify } = await import('jose');
    const { payload } = await jwtVerify(idToken, await this.getAppleJwks(), {
      issuer: 'https://appleid.apple.com',
      audience,
    });
    return this.loginWithSocialIdentity(
      this.payloadToIdentity(payload, AuthProvider.apple),
    );
  }

  async refresh(refreshToken: string): Promise<AuthResponseDto> {
    const refreshTokenHash = this.hashSecret(refreshToken);
    const session = await this.prisma.session.findUnique({
      where: { refreshTokenHash },
      include: { user: true },
    });

    if (
      !session ||
      session.revokedAt ||
      session.expiresAt.getTime() < Date.now()
    ) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const nextRefreshToken = this.randomToken();
    const nextRefreshTokenHash = this.hashSecret(nextRefreshToken);
    const expiresAt = this.refreshExpiresAt();
    await this.prisma.session.update({
      where: { id: session.id },
      data: {
        refreshTokenHash: nextRefreshTokenHash,
        expiresAt,
      },
    });

    return {
      accessToken: await this.signAccessToken(session.user, session.id),
      refreshToken: nextRefreshToken,
      user: this.users.toResponse(session.user),
    };
  }

  async logout(
    userId: string,
    sessionId: string,
    refreshToken?: string,
  ): Promise<{ ok: true }> {
    if (refreshToken) {
      await this.prisma.session.updateMany({
        where: {
          userId,
          refreshTokenHash: this.hashSecret(refreshToken),
          revokedAt: null,
        },
        data: { revokedAt: new Date() },
      });
      return { ok: true };
    }

    await this.prisma.session.updateMany({
      where: { id: sessionId, userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return { ok: true };
  }

  me(userId: string) {
    return this.users.findById(userId);
  }

  private async loginWithSocialIdentity(
    identity: SocialIdentity,
  ): Promise<AuthResponseDto> {
    const existingIdentity = await this.prisma.authIdentity.findUnique({
      where: {
        provider_providerUserId: {
          provider: identity.provider,
          providerUserId: identity.providerUserId,
        },
      },
      include: { user: true },
    });
    if (existingIdentity) {
      return this.issueAuthResponse(existingIdentity.user);
    }

    const user = await this.prisma.user.upsert({
      where: { email: identity.email },
      update: {
        name: identity.name,
        avatarUrl: identity.avatarUrl,
      },
      create: {
        email: identity.email,
        name: identity.name ?? this.defaultName(identity.email),
        avatarUrl: identity.avatarUrl,
      },
    });

    await this.prisma.authIdentity.create({
      data: {
        userId: user.id,
        provider: identity.provider,
        providerUserId: identity.providerUserId,
        email: identity.email,
      },
    });

    return this.issueAuthResponse(user);
  }

  private async issueAuthResponse(user: User): Promise<AuthResponseDto> {
    const refreshToken = this.randomToken();
    const session = await this.prisma.session.create({
      data: {
        userId: user.id,
        refreshTokenHash: this.hashSecret(refreshToken),
        expiresAt: this.refreshExpiresAt(),
      },
    });

    return {
      accessToken: await this.signAccessToken(user, session.id),
      refreshToken,
      user: this.users.toResponse(user),
    };
  }

  private async signAccessToken(
    user: User,
    sessionId: string,
  ): Promise<string> {
    return this.jwt.signAsync(
      {
        sub: user.id,
        email: user.email,
        sessionId,
      },
      {
        secret: this.requiredSecret('JWT_ACCESS_SECRET'),
        expiresIn: this.readNumber('ACCESS_TOKEN_TTL_SECONDS', 900),
      },
    );
  }

  private payloadToIdentity(
    payload: JWTPayload,
    provider: AuthProvider,
  ): SocialIdentity {
    if (!payload.sub || typeof payload.email !== 'string') {
      throw new BadRequestException('Provider token does not contain identity');
    }
    return {
      provider,
      providerUserId: payload.sub,
      email: this.normalizeEmail(payload.email),
      name: typeof payload.name === 'string' ? payload.name : undefined,
      avatarUrl:
        typeof payload.picture === 'string' ? payload.picture : undefined,
    };
  }

  private async getGoogleJwks(): Promise<JWTVerifyGetKey> {
    if (!this.googleJwks) {
      const { createRemoteJWKSet } = await import('jose');
      this.googleJwks = createRemoteJWKSet(
        new URL('https://www.googleapis.com/oauth2/v3/certs'),
      );
    }
    return this.googleJwks;
  }

  private async getAppleJwks(): Promise<JWTVerifyGetKey> {
    if (!this.appleJwks) {
      const { createRemoteJWKSet } = await import('jose');
      this.appleJwks = createRemoteJWKSet(
        new URL('https://appleid.apple.com/auth/keys'),
      );
    }
    return this.appleJwks;
  }

  private async ensureEmailIdentity(userId: string, email: string) {
    await this.prisma.authIdentity.upsert({
      where: {
        provider_providerUserId: {
          provider: AuthProvider.email,
          providerUserId: email,
        },
      },
      update: { userId, email },
      create: {
        userId,
        provider: AuthProvider.email,
        providerUserId: email,
        email,
      },
    });
  }

  private normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }

  private defaultName(email: string): string {
    const localPart = email.split('@')[0] ?? 'User';
    return localPart
      .split(/[._-]/)
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');
  }

  private randomToken(): string {
    return randomBytes(32).toString('base64url');
  }

  private refreshExpiresAt(): Date {
    const ttlDays = this.readNumber('REFRESH_TOKEN_TTL_DAYS', 30);
    return new Date(Date.now() + ttlDays * 24 * 60 * 60_000);
  }

  private hashSecret(value: string): string {
    return createHash('sha256')
      .update(`${this.requiredSecret('TOKEN_HASH_SECRET')}:${value}`)
      .digest('hex');
  }

  private safeEqual(left: string, right: string): boolean {
    const leftBuffer = Buffer.from(left);
    const rightBuffer = Buffer.from(right);
    return (
      leftBuffer.length === rightBuffer.length &&
      timingSafeEqual(leftBuffer, rightBuffer)
    );
  }

  private readNumber(name: string, fallback: number): number {
    const value = this.config.get<string>(name);
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
  }

  private requiredProviderClientId(name: string): string {
    const value = this.config.get<string>(name);
    if (!value) {
      throw new BadRequestException(`${name} is not configured`);
    }
    return value;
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
