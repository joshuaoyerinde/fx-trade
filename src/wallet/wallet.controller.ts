import { Controller, Get, Post, Body, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { WalletService } from './wallet.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { User } from '../users/user.entity';
import { FundWalletDto, ConvertCurrencyDto, TradeDto } from './wallet.dto';

@ApiTags('Wallet')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('wallet')
export class WalletController {
  constructor(private readonly walletService: WalletService) {}

  @Get()
  @ApiOperation({ summary: 'Get all wallet balances for the current user' })
  getWallet(@CurrentUser() user: User) {
    return this.walletService.getBalances(user.id);
  }

  @Post('fund')
  @ApiOperation({ summary: 'Fund wallet with a specified currency and amount' })
  fund(@CurrentUser() user: User, @Body() dto: FundWalletDto) {
    return this.walletService.fund(user.id, dto);
  }

  @Post('convert')
  @ApiOperation({ summary: 'Convert between currencies using real-time FX rates' })
  convert(@CurrentUser() user: User, @Body() dto: ConvertCurrencyDto) {
    return this.walletService.convert(user.id, dto);
  }

  @Post('trade')
  @ApiOperation({ summary: 'Trade currencies (NGN ↔ USD, EUR, GBP, etc.)' })
  trade(@CurrentUser() user: User, @Body() dto: TradeDto) {
    return this.walletService.trade(user.id, dto);
  }
}
