"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = void 0;
const common_1 = require("@nestjs/common");
const jwt_1 = require("@nestjs/jwt");
const bcrypt = require("bcryptjs");
const users_service_1 = require("../users/users.service");
const wallet_service_1 = require("../wallet/wallet.service");
const mail_service_1 = require("./mail.service");
let AuthService = class AuthService {
    constructor(usersService, walletService, jwtService, mailService) {
        this.usersService = usersService;
        this.walletService = walletService;
        this.jwtService = jwtService;
        this.mailService = mailService;
    }
    async register(dto) {
        const existing = await this.usersService.findByEmail(dto.email);
        if (existing)
            throw new common_1.ConflictException('Email already registered');
        const hashedPassword = await bcrypt.hash(dto.password, 10);
        const otp = this.generateOtp();
        const otpExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
        const user = await this.usersService.create({
            email: dto.email,
            password: hashedPassword,
            otp,
            otpExpiresAt,
        });
        await this.walletService.initializeWallet(user.id);
        await this.mailService.sendOtp(dto.email, otp);
        return { message: 'Registration successful. Please check your email for OTP.' };
    }
    async verifyOtp(dto) {
        const user = await this.usersService.findByEmail(dto.email);
        if (!user)
            throw new common_1.BadRequestException('User not found');
        if (user.isVerified)
            throw new common_1.BadRequestException('Account already verified');
        if (!user.otp || user.otp !== dto.otp)
            throw new common_1.BadRequestException('Invalid OTP');
        if (new Date() > user.otpExpiresAt)
            throw new common_1.BadRequestException('OTP has expired');
        await this.usersService.update(user.id, {
            isVerified: true,
            otp: null,
            otpExpiresAt: null,
        });
        return { message: 'Email verified successfully. You can now login.' };
    }
    async login(dto) {
        const user = await this.usersService.findByEmail(dto.email);
        if (!user)
            throw new common_1.UnauthorizedException('Invalid credentials');
        const passwordMatch = await bcrypt.compare(dto.password, user.password);
        if (!passwordMatch)
            throw new common_1.UnauthorizedException('Invalid credentials');
        if (!user.isVerified)
            throw new common_1.UnauthorizedException('Please verify your email before logging in');
        const payload = { sub: user.id, email: user.email, role: user.role };
        const token = this.jwtService.sign(payload);
        return {
            access_token: token,
            user: { id: user.id, email: user.email, role: user.role },
        };
    }
    async resendOtp(email) {
        const user = await this.usersService.findByEmail(email);
        if (!user)
            throw new common_1.BadRequestException('User not found');
        if (user.isVerified)
            throw new common_1.BadRequestException('Account already verified');
        const otp = this.generateOtp();
        const otpExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
        await this.usersService.update(user.id, { otp, otpExpiresAt });
        await this.mailService.sendOtp(email, otp);
        return { message: 'OTP resent successfully' };
    }
    generateOtp() {
        return Math.floor(100000 + Math.random() * 900000).toString();
    }
};
exports.AuthService = AuthService;
exports.AuthService = AuthService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [users_service_1.UsersService,
        wallet_service_1.WalletService,
        jwt_1.JwtService,
        mail_service_1.MailService])
], AuthService);
//# sourceMappingURL=auth.service.js.map