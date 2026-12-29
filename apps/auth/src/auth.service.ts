import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { createHash, randomBytes } from 'crypto';
import { IsNull, MoreThan, Repository } from 'typeorm';
import { AuthenticatedUser } from '@app/common';
import { RefreshSession } from './refresh-session.entity';
import { User } from './user.entity';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(RefreshSession)
    private readonly refreshRepository: Repository<RefreshSession>,
    private readonly jwtService: JwtService,
  ) {}

  async register(input: RegisterDto): Promise<AuthTokens> {
    const email = input.email.trim().toLowerCase();
    const existing = await this.userRepository.findOne({
      where: { email },
    });
    if (existing) {
      throw new ConflictException('Email is already registered');
    }

    const user = this.userRepository.create({
      email,
      passwordHash: await bcrypt.hash(input.password, 12),
    });

    let savedUser: User;
    try {
      savedUser = await this.userRepository.save(user);
    } catch (error) {
      const pgError = error as { code?: string };
      if (pgError.code === '23505') {
        throw new ConflictException('Email is already registered');
      }
      throw error;
    }

    return this.issueTokens(savedUser);
  }

  async login(input: LoginDto): Promise<AuthTokens> {
    const email = input.email.trim().toLowerCase();
    const user = await this.userRepository.findOne({
      where: { email },
    });
    if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) {
      throw new UnauthorizedException('Invalid credentials');
    }

    return this.issueTokens(user);
  }

  async refresh(refreshToken: string): Promise<AuthTokens> {
    const tokenHash = createHash('sha256')
      .update(refreshToken)
      .digest('hex');
    const session = await this.refreshRepository.findOne({
      where: { tokenHash },
    });
    if (!session) {
      throw new UnauthorizedException('Invalid refresh token');
    }
    if (session.revokedAt) {
      await this.refreshRepository.update(
        { userId: session.userId },
        { revokedAt: new Date() },
      );
      throw new UnauthorizedException('Refresh token reuse detected');
    }
    if (session.expiresAt <= new Date()) {
      await this.refreshRepository.update(
        { id: session.id },
        { revokedAt: new Date() },
      );
      throw new UnauthorizedException('Invalid refresh token');
    }

    const revoked = await this.refreshRepository.update(
      {
        id: session.id,
        revokedAt: IsNull(),
        expiresAt: MoreThan(new Date()),
      },
      { revokedAt: new Date() },
    );
    if (!revoked.affected) {
      await this.refreshRepository.update(
        { userId: session.userId },
        { revokedAt: new Date() },
      );
      throw new UnauthorizedException('Invalid refresh token');
    }

    const user = await this.userRepository.findOne({
      where: { id: session.userId },
    });
    if (!user) {
      throw new UnauthorizedException('Invalid refresh token');
    }
    return this.issueTokens(user);
  }

  async logout(refreshToken: string): Promise<{ loggedOut: true }> {
    const tokenHash = createHash('sha256')
      .update(refreshToken)
      .digest('hex');
    await this.refreshRepository.update(
      { tokenHash, revokedAt: IsNull() },
      { revokedAt: new Date() },
    );
    return { loggedOut: true };
  }

  async getAccount(
    user: AuthenticatedUser,
  ): Promise<{ id: string; email: string }> {
    const account = await this.userRepository.findOne({
      where: { id: user.sub },
    });
    if (!account) {
      throw new UnauthorizedException();
    }
    return { id: account.id, email: account.email };
  }

  private async issueTokens(user: User): Promise<AuthTokens> {
    const refreshToken = randomBytes(32).toString('hex');
    const expiresAt = new Date(
      Date.now() +
        (Number(process.env.JWT_REFRESH_TTL_SECONDS) || 7 * 24 * 60 * 60) *
          1000,
    );

    await this.refreshRepository.save(
      this.refreshRepository.create({
        userId: user.id,
        tokenHash: createHash('sha256').update(refreshToken).digest('hex'),
        expiresAt,
        revokedAt: null,
      }),
    );

    const accessToken = await this.jwtService.signAsync(
      { sub: user.id, email: user.email },
      {
        secret: process.env.JWT_ACCESS_SECRET,
        expiresIn: this.getAccessTokenTtlSeconds(),
      },
    );

    return { accessToken, refreshToken };
  }

  private getAccessTokenTtlSeconds(): number {
    const match = /^(\d+)([smhd])$/.exec(
      process.env.JWT_ACCESS_TTL ?? '15m',
    );
    if (!match) {
      return 900;
    }
    const value = Number(match[1]);
    const units: Record<string, number> = {
      s: 1,
      m: 60,
      h: 60 * 60,
      d: 24 * 60 * 60,
    };
    return value * units[match[2]];
  }
}
