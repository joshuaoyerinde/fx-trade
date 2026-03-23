import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { FxService } from './fx.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';

@ApiTags('FX Rates')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('fx')
export class FxController {
  constructor(private readonly fxService: FxService) {}

  @Get('rates')
  @ApiOperation({ summary: 'Get current FX rates for all supported currencies' })
  @ApiQuery({ name: 'base', required: false, example: 'NGN', description: 'Base currency (default: NGN)' })
  async getRates(@Query('base') base = 'NGN') {
    const rates = await this.fxService.getAllRates(base.toUpperCase());
    return {
      base: base.toUpperCase(),
      rates,
      source: 'live (cached up to 10 minutes)',
    };
  }

  @Get('pair')
  @ApiOperation({ summary: 'Get rate for a specific currency pair' })
  @ApiQuery({ name: 'from', example: 'NGN' })
  @ApiQuery({ name: 'to', example: 'USD' })
  async getPair(@Query('from') from: string, @Query('to') to: string) {
    const rate = await this.fxService.getRate(from.toUpperCase(), to.toUpperCase());
    return {
      from: from.toUpperCase(),
      to: to.toUpperCase(),
      rate,
    };
  }

  @Get('currencies')
  @ApiOperation({ summary: 'List all supported currencies' })
  getSupportedCurrencies() {
    return { currencies: this.fxService.getSupportedCurrencies() };
  }
}
