import { Global, Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { AppJwtService } from './jwt.service';
import { JwtGuard } from './jwt.guard';
import { AdminGuard } from './admin.guard';

@Global()
@Module({
  controllers: [AuthController],
  providers: [AuthService, AppJwtService, JwtGuard, AdminGuard],
  exports: [AppJwtService, JwtGuard, AdminGuard]
})
export class AuthModule {}
