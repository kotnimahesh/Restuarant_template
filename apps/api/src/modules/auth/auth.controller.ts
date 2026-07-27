import { Body, Controller, Get, Post } from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { RegisterDto } from './dto/register.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  async register(@Body() body: RegisterDto) {
    const result = await this.authService.register(body.firstName, body.lastName, body.email, body.password);
    return { success: true, data: result, meta: { requestId: 'req-auth-register' } };
  }

  @Post('login')
  async login(@Body() body: LoginDto) {
    const result = await this.authService.login(body.email, body.password);
    return { success: true, data: result, meta: { requestId: 'req-auth-login' } };
  }

  @Post('refresh')
  async refresh(@Body() body: RefreshTokenDto) {
    const result = await this.authService.refreshToken(body.refreshToken);
    return { success: true, data: result, meta: { requestId: 'req-auth-refresh' } };
  }

  @Get('me')
  me() {
    return { success: true, data: { id: 'user-1', name: 'Admin User', role: 'admin', tenantId: 'tenant-1' } };
  }
}
