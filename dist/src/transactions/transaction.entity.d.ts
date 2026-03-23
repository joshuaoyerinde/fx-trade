import { User } from '../users/user.entity';
export declare enum TransactionType {
    FUNDING = "funding",
    CONVERSION = "conversion",
    TRADE = "trade"
}
export declare enum TransactionStatus {
    SUCCESS = "success",
    FAILED = "failed",
    PENDING = "pending"
}
export declare class Transaction {
    id: string;
    userId: string;
    user: User;
    type: TransactionType;
    status: TransactionStatus;
    fromCurrency: string;
    toCurrency: string;
    amount: number;
    convertedAmount: number;
    rateUsed: number;
    description: string;
    createdAt: Date;
}
