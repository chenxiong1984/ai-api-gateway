import { Module } from '@nestjs/common';
import { GatewayController } from './gateway.controller';
import { GatewayService } from './gateway.service';
import { RateLimitModule } from '../rate-limit/rate-limit.module';

@Module({ imports: [RateLimitModule], controllers: [GatewayController], providers: [GatewayService] })
export class GatewayModule {}
