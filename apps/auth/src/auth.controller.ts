import { Body, Controller, Post } from '@nestjs/common';
import { Public } from '@app/common';
import { AuthService } from './auth.service';
import { AuthTokens } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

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
}
