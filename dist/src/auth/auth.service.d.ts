import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service';
import { WalletService } from '../wallet/wallet.service';
import { MailService } from './mail.service';
import { RegisterDto, VerifyOtpDto, LoginDto } from './auth.dto';
export declare class AuthService {
    private readonly usersService;
    private readonly walletService;
    private readonly jwtService;
    private readonly mailService;
    constructor(usersService: UsersService, walletService: WalletService, jwtService: JwtService, mailService: MailService);
    register(dto: RegisterDto): Promise<{
        message: string;
    }>;
    verifyOtp(dto: VerifyOtpDto): Promise<{
        message: string;
    }>;
    login(dto: LoginDto): Promise<{
        access_token: string;
        user: {
            id: string;
            email: string;
            role: string;
        };
    }>;
    resendOtp(email: string): Promise<{
        message: string;
    }>;
    private generateOtp;
}
