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
});
