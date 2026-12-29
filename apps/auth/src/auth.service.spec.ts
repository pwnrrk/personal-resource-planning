import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { AuthService, AuthTokens } from './auth.service';
import { RefreshSession } from './refresh-session.entity';
import { User } from './user.entity';

describe('AuthService', () => {
  let userRepository: jest.Mocked<Repository<User>>;
  let refreshRepository: jest.Mocked<Repository<RefreshSession>>;
  let jwtService: jest.Mocked<JwtService>;

  beforeEach(() => {
    userRepository = {
      create: jest.fn(),
      findOne: jest.fn(),
      save: jest.fn(),
    } as unknown as jest.Mocked<Repository<User>>;
    refreshRepository = {
      create: jest.fn(),
      findOne: jest.fn(),
      update: jest.fn(),
      save: jest.fn(),
    } as unknown as jest.Mocked<Repository<RefreshSession>>;
    jwtService = {
      signAsync: jest.fn().mockResolvedValue('access-token'),
    } as unknown as jest.Mocked<JwtService>;
    userRepository.create.mockImplementation(
      (user) => user as User,
    );
    refreshRepository.create.mockImplementation(
      (session) => session as RefreshSession,
    );
  });

  const createService = () =>
    new AuthService(
      userRepository,
      refreshRepository,
      jwtService,
    );

  it('registers a normalized user with a bcrypt password hash', async () => {
    userRepository.findOne.mockResolvedValue(null);
    userRepository.save.mockImplementation(async (user) => ({
      ...user,
      id: 'user-123',
      createdAt: new Date(),
      updatedAt: new Date(),
    }));
    refreshRepository.save.mockImplementation(async (session) => session);

    const result: AuthTokens = await createService().register({
      email: '  Person@Example.COM ',
      password: 'a-secure-password',
    });

    expect(result.accessToken).toBe('access-token');
    expect(result.refreshToken).toMatch(/^[a-f0-9]{64}$/);
    expect(userRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'person@example.com',
        passwordHash: expect.any(String),
      }),
    );
    const savedUser = userRepository.save.mock.calls[0][0] as User;
    expect(await bcrypt.compare('a-secure-password', savedUser.passwordHash)).toBe(
      true,
    );
  });

  it('rejects duplicate registration', async () => {
    userRepository.findOne.mockResolvedValue({
      id: 'existing-user',
      email: 'person@example.com',
    } as User);

    await expect(
      createService().register({
        email: 'Person@Example.com',
        password: 'a-secure-password',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('logs in a valid user', async () => {
    const passwordHash = await bcrypt.hash('a-secure-password', 12);
    userRepository.findOne.mockResolvedValue({
      id: 'user-123',
      email: 'person@example.com',
      passwordHash,
    } as User);
    refreshRepository.save.mockImplementation(async (session) => session);

    const result = await createService().login({
      email: 'person@example.com',
      password: 'a-secure-password',
    });

    expect(result.accessToken).toBe('access-token');
    expect(result.refreshToken).toMatch(/^[a-f0-9]{64}$/);
  });

  it('uses the configured access-token TTL', async () => {
    process.env.JWT_ACCESS_TTL = '30m';
    const passwordHash = await bcrypt.hash('a-secure-password', 12);
    userRepository.findOne.mockResolvedValue({
      id: 'user-123',
      email: 'person@example.com',
      passwordHash,
    } as User);
    refreshRepository.save.mockImplementation(async (session) => session);

    await createService().login({
      email: 'person@example.com',
      password: 'a-secure-password',
    });

    expect(jwtService.signAsync).toHaveBeenCalledWith(
      { sub: 'user-123', email: 'person@example.com' },
      expect.objectContaining({ expiresIn: 1800 }),
    );
    delete process.env.JWT_ACCESS_TTL;
  });

  it('uses the same unauthorized error for unknown users and wrong passwords', async () => {
    userRepository.findOne.mockResolvedValue(null);

    await expect(
      createService().login({
        email: 'unknown@example.com',
        password: 'a-secure-password',
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);

    const passwordHash = await bcrypt.hash('different-password', 12);
    userRepository.findOne.mockResolvedValue({
      id: 'user-123',
      email: 'person@example.com',
      passwordHash,
    } as User);

    await expect(
      createService().login({
        email: 'person@example.com',
        password: 'a-secure-password',
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rotates an active refresh session', async () => {
    refreshRepository.findOne.mockResolvedValue({
      id: 'session-1',
      userId: 'user-123',
      tokenHash: 'hash',
      expiresAt: new Date(Date.now() + 60_000),
      revokedAt: null,
    } as RefreshSession);
    refreshRepository.update.mockResolvedValue({
      affected: 1,
    } as never);
    refreshRepository.save.mockImplementation(async (session) => session);
    userRepository.findOne.mockResolvedValue({
      id: 'user-123',
      email: 'person@example.com',
    } as User);

    const result = await createService().refresh('a-refresh-token');

    expect(result.accessToken).toBe('access-token');
    expect(result.refreshToken).toMatch(/^[a-f0-9]{64}$/);
    expect(refreshRepository.update).toHaveBeenCalled();
  });

  it('rejects an unknown refresh session', async () => {
    refreshRepository.findOne.mockResolvedValue(null);

    await expect(
      createService().refresh('unknown-refresh-token'),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('revokes the session family when concurrent rotation loses a race', async () => {
    refreshRepository.findOne.mockResolvedValue({
      id: 'session-1',
      userId: 'user-123',
      tokenHash: 'hash',
      expiresAt: new Date(Date.now() + 60_000),
      revokedAt: null,
    } as RefreshSession);
    refreshRepository.update
      .mockResolvedValueOnce({ affected: 0 } as never)
      .mockResolvedValueOnce({ affected: 1 } as never);

    await expect(
      createService().refresh('racing-refresh-token'),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(refreshRepository.update).toHaveBeenCalledWith(
      { userId: 'user-123' },
      { revokedAt: expect.any(Date) },
    );
  });

  it('revokes all sessions when a revoked session is reused', async () => {
    refreshRepository.findOne.mockResolvedValue({
      id: 'session-1',
      userId: 'user-123',
      tokenHash: 'hash',
      expiresAt: new Date(Date.now() + 60_000),
      revokedAt: new Date(),
    } as RefreshSession);
    refreshRepository.update.mockResolvedValue({
      affected: 1,
    } as never);

    await expect(
      createService().refresh('reused-refresh-token'),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(refreshRepository.update).toHaveBeenCalledWith(
      { userId: 'user-123' },
      { revokedAt: expect.any(Date) },
    );
  });

  it('logs out an active session and is idempotent', async () => {
    refreshRepository.findOne
      .mockResolvedValueOnce({
        id: 'session-1',
        userId: 'user-123',
        tokenHash: 'hash',
        expiresAt: new Date(Date.now() + 60_000),
        revokedAt: null,
      } as RefreshSession)
      .mockResolvedValueOnce(null);
    refreshRepository.update.mockResolvedValue({
      affected: 1,
    } as never);

    await expect(createService().logout('refresh-token')).resolves.toEqual({
      loggedOut: true,
    });
    await expect(createService().logout('unknown-refresh-token')).resolves.toEqual({
      loggedOut: true,
    });
  });

  it('returns account data from the authenticated user', async () => {
    userRepository.findOne.mockResolvedValue({
      id: 'user-123',
      email: 'person@example.com',
    } as User);

    await expect(
      createService().getAccount({
        sub: 'user-123',
        email: 'person@example.com',
      }),
    ).resolves.toEqual({
      id: 'user-123',
      email: 'person@example.com',
    });
  });
});
