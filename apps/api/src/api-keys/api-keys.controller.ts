import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiKeyStatus } from '@prisma/client';
import { CurrentUser, type AuthenticatedUser } from '../auth/current-user.decorator';
import { JwtGuard } from '../auth/jwt.guard';
import { ApiKeysService } from './api-keys.service';

@UseGuards(JwtGuard)
@Controller('api-keys')
export class ApiKeysController {
  constructor(private readonly apiKeys: ApiKeysService) {}

  @Post()
  create(@CurrentUser() user: AuthenticatedUser, @Body() body: { name?: string }) {
    return this.apiKeys.create(user.id, body.name);
  }

  @Get()
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.apiKeys.list(user.id);
  }

  @Patch(':id')
  update(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string, @Body() body: { status?: ApiKeyStatus; enabled?: boolean }) {
    const status = typeof body.enabled === 'boolean' ? (body.enabled ? ApiKeyStatus.ACTIVE : ApiKeyStatus.DISABLED) : body.status;
    return this.apiKeys.setStatus(user.id, id, status === ApiKeyStatus.ACTIVE ? ApiKeyStatus.ACTIVE : ApiKeyStatus.DISABLED);
  }

  @Patch(':id/disable')
  disable(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.apiKeys.setStatus(user.id, id, ApiKeyStatus.DISABLED);
  }

  @Delete(':id')
  delete(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.apiKeys.delete(user.id, id);
  }
}
