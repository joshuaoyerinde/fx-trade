import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { WalletService } from '../src/wallet/wallet.service';
import { WalletBalance } from '../src/wallet/wallet-balance.entity';
import { FxService } from '../src/fx/fx.service';
import { TransactionsService } from '../src/transactions/transactions.service';
import { BadRequestException } from '@nestjs/common';

const mockBalanceRepo = () => ({
  find: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
});

const mockFxService = () => ({
  getRate: jest.fn(),
  getSupportedCurrencies: jest.fn().mockReturnValue(['NGN', 'USD', 'EUR', 'GBP']),
});

const mockTxService = () => ({
  create: jest.fn(),
});

const mockDataSource = () => ({
  transaction: jest.fn(),
});

describe('WalletService', () => {
  let service: WalletService;
  let fxService: jest.Mocked<FxService>;
  let txService: jest.Mocked<TransactionsService>;
  let dataSource: { transaction: jest.Mock };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        WalletService,
        { provide: getRepositoryToken(WalletBalance), useFactory: mockBalanceRepo },
        { provide: FxService, useFactory: mockFxService },
        { provide: TransactionsService, useFactory: mockTxService },
        { provide: DataSource, useFactory: mockDataSource },
      ],
    }).compile();

    service = module.get<WalletService>(WalletService);
    fxService = module.get(FxService);
    txService = module.get(TransactionsService);
    dataSource = module.get(DataSource);
  });

  describe('fund()', () => {
    it('should fund wallet with valid currency', async () => {
      dataSource.transaction.mockImplementation(async (cb) => {
        await cb({
          findOne: jest.fn().mockResolvedValue({ userId: 'u1', currency: 'NGN', balance: 1000 }),
          save: jest.fn(),
          create: jest.fn(),
        });
      });

      txService.create.mockResolvedValue({} as any);

      const result = await service.fund('u1', { currency: 'NGN', amount: 5000 });
      expect(result.message).toContain('5000 NGN');
    });

    it('should throw for unsupported currency', async () => {
      await expect(service.fund('u1', { currency: 'XYZ', amount: 100 })).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('convert()', () => {
    it('should throw if source and destination are the same', async () => {
      await expect(
        service.convert('u1', { fromCurrency: 'NGN', toCurrency: 'NGN', amount: 100 }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw on insufficient balance', async () => {
      fxService.getRate.mockResolvedValue(0.00063);

      dataSource.transaction.mockImplementation(async (cb) => {
        await cb({
          findOne: jest.fn().mockResolvedValue({ userId: 'u1', currency: 'NGN', balance: 50 }),
          save: jest.fn(),
          create: jest.fn(),
        });
      });

      await expect(
        service.convert('u1', { fromCurrency: 'NGN', toCurrency: 'USD', amount: 1000 }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should convert successfully with sufficient balance', async () => {
      fxService.getRate.mockResolvedValue(0.00063);

      dataSource.transaction.mockImplementation(async (cb) => {
        const managerMock = {
          findOne: jest
            .fn()
            .mockResolvedValueOnce({ userId: 'u1', currency: 'NGN', balance: 5000 }) // source
            .mockResolvedValueOnce({ userId: 'u1', currency: 'USD', balance: 0 }),   // dest
          save: jest.fn(),
          create: jest.fn().mockReturnValue({ userId: 'u1', currency: 'USD', balance: 0 }),
        };
        await cb(managerMock);
      });

      txService.create.mockResolvedValue({} as any);

      const result = await service.convert('u1', {
        fromCurrency: 'NGN',
        toCurrency: 'USD',
        amount: 1000,
      });

      expect(result.amountSent).toBe(1000);
      expect(result.from).toBe('NGN');
      expect(result.to).toBe('USD');
    });
  });

  describe('trade()', () => {
    it('should throw if trading same currency', async () => {
      await expect(
        service.trade('u1', { fromCurrency: 'USD', toCurrency: 'USD', amount: 100 }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should execute a valid trade', async () => {
      fxService.getRate.mockResolvedValue(1560);

      dataSource.transaction.mockImplementation(async (cb) => {
        const managerMock = {
          findOne: jest
            .fn()
            .mockResolvedValueOnce({ userId: 'u1', currency: 'USD', balance: 50 })
            .mockResolvedValueOnce({ userId: 'u1', currency: 'NGN', balance: 0 }),
          save: jest.fn(),
          create: jest.fn().mockReturnValue({ userId: 'u1', currency: 'NGN', balance: 0 }),
        };
        await cb(managerMock);
      });

      txService.create.mockResolvedValue({} as any);

      const result = await service.trade('u1', {
        fromCurrency: 'USD',
        toCurrency: 'NGN',
        amount: 10,
      });

      expect(result.trade.sold.currency).toBe('USD');
      expect(result.trade.bought.currency).toBe('NGN');
      expect(result.trade.rateUsed).toBe(1560);
    });
  });
});
