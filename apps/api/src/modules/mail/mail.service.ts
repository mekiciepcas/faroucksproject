import { Injectable, Logger } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import { Resend } from 'resend';

interface SendArgs {
  to: string;
  subject: string;
  text: string;
  html?: string;
  attachments?: Array<{ filename: string; content: Buffer | string; contentType?: string }>;
}

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly provider = process.env.MAIL_PROVIDER ?? 'smtp';
  private readonly from = process.env.MAIL_FROM ?? 'Alumni 2iE <no-reply@alumni-2ie.org>';
  private resend: Resend | null = null;
  private smtp: nodemailer.Transporter | null = null;

  constructor() {
    if (this.provider === 'resend' && process.env.RESEND_API_KEY) {
      this.resend = new Resend(process.env.RESEND_API_KEY);
    } else {
      this.smtp = nodemailer.createTransport({
        host: process.env.SMTP_HOST ?? 'localhost',
        port: Number(process.env.SMTP_PORT ?? 1025),
        auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
        secure: false,
      });
    }
  }

  async send(args: SendArgs): Promise<void> {
    try {
      if (this.resend) {
        await this.resend.emails.send({
          from: this.from,
          to: args.to,
          subject: args.subject,
          text: args.text,
          html: args.html,
          attachments: args.attachments?.map((a) => ({ filename: a.filename, content: a.content as Buffer })),
        });
        return;
      }
      if (this.smtp) {
        await this.smtp.sendMail({
          from: this.from,
          to: args.to,
          subject: args.subject,
          text: args.text,
          html: args.html,
          attachments: args.attachments,
        });
      }
    } catch (err) {
      this.logger.error(`Failed to send mail to ${args.to}: ${(err as Error).message}`);
    }
  }
}
