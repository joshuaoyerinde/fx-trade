import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from '../src/auth/auth.service';
import { UsersService } from '../src/users/users.service';
import { WalletService } from '../src/wallet/wallet.service';
import { MailService } from '../src/auth/mail.service';
import { JwtService } from '@nestjs/jwt';
import { ConflictException, UnauthorizedException, BadRequestException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';

const mockUsersService = () => ({
  findByEmail: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
});

const mockWalletService = () => ({
  initializeWallet: jest.fn(),
});

const mockMailService = () => ({
  sendOtp: jest.fn(),
});

const mockJwtService = () => ({
  sign: jest.fn().mockReturnValue('mock.jwt.token'),
});

describe('AuthService', () => {
  let authService: AuthService;
  let usersService: jest.Mocked<UsersService>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useFactory: mockUsersService },
        { provide: WalletService, useFactory: mockWalletService },
        { provide: MailService, useFactory: mockMailService },
        { provide: JwtService, useFactory: mockJwtService },
      ],
    }).compile();

    authService = module.get<AuthService>(AuthService);
    usersService = module.get(UsersService);
  });

  describe('register()', () => {
    it('should throw if email is already registered', async () => {
      usersService.findByEmail.mockResolvedValue({ id: '1', email: 'test@test.com' } as any);
      await expect(
        authService.register({ email: 'test@test.com', password: 'pass123' }),
      ).rejects.toThrow(ConflictException);
    });

    it('should register a new user successfully', async () => {
      usersService.findByEmail.mockResolvedValue(null);
      usersService.create.mockResolvedValue({ id: '1', email: 'new@test.com' } as any);

      const result = await authService.register({ email: 'new@test.com', password: 'pass123' });
      expect(result.message).toContain('OTP');
    });
  });

  describe('login()', () => {
    it('should throw on wrong credentials', async () => {
      usersService.findByEmail.mockResolvedValue(null);
      await expect(
        authService.login({ email: 'x@x.com', password: 'wrong' }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should throw if account is not verified', async () => {
      const hash = await bcrypt.hash('password', 10);
      usersService.findByEmail.mockResolvedValue({
        id: '1',
        email: 'x@x.com',
        password: hash,
        isVerified: false,
      } as any);

      await expect(
        authService.login({ email: 'x@x.com', password: 'password' }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should return a JWT token on valid login', async () => {
      const hash = await bcrypt.hash('password', 10);
      usersService.findByEmail.mockResolvedValue({
        id: '1',
        email: 'x@x.com',
        password: hash,
        isVerified: true,
        role: 'user',
      } as any);

      const result = await authService.login({ email: 'x@x.com', password: 'password' });
      expect(result.access_token).toBe('mock.jwt.token');
    });
  });

  describe('verifyOtp()', () => {
    it('should throw if OTP is wrong', async () => {
      usersService.findByEmail.mockResolvedValue({
        id: '1',
        isVerified: false,
        otp: '123456',
        otpExpiresAt: new Date(Date.now() + 60000),
      } as any);

      await expect(
        authService.verifyOtp({ email: 'x@x.com', otp: '000000' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should verify successfully with correct OTP', async () => {
      usersService.findByEmail.mockResolvedValue({
        id: '1',
        isVerified: false,
        otp: '123456',
        otpExpiresAt: new Date(Date.now() + 60000),
      } as any);

      const result = await authService.verifyOtp({ email: 'x@x.com', otp: '123456' });
      expect(result.message).toContain('verified');
    });
  });
});
