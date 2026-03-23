"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.WalletService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const wallet_balance_entity_1 = require("./wallet-balance.entity");
const fx_service_1 = require("../fx/fx.service");
const transactions_service_1 = require("../transactions/transactions.service");
const transaction_entity_1 = require("../transactions/transaction.entity");
let WalletService = class WalletService {
    constructor(balanceRepo, fxService, txService, dataSource) {
        this.balanceRepo = balanceRepo;
        this.fxService = fxService;
        this.txService = txService;
        this.dataSource = dataSource;
    }
    async initializeWallet(userId) {
        const ngn = this.balanceRepo.create({ userId, currency: 'NGN', balance: 0 });
        await this.balanceRepo.save(ngn);
    }
    async getBalances(userId) {
        return this.balanceRepo.find({ where: { userId } });
    }
    async fund(userId, dto) {
        const currency = dto.currency.toUpperCase();
        const supported = this.fxService.getSupportedCurrencies();
        if (!supported.includes(currency)) {
            throw new common_1.BadRequestException(`Currency ${currency} is not supported`);
        }
        await this.dataSource.transaction(async (manager) => {
            let balance = await manager.findOne(wallet_balance_entity_1.WalletBalance, {
                where: { userId, currency },
                lock: { mode: 'pessimistic_write' },
            });
            if (!balance) {
                balance = manager.create(wallet_balance_entity_1.WalletBalance, { userId, currency, balance: 0 });
            }
            balance.balance = Number(balance.balance) + dto.amount;
            await manager.save(wallet_balance_entity_1.WalletBalance, balance);
        });
        await this.txService.create({
            userId,
            type: transaction_entity_1.TransactionType.FUNDING,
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
    async convert(userId, dto) {
        const from = dto.fromCurrency.toUpperCase();
        const to = dto.toCurrency.toUpperCase();
        if (from === to)
            throw new common_1.BadRequestException('Source and destination currencies must differ');
        const supported = this.fxService.getSupportedCurrencies();
        if (!supported.includes(from))
            throw new common_1.BadRequestException(`Currency ${from} not supported`);
        if (!supported.includes(to))
            throw new common_1.BadRequestException(`Currency ${to} not supported`);
        const rate = await this.fxService.getRate(from, to);
        const convertedAmount = parseFloat((dto.amount * rate).toFixed(6));
        let resultBalance;
        await this.dataSource.transaction(async (manager) => {
            const sourceBalance = await manager.findOne(wallet_balance_entity_1.WalletBalance, {
                where: { userId, currency: from },
                lock: { mode: 'pessimistic_write' },
            });
            if (!sourceBalance || Number(sourceBalance.balance) < dto.amount) {
                throw new common_1.BadRequestException(`Insufficient ${from} balance. Available: ${sourceBalance?.balance ?? 0}`);
            }
            sourceBalance.balance = Number(sourceBalance.balance) - dto.amount;
            await manager.save(wallet_balance_entity_1.WalletBalance, sourceBalance);
            let destBalance = await manager.findOne(wallet_balance_entity_1.WalletBalance, {
                where: { userId, currency: to },
                lock: { mode: 'pessimistic_write' },
            });
            if (!destBalance) {
                destBalance = manager.create(wallet_balance_entity_1.WalletBalance, { userId, currency: to, balance: 0 });
            }
            destBalance.balance = Number(destBalance.balance) + convertedAmount;
            await manager.save(wallet_balance_entity_1.WalletBalance, destBalance);
            resultBalance = destBalance.balance;
        });
        await this.txService.create({
            userId,
            type: transaction_entity_1.TransactionType.CONVERSION,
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
    async trade(userId, dto) {
        const from = dto.fromCurrency.toUpperCase();
        const to = dto.toCurrency.toUpperCase();
        if (from === to)
            throw new common_1.BadRequestException('Cannot trade a currency against itself');
        const supported = this.fxService.getSupportedCurrencies();
        if (!supported.includes(from))
            throw new common_1.BadRequestException(`Currency ${from} not supported`);
        if (!supported.includes(to))
            throw new common_1.BadRequestException(`Currency ${to} not supported`);
        const rate = await this.fxService.getRate(from, to);
        const convertedAmount = parseFloat((dto.amount * rate).toFixed(6));
        let newFromBalance;
        let newToBalance;
        await this.dataSource.transaction(async (manager) => {
            const sourceBalance = await manager.findOne(wallet_balance_entity_1.WalletBalance, {
                where: { userId, currency: from },
                lock: { mode: 'pessimistic_write' },
            });
            if (!sourceBalance || Number(sourceBalance.balance) < dto.amount) {
                throw new common_1.BadRequestException(`Insufficient ${from} balance. Available: ${sourceBalance?.balance ?? 0}`);
            }
            sourceBalance.balance = Number(sourceBalance.balance) - dto.amount;
            await manager.save(wallet_balance_entity_1.WalletBalance, sourceBalance);
            newFromBalance = sourceBalance.balance;
            let destBalance = await manager.findOne(wallet_balance_entity_1.WalletBalance, {
                where: { userId, currency: to },
                lock: { mode: 'pessimistic_write' },
            });
            if (!destBalance) {
                destBalance = manager.create(wallet_balance_entity_1.WalletBalance, { userId, currency: to, balance: 0 });
            }
            destBalance.balance = Number(destBalance.balance) + convertedAmount;
            await manager.save(wallet_balance_entity_1.WalletBalance, destBalance);
            newToBalance = destBalance.balance;
        });
        await this.txService.create({
            userId,
            type: transaction_entity_1.TransactionType.TRADE,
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
    async getBalance(userId, currency) {
        return this.balanceRepo.findOne({ where: { userId, currency: currency.toUpperCase() } });
    }
};
exports.WalletService = WalletService;
exports.WalletService = WalletService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(wallet_balance_entity_1.WalletBalance)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        fx_service_1.FxService,
        transactions_service_1.TransactionsService,
        typeorm_2.DataSource])
], WalletService);
//# sourceMappingURL=wallet.service.js.map