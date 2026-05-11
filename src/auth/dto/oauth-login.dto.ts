import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';

export class OAuthLoginDto {
  @ApiProperty()
  @IsString()
  @MinLength(20)
  idToken!: string;
}
