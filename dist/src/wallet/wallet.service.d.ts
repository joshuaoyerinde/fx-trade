import { Repository, DataSource } from 'typeorm';
import { WalletBalance } from './wallet-balance.entity';
import { FxService } from '../fx/fx.service';
import { TransactionsService } from '../transactions/transactions.service';
import { FundWalletDto, ConvertCurrencyDto, TradeDto } from './wallet.dto';
export declare class WalletService {
    private readonly balanceRepo;
    private readonly fxService;
    private readonly txService;
    private readonly dataSource;
    constructor(balanceRepo: Repository<WalletBalance>, fxService: FxService, txService: TransactionsService, dataSource: DataSource);
    initializeWallet(userId: string): Promise<void>;
    getBalances(userId: string): Promise<WalletBalance[]>;
    fund(userId: string, dto: FundWalletDto): Promise<{
        message: string;
        currency: string;
        amount: number;
    }>;
    convert(userId: string, dto: ConvertCurrencyDto): Promise<{
        message: string;
        from: string;
        to: string;
        amountSent: number;
        amountReceived: number;
        rateUsed: number;
        newBalance: {
            currency: string;
            balance: number;
        };
    }>;
    trade(userId: string, dto: TradeDto): Promise<{
        message: string;
        trade: {
            sold: {
                currency: string;
                amount: number;
                newBalance: number;
            };
            bought: {
                currency: string;
                amount: number;
                newBalance: number;
            };
            rateUsed: number;
        };
    }>;
    getBalance(userId: string, currency: string): Promise<WalletBalance | null>;
}
