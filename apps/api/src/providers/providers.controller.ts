import { Controller, Get } from '@nestjs/common';

@Controller('providers')
export class ProvidersController {
  @Get()
  list() {
    return [{ id: 'provider_alpha', name: 'Provider Alpha', status: 'ACTIVE', baseUrl: 'https://provider-alpha.example/v1' }];
  }
}
