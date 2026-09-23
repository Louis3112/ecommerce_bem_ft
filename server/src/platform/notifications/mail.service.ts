import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Transporter } from 'nodemailer';
import { createTransport } from 'nodemailer';

export interface MailMessage {
  to: string;
  subject: string;
  text: string;
}

/**
 * Sends plain text mail through SMTP, and quietly does nothing when SMTP is not
 * configured, which is the case on a fresh clone. Every failure is logged rather
 * than thrown: an order must not fail because a mail server is unreachable.
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: Transporter | null;
  private readonly from: string;

  constructor(config: ConfigService) {
    this.from =
      config.get<string>('MAIL_FROM') ?? 'FT UNESA Store <no-reply@localhost>';

    const host = config.get<string>('SMTP_HOST');
    const port = config.get<number>('SMTP_PORT') ?? 1025;
    const user = config.get<string>('SMTP_USER');
    const password = config.get<string>('SMTP_PASSWORD');
    const secure = config.get<boolean>('SMTP_SECURE') ?? false;

    this.transporter =
      host === undefined || host === ''
        ? null
        : createTransport({
            host,
            port,
            secure,
            ...(user !== undefined && password !== undefined
              ? { auth: { user, pass: password } }
              : {}),
          });
  }

  async send(message: MailMessage): Promise<void> {
    if (!this.transporter) {
      this.logger.log(
        `SMTP is not configured, skipping "${message.subject}" to ${message.to}`,
      );
      return;
    }

    try {
      await this.transporter.sendMail({ from: this.from, ...message });
      this.logger.log(`Sent "${message.subject}" to ${message.to}`);
    } catch (error) {
      this.logger.error(
        `Could not send "${message.subject}" to ${message.to}: ${(error as Error).message}`,
      );
    }
  }
}
