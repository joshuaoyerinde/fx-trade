import { WalletService } from './wallet.service';
import { User } from '../users/user.entity';
import { FundWalletDto, ConvertCurrencyDto, TradeDto } from './wallet.dto';
export declare class WalletController {
    private readonly walletService;
    constructor(walletService: WalletService);
    getWallet(user: User): Promise<import("./wallet-balance.entity").WalletBalance[]>;
    fund(user: User, dto: FundWalletDto): Promise<{
        message: string;
        currency: string;
        amount: number;
    }>;
    convert(user: User, dto: ConvertCurrencyDto): Promise<{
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
    trade(user: User, dto: TradeDto): Promise<{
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
}
