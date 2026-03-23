import { User } from '../users/user.entity';
export declare class WalletBalance {
    id: string;
    userId: string;
    user: User;
    currency: string;
    balance: number;
    createdAt: Date;
    updatedAt: Date;
}
