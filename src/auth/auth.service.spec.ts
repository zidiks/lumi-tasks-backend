/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access */
import { UnauthorizedException } from '@nestjs/common';
import { AuthProvider } from '@prisma/client';

jest.mock('jose', () => ({
  createRemoteJWKSet: jest.fn(() => jest.fn()),
  jwtVerify: jest.fn(),
}));

import { AuthService } from './auth.service';

describe('AuthService', () => {
  const user = {
    id: 'user-id',
    email: 'max@lumi.app',
    name: 'Max',
    avatarUrl: null,
    localeCode: 'en',
    notificationEnabled: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  function createService() {
    const prisma = {
      authCode: {
        create: jest.fn(),
        findFirst: jest.fn(),
        update: jest.fn(),
      },
      user: {
        upsert: jest.fn().mockResolvedValue(user),
      },
      authIdentity: {
        upsert: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
      },
      session: {
        create: jest.fn().mockResolvedValue({ id: 'session-id' }),
        findUnique: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn(),
      },
    };
    const jwt = {
      signAsync: jest.fn().mockResolvedValue('access-token'),
    };
    const config = {
      get: jest.fn((key: string) => {
        return {
          JWT_ACCESS_SECRET: 'test-access',
          TOKEN_HASH_SECRET: 'test-hash',
          ACCESS_TOKEN_TTL_SECONDS: '900',
          REFRESH_TOKEN_TTL_DAYS: '30',
          EMAIL_CODE_MAX_ATTEMPTS: '5',
        }[key];
      }),
    };
    const users = {
      toResponse: jest.fn((value) => ({
        id: value.id,
        name: value.name,
        email: value.email,
        avatarUrl: value.avatarUrl,
        localeCode: value.localeCode,
        notificationEnabled: value.notificationEnabled,
      })),
      findById: jest.fn(),
    };
    const mail = { sendEmailCode: jest.fn() };
    const service = new AuthService(
      prisma as never,
      jwt as never,
      config as never,
      mail as never,
      users as never,
    );
    return { service, prisma, jwt, users };
  }

  function hash(service: AuthService, code: string): string {
    return (
      service as unknown as { hashSecret(value: string): string }
    ).hashSecret(code);
  }

  it('rejects expired email codes', async () => {
    const { service, prisma } = createService();
    prisma.authCode.findFirst.mockResolvedValue({
      id: 'code-id',
      email: 'max@lumi.app',
      codeHash: hash(service, '123456'),
      attempts: 0,
      expiresAt: new Date(Date.now() - 1_000),
      consumedAt: null,
      createdAt: new Date(),
    });

    await expect(
      service.verifyEmailCode('max@lumi.app', '123456'),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(prisma.authCode.update).not.toHaveBeenCalled();
  });

  it('increments attempts for a wrong email code', async () => {
    const { service, prisma } = createService();
    prisma.authCode.findFirst.mockResolvedValue({
      id: 'code-id',
      email: 'max@lumi.app',
      codeHash: hash(service, '111111'),
      attempts: 0,
      expiresAt: new Date(Date.now() + 60_000),
      consumedAt: null,
      createdAt: new Date(),
    });

    await expect(
      service.verifyEmailCode('max@lumi.app', '222222'),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(prisma.authCode.update).toHaveBeenCalledWith({
      where: { id: 'code-id' },
      data: { attempts: { increment: 1 } },
    });
  });

  it('rotates refresh tokens', async () => {
    const { service, prisma, jwt, users } = createService();
    const refreshToken = 'refresh-token';
    prisma.session.findUnique.mockResolvedValue({
      id: 'session-id',
      refreshTokenHash: hash(service, refreshToken),
      expiresAt: new Date(Date.now() + 60_000),
      revokedAt: null,
      user,
    });

    const result = await service.refresh(refreshToken);

    expect(result.accessToken).toBe('access-token');
    expect(result.refreshToken).not.toBe(refreshToken);
    expect(prisma.session.update).toHaveBeenCalledWith({
      where: { id: 'session-id' },
      data: {
        refreshTokenHash: expect.any(String),
        expiresAt: expect.any(Date),
      },
    });
    expect(jwt.signAsync).toHaveBeenCalled();
    expect(users.toResponse).toHaveBeenCalledWith(user);
  });

  it('creates email identity after code verification', async () => {
    const { service, prisma } = createService();
    prisma.authCode.findFirst.mockResolvedValue({
      id: 'code-id',
      email: 'max@lumi.app',
      codeHash: hash(service, '123456'),
      attempts: 0,
      expiresAt: new Date(Date.now() + 60_000),
      consumedAt: null,
      createdAt: new Date(),
    });

    await service.verifyEmailCode('MAX@LUMI.APP', '123456');

    expect(prisma.authIdentity.upsert).toHaveBeenCalledWith({
      where: {
        provider_providerUserId: {
          provider: AuthProvider.email,
          providerUserId: 'max@lumi.app',
        },
      },
      update: { userId: user.id, email: 'max@lumi.app' },
      create: {
        userId: user.id,
        provider: AuthProvider.email,
        providerUserId: 'max@lumi.app',
        email: 'max@lumi.app',
      },
    });
  });
});
