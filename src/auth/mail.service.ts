import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private transporter: nodemailer.Transporter;

  constructor(private readonly config: ConfigService) {
    this.transporter = nodemailer.createTransport({
      host: config.get('MAIL_HOST', 'smtp.gmail.com'),
      port: config.get<number>('MAIL_PORT', 587),
      secure: false,
      auth: {
        user: config.get('MAIL_USER'),
        pass: config.get('MAIL_PASS'),
      },
    });
  }

  async sendOtp(email: string, otp: string): Promise<void> {
    try {
      await this.transporter.sendMail({
        from: this.config.get('MAIL_FROM', 'FX Trading App <noreply@fxapp.com>'),
        to: email,
        subject: 'Verify Your FX Trading Account',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #2563eb;">FX Trading App</h2>
            <p>Welcome! Please verify your email with the OTP below:</p>
            <div style="background: #f3f4f6; padding: 20px; text-align: center; border-radius: 8px; margin: 20px 0;">
              <h1 style="letter-spacing: 8px; color: #1d4ed8; font-size: 36px;">${otp}</h1>
            </div>
            <p style="color: #6b7280;">This OTP expires in <strong>15 minutes</strong>.</p>
            <p style="color: #ef4444;">If you did not register, please ignore this email.</p>
          </div>
        `,
      });
    } catch (error) {
      this.logger.error(`Failed to send OTP to ${email}: ${error.message}`);
      // Don't throw — log the error and allow registration to proceed
      // In dev, you can log the OTP directly
      this.logger.debug(`OTP for ${email}: ${otp}`);
    }
  }
}
