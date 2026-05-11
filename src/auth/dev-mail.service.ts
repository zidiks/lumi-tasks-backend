import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class DevMailService {
  private readonly logger = new Logger(DevMailService.name);

  sendEmailCode(email: string, code: string): void {
    this.logger.log(`LUMI_EMAIL_CODE email=${email} code=${code}`);
  }
}
