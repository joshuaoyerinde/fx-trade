import { IsString, IsNumber, IsPositive, IsUppercase, Length } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class FundWalletDto {
  @ApiProperty({ example: 'NGN', description: 'Currency to fund (e.g. NGN, USD)' })
  @IsString()
  @IsUppercase()
  @Length(3, 3)
  currency: string;

  @ApiProperty({ example: 5000, description: 'Amount to fund' })
  @IsNumber()
  @IsPositive()
  amount: number;
}

export class ConvertCurrencyDto {
  @ApiProperty({ example: 'NGN' })
  @IsString()
  @IsUppercase()
  @Length(3, 3)
  fromCurrency: string;

  @ApiProperty({ example: 'USD' })
  @IsString()
  @IsUppercase()
  @Length(3, 3)
  toCurrency: string;

  @ApiProperty({ example: 1000, description: 'Amount in fromCurrency to convert' })
  @IsNumber()
  @IsPositive()
  amount: number;
}

export class TradeDto {
  @ApiProperty({ example: 'NGN', description: 'Currency you are selling' })
  @IsString()
  @IsUppercase()
  @Length(3, 3)
  fromCurrency: string;

  @ApiProperty({ example: 'USD', description: 'Currency you are buying' })
  @IsString()
  @IsUppercase()
  @Length(3, 3)
  toCurrency: string;

  @ApiProperty({ example: 1000, description: 'Amount of fromCurrency to trade' })
  @IsNumber()
  @IsPositive()
  amount: number;
}
