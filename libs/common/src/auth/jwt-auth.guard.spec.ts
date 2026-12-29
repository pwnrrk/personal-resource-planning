import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Reflector } from '@nestjs/core';
import { JwtAuthGuard } from './jwt-auth.guard';
import { Public } from './public.decorator';

describe('JwtAuthGuard', () => {
  const createContext = (
    authorization?: string,
  ): ExecutionContext => {
    const request = {
      headers: authorization ? { authorization } : {},
      user: undefined,
    };
    return {
      getHandler: () => () => undefined,
      getClass: () => class TestController {},
      switchToHttp: () => ({
        getRequest: () => request,
      }),
    } as ExecutionContext;
  };

  it('allows public routes without verifying a token', () => {
    const reflector = new Reflector();
    const jwt = { verifyAsync: jest.fn() } as unknown as JwtService;
    const guard = new JwtAuthGuard(reflector, jwt);
    const context = createContext();

    reflector.getAllAndOverride = jest
      .fn()
      .mockReturnValue(true);

    expect(guard.canActivate(context)).toBe(true);
    expect(jwt.verifyAsync).not.toHaveBeenCalled();
  });

  it('rejects a protected route without a bearer token', () => {
    const reflector = new Reflector();
    const jwt = { verifyAsync: jest.fn() } as unknown as JwtService;
    const guard = new JwtAuthGuard(reflector, jwt);

    reflector.getAllAndOverride = jest
      .fn()
      .mockReturnValue(false);

    expect(() => guard.canActivate(createContext())).toThrow(
      UnauthorizedException,
    );
  });

  it('sets the authenticated user from a valid access token', async () => {
    const reflector = new Reflector();
    const jwt = {
      verifyAsync: jest.fn().mockResolvedValue({
        sub: 'user-123',
        email: 'person@example.com',
      }),
    } as unknown as JwtService;
    const guard = new JwtAuthGuard(reflector, jwt);
    const context = createContext('Bearer valid-token');

    reflector.getAllAndOverride = jest
      .fn()
      .mockReturnValue(false);

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(context.switchToHttp().getRequest().user).toEqual({
      sub: 'user-123',
      email: 'person@example.com',
    });
  });

  it('rejects an invalid access token', async () => {
    const reflector = new Reflector();
    const jwt = {
      verifyAsync: jest.fn().mockRejectedValue(new Error('invalid token')),
    } as unknown as JwtService;
    const guard = new JwtAuthGuard(reflector, jwt);
    const context = createContext('Bearer invalid-token');

    reflector.getAllAndOverride = jest
      .fn()
      .mockReturnValue(false);

    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('exports a public route decorator', () => {
    const handler = () => undefined;
    Public()(handler);
    expect(Reflect.getMetadata('public', handler)).toBe(true);
  });
});
