import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

describe('AuthController', () => {
  let authController: AuthController;
  let authService: {
    register: jest.Mock;
    login: jest.Mock;
    refresh: jest.Mock;
    logout: jest.Mock;
    getAccount: jest.Mock;
  };

  beforeEach(async () => {
    authService = {
      register: jest.fn(),
      login: jest.fn(),
      refresh: jest.fn(),
      logout: jest.fn(),
      getAccount: jest.fn(),
    };
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        {
          provide: AuthService,
          useValue: authService,
        },
      ],
    }).compile();

    authController = app.get<AuthController>(AuthController);
  });

  it('delegates public registration', async () => {
    const tokens = {
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
    };
    authService.register.mockResolvedValue(tokens);

    await expect(
      authController.register({
        email: 'person@example.com',
        password: 'a-secure-password',
      }),
    ).resolves.toEqual(tokens);
  });

  it('delegates public login', async () => {
    const tokens = {
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
    };
    authService.login.mockResolvedValue(tokens);

    await expect(
      authController.login({
        email: 'person@example.com',
        password: 'a-secure-password',
      }),
    ).resolves.toEqual(tokens);
  });

  it('delegates public refresh', async () => {
    const tokens = {
      accessToken: 'access-token',
      refreshToken: 'new-refresh-token',
    };
    authService.refresh.mockResolvedValue(tokens);

    await expect(
      authController.refresh({ refreshToken: 'refresh-token' }),
    ).resolves.toEqual(tokens);
  });

  it('delegates protected logout', async () => {
    authService.logout.mockResolvedValue({ loggedOut: true });

    await expect(
      authController.logout({ refreshToken: 'refresh-token' }),
    ).resolves.toEqual({ loggedOut: true });
  });

  it('returns the authenticated account', async () => {
    authService.getAccount.mockResolvedValue({
      id: 'user-123',
      email: 'person@example.com',
    });

    await expect(
      authController.getAccount({
        user: {
          sub: 'user-123',
          email: 'person@example.com',
        },
      }),
    ).resolves.toEqual({
      id: 'user-123',
      email: 'person@example.com',
    });
  });
});
