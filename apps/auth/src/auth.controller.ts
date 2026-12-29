import { Body, Controller, Get, Post, Req } from '@nestjs/common';
import { AuthenticatedUser, Public } from '@app/common';
import { AuthService } from './auth.service';
import { AuthTokens } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { RefreshDto } from './dto/refresh.dto';

@Controller()
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('register')
  register(@Body() input: RegisterDto): Promise<AuthTokens> {
    return this.authService.register(input);
  }

  @Public()
  @Post('login')
  login(@Body() input: LoginDto): Promise<AuthTokens> {
    return this.authService.login(input);
  }

  @Public()
  @Post('refresh')
  refresh(@Body() input: RefreshDto): Promise<AuthTokens> {
    return this.authService.refresh(input.refreshToken);
  }

  @Post('logout')
  logout(
    @Body() input: RefreshDto,
  ): Promise<{ loggedOut: true }> {
    return this.authService.logout(input.refreshToken);
  }

  @Get('me')
  getAccount(
    @Req() request: { user: AuthenticatedUser },
  ): Promise<{ id: string; email: string }> {
    return this.authService.getAccount(request.user);
  }
}
