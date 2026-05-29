import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { AppJwtService } from './jwt.service';
import { JwtGuard } from './jwt.guard';

@Module({
  controllers: [AuthController],
  providers: [AuthService, AppJwtService, JwtGuard],
  exports: [AppJwtService, JwtGuard]
})
export class AuthModule {}
