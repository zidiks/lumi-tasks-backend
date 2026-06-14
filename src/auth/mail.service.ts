import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';
import { renderEmailCodeTemplate } from './templates/email-code.template';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly resend?: Resend;

  constructor(private readonly config: ConfigService) {
    const apiKey = this.config.get<string>('RESEND_API_KEY');
    if (apiKey) {
      this.resend = new Resend(apiKey);
    }
  }

  async sendEmailCode(email: string, code: string): Promise<void> {
    // Dev fallback: no Resend key configured, log the code so local flows work.
    if (!this.resend) {
      this.logger.log(`ARQE_EMAIL_CODE email=${email} code=${code}`);
      return;
    }

    const from =
      this.config.get<string>('MAIL_FROM') ?? 'Arqe <onboarding@resend.dev>';
    const { html, text } = renderEmailCodeTemplate(code);

    const { data, error } = await this.resend.emails.send(
      {
        from,
        to: [email],
        subject: `${code} is your Arqe verification code`,
        html,
        text,
        tags: [{ name: 'category', value: 'auth_email_code' }],
      },
      { idempotencyKey: `email-code/${email}/${code}` },
    );

    if (error) {
      this.logger.error(
        `Failed to send email code to ${email}: ${error.message}`,
      );
      return;
    }

    this.logger.log(
      `Sent email code to ${email} (id=${data?.id ?? 'unknown'})`,
    );
  }
}
