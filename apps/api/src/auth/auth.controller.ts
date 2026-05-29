import { Body, Controller, Post } from '@nestjs/common';

@Controller('auth')
export class AuthController {
  @Post('register')
  register(@Body() body: Record<string, unknown>) {
    return { message: 'register placeholder', user: { id: 'user_mock', email: body.email ?? 'demo@example.com' }, jwt: { accessToken: 'mock.jwt.token', tokenType: 'Bearer', expiresIn: '7d' } };
  }

  @Post('login')
  login(@Body() body: Record<string, unknown>) {
    return { message: 'login placeholder', user: { id: 'user_mock', email: body.email ?? 'demo@example.com' }, jwt: { accessToken: 'mock.jwt.token', tokenType: 'Bearer', expiresIn: '7d' } };
  }
}
