"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const testing_1 = require("@nestjs/testing");
const auth_service_1 = require("../src/auth/auth.service");
const users_service_1 = require("../src/users/users.service");
const wallet_service_1 = require("../src/wallet/wallet.service");
const mail_service_1 = require("../src/auth/mail.service");
const jwt_1 = require("@nestjs/jwt");
const common_1 = require("@nestjs/common");
const bcrypt = require("bcryptjs");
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
    let authService;
    let usersService;
    beforeEach(async () => {
        const module = await testing_1.Test.createTestingModule({
            providers: [
                auth_service_1.AuthService,
                { provide: users_service_1.UsersService, useFactory: mockUsersService },
                { provide: wallet_service_1.WalletService, useFactory: mockWalletService },
                { provide: mail_service_1.MailService, useFactory: mockMailService },
                { provide: jwt_1.JwtService, useFactory: mockJwtService },
            ],
        }).compile();
        authService = module.get(auth_service_1.AuthService);
        usersService = module.get(users_service_1.UsersService);
    });
    describe('register()', () => {
        it('should throw if email is already registered', async () => {
            usersService.findByEmail.mockResolvedValue({ id: '1', email: 'test@test.com' });
            await expect(authService.register({ email: 'test@test.com', password: 'pass123' })).rejects.toThrow(common_1.ConflictException);
        });
        it('should register a new user successfully', async () => {
            usersService.findByEmail.mockResolvedValue(null);
            usersService.create.mockResolvedValue({ id: '1', email: 'new@test.com' });
            const result = await authService.register({ email: 'new@test.com', password: 'pass123' });
            expect(result.message).toContain('OTP');
        });
    });
    describe('login()', () => {
        it('should throw on wrong credentials', async () => {
            usersService.findByEmail.mockResolvedValue(null);
            await expect(authService.login({ email: 'x@x.com', password: 'wrong' })).rejects.toThrow(common_1.UnauthorizedException);
        });
        it('should throw if account is not verified', async () => {
            const hash = await bcrypt.hash('password', 10);
            usersService.findByEmail.mockResolvedValue({
                id: '1',
                email: 'x@x.com',
                password: hash,
                isVerified: false,
            });
            await expect(authService.login({ email: 'x@x.com', password: 'password' })).rejects.toThrow(common_1.UnauthorizedException);
        });
        it('should return a JWT token on valid login', async () => {
            const hash = await bcrypt.hash('password', 10);
            usersService.findByEmail.mockResolvedValue({
                id: '1',
                email: 'x@x.com',
                password: hash,
                isVerified: true,
                role: 'user',
            });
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
            });
            await expect(authService.verifyOtp({ email: 'x@x.com', otp: '000000' })).rejects.toThrow(common_1.BadRequestException);
        });
        it('should verify successfully with correct OTP', async () => {
            usersService.findByEmail.mockResolvedValue({
                id: '1',
                isVerified: false,
                otp: '123456',
                otpExpiresAt: new Date(Date.now() + 60000),
            });
            const result = await authService.verifyOtp({ email: 'x@x.com', otp: '123456' });
            expect(result.message).toContain('verified');
        });
    });
});
//# sourceMappingURL=auth.service.spec.js.map