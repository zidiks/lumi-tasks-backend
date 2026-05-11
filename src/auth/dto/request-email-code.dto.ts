import { ApiProperty } from '@nestjs/swagger';
import { IsEmail } from 'class-validator';

export class RequestEmailCodeDto {
  @ApiProperty({ example: 'max@lumi.app' })
  @IsEmail()
  email!: string;
}
