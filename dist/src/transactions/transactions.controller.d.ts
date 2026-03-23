import { TransactionsService } from './transactions.service';
import { User } from '../users/user.entity';
import { TransactionType } from './transaction.entity';
export declare class TransactionsController {
    private readonly transactionsService;
    constructor(transactionsService: TransactionsService);
    getTransactions(user: User, page?: number, limit?: number, type?: TransactionType): Promise<{
        data: import("./transaction.entity").Transaction[];
        total: number;
        page: number;
        limit: number;
    }>;
}
