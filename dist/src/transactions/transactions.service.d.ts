import { Repository } from 'typeorm';
import { Transaction, TransactionType, TransactionStatus } from './transaction.entity';
interface CreateTransactionDto {
    userId: string;
    type: TransactionType;
    status?: TransactionStatus;
    fromCurrency?: string;
    toCurrency?: string;
    amount: number;
    convertedAmount?: number;
    rateUsed?: number;
    description?: string;
}
export declare class TransactionsService {
    private readonly txRepo;
    constructor(txRepo: Repository<Transaction>);
    create(data: CreateTransactionDto): Promise<Transaction>;
    findByUser(userId: string, page?: number, limit?: number, type?: TransactionType): Promise<{
        data: Transaction[];
        total: number;
        page: number;
        limit: number;
    }>;
}
export {};
