import { WalletBalance } from '../wallet/wallet-balance.entity';
import { Transaction } from '../transactions/transaction.entity';
export declare class User {
    id: string;
    email: string;
    password: string;
    isVerified: boolean;
    otp: string;
    otpExpiresAt: Date;
    role: string;
    balances: WalletBalance[];
    transactions: Transaction[];
    createdAt: Date;
    updatedAt: Date;
}
