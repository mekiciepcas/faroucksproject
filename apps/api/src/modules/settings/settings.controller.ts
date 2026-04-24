import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { Public } from '../../common/decorators/public.decorator';
import { SettingsService } from './settings.service';

@ApiTags('settings')
@Controller('settings')
export class SettingsController {
  constructor(private readonly settings: SettingsService) {}

  /**
   * Public settings used by web/mobile to render AG-dependent values
   * (network name, membership fee, gala ticket, etc.). FSD §10.
   */
  @Public()
  @Get('public')
  public() {
    return this.settings.public();
  }
}
