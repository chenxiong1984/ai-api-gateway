import { Controller, Get, NotFoundException, Param } from '@nestjs/common';
import { mockModels } from '../common/mock-data';

@Controller('models')
export class ModelsController {
  @Get()
  list() {
    return mockModels;
  }

  @Get(':id')
  detail(@Param('id') id: string) {
    const model = mockModels.find((item) => item.id === id);
    if (!model) throw new NotFoundException('Model not found');
    return model;
  }
}
