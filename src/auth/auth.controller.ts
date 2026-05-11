import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { CurrentUser } from '../common/current-user.decorator';
import type { AuthenticatedUser } from '../common/current-user.decorator';
import { UserResponseDto } from '../users/dto/user-response.dto';
import { AuthService } from './auth.service';
import { AuthResponseDto } from './dto/auth-response.dto';
import { LogoutDto } from './dto/logout.dto';
import { OAuthLoginDto } from './dto/oauth-login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { RequestEmailCodeDto } from './dto/request-email-code.dto';
import { VerifyEmailCodeDto } from './dto/verify-email-code.dto';
import { JwtAuthGuard } from './jwt-auth.guard';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('email/code')
  @ApiOkResponse({ schema: { example: { ok: true } } })
  requestEmailCode(@Body() dto: RequestEmailCodeDto): Promise<{ ok: true }> {
    return this.auth.requestEmailCode(dto.email);
  }

  @Post('email/verify')
  @ApiOkResponse({ type: AuthResponseDto })
  @ApiUnauthorizedResponse()
  verifyEmailCode(@Body() dto: VerifyEmailCodeDto): Promise<AuthResponseDto> {
    return this.auth.verifyEmailCode(dto.email, dto.code);
  }

  @Post('google')
  @ApiOkResponse({ type: AuthResponseDto })
  google(@Body() dto: OAuthLoginDto): Promise<AuthResponseDto> {
    return this.auth.loginWithGoogle(dto.idToken);
  }

  @Post('apple')
  @ApiOkResponse({ type: AuthResponseDto })
  apple(@Body() dto: OAuthLoginDto): Promise<AuthResponseDto> {
    return this.auth.loginWithApple(dto.idToken);
  }

  @Post('refresh')
  @ApiOkResponse({ type: AuthResponseDto })
  refresh(@Body() dto: RefreshTokenDto): Promise<AuthResponseDto> {
    return this.auth.refresh(dto.refreshToken);
  }

  @Post('logout')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOkResponse({ schema: { example: { ok: true } } })
  logout(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: LogoutDto,
  ): Promise<{ ok: true }> {
    return this.auth.logout(user.userId, user.sessionId, dto.refreshToken);
  }

  @Get('me')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOkResponse({ type: UserResponseDto })
  me(@CurrentUser() user: AuthenticatedUser): Promise<UserResponseDto> {
    return this.auth.me(user.userId);
  }
}
