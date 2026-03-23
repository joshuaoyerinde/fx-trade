"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const testing_1 = require("@nestjs/testing");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const wallet_service_1 = require("../src/wallet/wallet.service");
const wallet_balance_entity_1 = require("../src/wallet/wallet-balance.entity");
const fx_service_1 = require("../src/fx/fx.service");
const transactions_service_1 = require("../src/transactions/transactions.service");
const common_1 = require("@nestjs/common");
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
    let service;
    let fxService;
    let txService;
    let dataSource;
    beforeEach(async () => {
        const module = await testing_1.Test.createTestingModule({
            providers: [
                wallet_service_1.WalletService,
                { provide: (0, typeorm_1.getRepositoryToken)(wallet_balance_entity_1.WalletBalance), useFactory: mockBalanceRepo },
                { provide: fx_service_1.FxService, useFactory: mockFxService },
                { provide: transactions_service_1.TransactionsService, useFactory: mockTxService },
                { provide: typeorm_2.DataSource, useFactory: mockDataSource },
            ],
        }).compile();
        service = module.get(wallet_service_1.WalletService);
        fxService = module.get(fx_service_1.FxService);
        txService = module.get(transactions_service_1.TransactionsService);
        dataSource = module.get(typeorm_2.DataSource);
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
            txService.create.mockResolvedValue({});
            const result = await service.fund('u1', { currency: 'NGN', amount: 5000 });
            expect(result.message).toContain('5000 NGN');
        });
        it('should throw for unsupported currency', async () => {
            await expect(service.fund('u1', { currency: 'XYZ', amount: 100 })).rejects.toThrow(common_1.BadRequestException);
        });
    });
    describe('convert()', () => {
        it('should throw if source and destination are the same', async () => {
            await expect(service.convert('u1', { fromCurrency: 'NGN', toCurrency: 'NGN', amount: 100 })).rejects.toThrow(common_1.BadRequestException);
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
            await expect(service.convert('u1', { fromCurrency: 'NGN', toCurrency: 'USD', amount: 1000 })).rejects.toThrow(common_1.BadRequestException);
        });
        it('should convert successfully with sufficient balance', async () => {
            fxService.getRate.mockResolvedValue(0.00063);
            dataSource.transaction.mockImplementation(async (cb) => {
                const managerMock = {
                    findOne: jest
                        .fn()
                        .mockResolvedValueOnce({ userId: 'u1', currency: 'NGN', balance: 5000 })
                        .mockResolvedValueOnce({ userId: 'u1', currency: 'USD', balance: 0 }),
                    save: jest.fn(),
                    create: jest.fn().mockReturnValue({ userId: 'u1', currency: 'USD', balance: 0 }),
                };
                await cb(managerMock);
            });
            txService.create.mockResolvedValue({});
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
            await expect(service.trade('u1', { fromCurrency: 'USD', toCurrency: 'USD', amount: 100 })).rejects.toThrow(common_1.BadRequestException);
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
            txService.create.mockResolvedValue({});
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
//# sourceMappingURL=wallet.service.spec.js.map