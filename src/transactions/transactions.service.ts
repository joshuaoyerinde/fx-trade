import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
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

@Injectable()
export class TransactionsService {
  constructor(
    @InjectRepository(Transaction)
    private readonly txRepo: Repository<Transaction>,
  ) {}

  async create(data: CreateTransactionDto): Promise<Transaction> {
    const tx = this.txRepo.create(data);
    return this.txRepo.save(tx);
  }

  async findByUser(
    userId: string,
    page = 1,
    limit = 20,
    type?: TransactionType,
  ): Promise<{ data: Transaction[]; total: number; page: number; limit: number }> {
    const query = this.txRepo
      .createQueryBuilder('tx')
      .where('tx.userId = :userId', { userId })
      .orderBy('tx.createdAt', 'DESC');

    if (type) {
      query.andWhere('tx.type = :type', { type });
    }

    const [data, total] = await query
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return { data, total, page, limit };
  }
}
