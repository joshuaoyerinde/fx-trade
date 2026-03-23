import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { WalletBalance } from './wallet-balance.entity';
import { FxService } from '../fx/fx.service';
import { TransactionsService } from '../transactions/transactions.service';
import { TransactionType } from '../transactions/transaction.entity';
import { FundWalletDto, ConvertCurrencyDto, TradeDto } from './wallet.dto';

@Injectable()
export class WalletService {
  constructor(
    @InjectRepository(WalletBalance)
    private readonly balanceRepo: Repository<WalletBalance>,
    private readonly fxService: FxService,
    private readonly txService: TransactionsService,
    private readonly dataSource: DataSource,
  ) { }

  /** Called on user registration — creates a zero NGN wallet */
  async initializeWallet(userId: string): Promise<void> {
    const ngn = this.balanceRepo.create({ userId, currency: 'NGN', balance: 0 });
    await this.balanceRepo.save(ngn);
  }

  /** Get all balances for a user */
  async getBalances(userId: string): Promise<WalletBalance[]> {
    return this.balanceRepo.find({ where: { userId } });
  }

  /** Fund wallet — add money in any supported currency */
  async fund(userId: string, dto: FundWalletDto) {
    const currency = dto.currency.toUpperCase();

    // Validate the currency is supported
    const supported = this.fxService.getSupportedCurrencies();
    if (!supported.includes(currency)) {
      throw new BadRequestException(`Currency ${currency} is not supported`);
    }

    // Use a transaction to safely update balance
    await this.dataSource.transaction(async (manager) => {
      let balance = await manager.findOne(WalletBalance, {
        where: { userId, currency },
        lock: { mode: 'pessimistic_write' },
      });

      if (!balance) {
        balance = manager.create(WalletBalance, { userId, currency, balance: 0 });
      }

      balance.balance = Number(balance.balance) + dto.amount;
      await manager.save(WalletBalance, balance);
    });

    await this.txService.create({
      userId,
      type: TransactionType.FUNDING,
      fromCurrency: currency,
      amount: dto.amount,
      description: `Wallet funded with ${dto.amount} ${currency}`,
    });

    return {
      message: `Successfully funded wallet with ${dto.amount} ${currency}`,
      currency,
      amount: dto.amount,
    };
  }

  /** Convert currency — deduct from source, credit destination using live FX rate */
  async convert(userId: string, dto: ConvertCurrencyDto) {
    const from = dto.fromCurrency.toUpperCase();
    const to = dto.toCurrency.toUpperCase();

    if (from === to) throw new BadRequestException('Source and destination currencies must differ');

    const supported = this.fxService.getSupportedCurrencies();
    if (!supported.includes(from)) throw new BadRequestException(`Currency ${from} not supported`);
    if (!supported.includes(to)) throw new BadRequestException(`Currency ${to} not supported`);

    const rate = await this.fxService.getRate(from, to);
    const convertedAmount = parseFloat((dto.amount * rate).toFixed(6));

    let resultBalance: number;

    await this.dataSource.transaction(async (manager) => {
      // Lock source balance
      const sourceBalance = await manager.findOne(WalletBalance, {
        where: { userId, currency: from },
        lock: { mode: 'pessimistic_write' },
      });

      if (!sourceBalance || Number(sourceBalance.balance) < dto.amount) {
        throw new BadRequestException(
          `Insufficient ${from} balance. Available: ${sourceBalance?.balance ?? 0}`,
        );
      }

      // Deduct from source
      sourceBalance.balance = Number(sourceBalance.balance) - dto.amount;
      await manager.save(WalletBalance, sourceBalance);

      // Credit destination
      let destBalance = await manager.findOne(WalletBalance, {
        where: { userId, currency: to },
        lock: { mode: 'pessimistic_write' },
      });

      if (!destBalance) {
        destBalance = manager.create(WalletBalance, { userId, currency: to, balance: 0 });
      }

      destBalance.balance = Number(destBalance.balance) + convertedAmount;
      await manager.save(WalletBalance, destBalance);

      resultBalance = destBalance.balance;
    });

    await this.txService.create({
      userId,
      type: TransactionType.CONVERSION,
      fromCurrency: from,
      toCurrency: to,
      amount: dto.amount,
      convertedAmount,
      rateUsed: rate,
      description: `Converted ${dto.amount} ${from} to ${convertedAmount} ${to} at rate ${rate}`,
    });

    return {
      message: 'Conversion successful',
      from,
      to,
      amountSent: dto.amount,
      amountReceived: convertedAmount,
      rateUsed: rate,
      newBalance: { currency: to, balance: resultBalance },
    };
  }

  /** Trade — functionally identical to convert but logged as a trade type */
  async trade(userId: string, dto: TradeDto) {
    const from = dto.fromCurrency.toUpperCase();
    const to = dto.toCurrency.toUpperCase();

    if (from === to) throw new BadRequestException('Cannot trade a currency against itself');

    const supported = this.fxService.getSupportedCurrencies();
    if (!supported.includes(from)) throw new BadRequestException(`Currency ${from} not supported`);
    if (!supported.includes(to)) throw new BadRequestException(`Currency ${to} not supported`);

    const rate = await this.fxService.getRate(from, to);
    const convertedAmount = parseFloat((dto.amount * rate).toFixed(6));

    let newFromBalance: number;
    let newToBalance: number;

    await this.dataSource.transaction(async (manager) => {
      const sourceBalance = await manager.findOne(WalletBalance, {
        where: { userId, currency: from },
        lock: { mode: 'pessimistic_write' },
      });

      if (!sourceBalance || Number(sourceBalance.balance) < dto.amount) {
        throw new BadRequestException(
          `Insufficient ${from} balance. Available: ${sourceBalance?.balance ?? 0}`,
        );
      }

      sourceBalance.balance = Number(sourceBalance.balance) - dto.amount;
      await manager.save(WalletBalance, sourceBalance);
      newFromBalance = sourceBalance.balance;

      let destBalance = await manager.findOne(WalletBalance, {
        where: { userId, currency: to },
        lock: { mode: 'pessimistic_write' },
      });

      if (!destBalance) {
        destBalance = manager.create(WalletBalance, { userId, currency: to, balance: 0 });
      }

      destBalance.balance = Number(destBalance.balance) + convertedAmount;
      await manager.save(WalletBalance, destBalance);
      newToBalance = destBalance.balance;
    });

    await this.txService.create({
      userId,
      type: TransactionType.TRADE,
      fromCurrency: from,
      toCurrency: to,
      amount: dto.amount,
      convertedAmount,
      rateUsed: rate,
      description: `Traded ${dto.amount} ${from} → ${convertedAmount} ${to} at rate ${rate}`,
    });

    return {
      message: 'Trade executed successfully',
      trade: {
        sold: { currency: from, amount: dto.amount, newBalance: newFromBalance },
        bought: { currency: to, amount: convertedAmount, newBalance: newToBalance },
        rateUsed: rate,
      },
    };
  }

  /** Get a specific currency balance — or return 0 if not yet created */
  async getBalance(userId: string, currency: string): Promise<WalletBalance | null> {
    return this.balanceRepo.findOne({ where: { userId, currency: currency.toUpperCase() } });
  }
}
