import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  Res,
  UseGuards,
  UsePipes,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiTags } from '@nestjs/swagger';
import {
  LoginDtoSchema,
  PasswordResetConfirmSchema,
  PasswordResetRequestSchema,
  RegisterDtoSchema,
  TwoFactorSetupSchema,
  VerifyEmailSchema,
} from '@alumni/types';
import type {
  LoginDto,
  PasswordResetConfirm,
  PasswordResetRequest,
  RegisterDto,
  TwoFactorSetup,
  VerifyEmail,
} from '@alumni/types';
import type { Request, Response } from 'express';

import { getPublicWebUrl } from '../../config/public-url';

import { AllowLimitedAccount } from '../../common/decorators/allow-limited-account.decorator';
import { CurrentUser, type RequestUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { AuthService, type OAuthLoginResult } from './auth.service';

function oauthRedirectBase(res: Response, base: string, result: OAuthLoginResult) {
  if (!result.success) {
    const q = result.code === 'AWAITING_APPROVAL' ? 'pendingOAuth=1' : 'suspendedOAuth=1';
    return res.redirect(`${base}/auth/sign-in?${q}`);
  }
  res.cookie('refresh_token', result.refreshToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/auth',
    maxAge: 30 * 24 * 60 * 60 * 1000,
  });
  return res.redirect(`${base}/auth/callback?token=${result.accessToken}`);
}

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Post('register')
  @UsePipes(new ZodValidationPipe(RegisterDtoSchema))
  register(@Body() dto: RegisterDto) {
    return this.auth.register(dto);
  }

  @Public()
  @Post('login')
  @HttpCode(200)
  @UsePipes(new ZodValidationPipe(LoginDtoSchema))
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) res: Response) {
    const result = await this.auth.login(dto.email, dto.password, dto.twoFactorCode);
    res.cookie('refresh_token', result.refreshToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/auth',
      maxAge: 30 * 24 * 60 * 60 * 1000,
    });
    return { accessToken: result.accessToken, user: result.user };
  }

  @Public()
  @Post('refresh')
  @HttpCode(200)
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const token =
      (req.cookies?.refresh_token as string) ??
      (req.body as { refreshToken?: string }).refreshToken;
    if (!token) return { error: 'no token' };
    const result = await this.auth.refresh(token);
    res.cookie('refresh_token', result.refreshToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/auth',
      maxAge: 30 * 24 * 60 * 60 * 1000,
    });
    return { accessToken: result.accessToken, user: result.user };
  }

  @AllowLimitedAccount()
  @Post('logout')
  @HttpCode(204)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    await this.auth.logout(req.cookies?.refresh_token as string | undefined);
    res.clearCookie('refresh_token', { path: '/auth' });
  }

  @Public()
  @Post('verify-email')
  @UsePipes(new ZodValidationPipe(VerifyEmailSchema))
  verify(@Body() dto: VerifyEmail) {
    return this.auth.verifyEmail(dto.token);
  }

  @Public()
  @Post('password-reset/request')
  @UsePipes(new ZodValidationPipe(PasswordResetRequestSchema))
  requestReset(@Body() dto: PasswordResetRequest) {
    return this.auth.requestPasswordReset(dto.email);
  }

  @Public()
  @Post('password-reset/confirm')
  @UsePipes(new ZodValidationPipe(PasswordResetConfirmSchema))
  confirmReset(@Body() dto: PasswordResetConfirm) {
    return this.auth.confirmPasswordReset(dto.token, dto.newPassword);
  }

  // OAuth - Google
  @Public()
  @Get('oauth/google')
  @UseGuards(AuthGuard('google'))
  googleAuth() {
    /* redirect handled by passport */
  }

  @Public()
  @Get('oauth/google/callback')
  @UseGuards(AuthGuard('google'))
  async googleCallback(@Req() req: Request, @Res() res: Response) {
    const base = getPublicWebUrl();
    return oauthRedirectBase(res, base, req.user as OAuthLoginResult);
  }

  // OAuth - LinkedIn
  @Public()
  @Get('oauth/linkedin')
  @UseGuards(AuthGuard('linkedin'))
  linkedinAuth() {
    /* redirect handled by passport */
  }

  @Public()
  @Get('oauth/linkedin/callback')
  @UseGuards(AuthGuard('linkedin'))
  async linkedinCallback(@Req() req: Request, @Res() res: Response) {
    const base = getPublicWebUrl();
    return oauthRedirectBase(res, base, req.user as OAuthLoginResult);
  }

  // 2FA
  @Post('2fa/begin')
  beginTwoFactor(@CurrentUser() user: RequestUser) {
    return this.auth.beginTwoFactor(user.id, user.email);
  }

  @Post('2fa/confirm')
  @UsePipes(new ZodValidationPipe(TwoFactorSetupSchema))
  confirmTwoFactor(@CurrentUser() user: RequestUser, @Body() dto: TwoFactorSetup) {
    return this.auth.confirmTwoFactor(user.id, dto.code);
  }
}
