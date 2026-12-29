import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

describe('AuthController', () => {
  let authController: AuthController;
  let authService: {
    register: jest.Mock;
    login: jest.Mock;
  };

  beforeEach(async () => {
    authService = {
      register: jest.fn(),
      login: jest.fn(),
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
});
