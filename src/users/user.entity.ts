import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';
import { WalletBalance } from '../wallet/wallet-balance.entity';
import { Transaction } from '../transactions/transaction.entity';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  email: string;

  @Column()
  password: string;

  @Column({ default: false })
  isVerified: boolean;

  @Column({ nullable: true })
  otp: string;

  @Column({ nullable: true, type: 'datetime' })
  otpExpiresAt: Date;

  @Column({ default: 'user' })
  role: string; // 'user' | 'admin'

  @OneToMany(() => WalletBalance, (balance) => balance.user, { cascade: true })
  balances: WalletBalance[];

  @OneToMany(() => Transaction, (tx) => tx.user)
  transactions: Transaction[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
