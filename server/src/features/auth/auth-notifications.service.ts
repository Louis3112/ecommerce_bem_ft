import { MailService } from '@/platform/notifications/mail.service.js';
import { notifySafely } from '@/platform/notifications/notify-safely.js';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AuthNotificationsService {
  private readonly logger = new Logger(AuthNotificationsService.name);

  constructor(
    private readonly mail: MailService,
    private readonly config: ConfigService,
  ) {}

  async emailVerificationRequest(
    email: string,
    rawToken: string,
  ): Promise<void> {
    return notifySafely(this.logger, () =>
      this.sendVerification(email, rawToken),
    );
  }

  private async sendVerification(
    email: string,
    rawToken: string,
  ): Promise<void> {
    const callback = this.config.get<string>('FRONTEND_URL');

    if (!callback) {
      this.logger.warn(
        `FRONTEND_URL is unset, skipping verification mail to ${email}`,
      );
      return;
    }

    await this.mail.send({
      to: email,
      subject: 'Verifikasi email akun FT UNESA Store',
      text: [
        'Terima kasih sudah mendaftar di FT UNESA Store.',
        '',
        `Verifikasi emailmu dalam 24 jam: ${callback}/verify-email?token=${rawToken}`,
        '',
        'Tanpa verifikasi kamu tetap bisa masuk, tapi belum bisa checkout.',
      ].join('\n'),
    });
  }

  async passwordResetRequest(
    email: string,
    rawToken: string,
    ttlHours: number,
  ): Promise<void> {
    return notifySafely(this.logger, () =>
      this.sendPasswordReset(email, rawToken, ttlHours),
    );
  }

  private async sendPasswordReset(
    email: string,
    rawToken: string,
    ttlHours: number,
  ): Promise<void> {
    const callback = this.config.get<string>('FRONTEND_URL');

    if (!callback) {
      this.logger.warn(
        `FRONTEND_URL is unset, skipping reset mail to ${email}`,
      );
      return;
    }

    await this.mail.send({
      to: email,
      subject: 'Reset kata sandi akun FT UNESA Store',
      text: [
        'Ada yang meminta reset kata sandi untuk akun ini.',
        '',
        `Reset di sini dalam ${ttlHours} jam: ${callback}/reset-password?token=${rawToken}`,
        '',
        'Kalau itu bukan kamu, abaikan email ini. Tidak ada yang berubah tanpa link tersebut.',
      ].join('\n'),
    });
  }
}
