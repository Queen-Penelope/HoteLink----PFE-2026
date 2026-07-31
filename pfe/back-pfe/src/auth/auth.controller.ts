import { Controller, Post, Body, HttpCode, HttpStatus, Res, UseGuards, Req, Put, Request } from '@nestjs/common';
import { AuthService } from './auth.service';
import type { Response } from 'express';
import { AuthGuard } from './guards/auth.guard';
import { ChangePwdDto } from './dto/change-pwd.dto';
import { ForgetPwdDto } from './dto/forget-pwd.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { CreateUserDto } from 'src/users/dto/create-user.dto';

@Controller('api/auth')
export class AuthController {
  constructor(private readonly authService: AuthService) { }

  @Post('register')
  async register(@Body() dto: CreateUserDto) {
    return this.authService.register(dto);
  }

  @HttpCode(HttpStatus.OK)
  @Post('login')
  async login(@Body() input: any, @Res({ passthrough: true }) res: Response) {
    const authResult = await this.authService.login(input);

    res.cookie('jwt', authResult.accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: 24 * 60 * 60 * 1000,
      sameSite: 'lax',
    });

    return authResult;
  }

  @UseGuards(AuthGuard)
  @Put('change-pwd')
  async changePwd(@Body() dto: ChangePwdDto, @Request() req) {
    return this.authService.changePwd(req.user.id, dto.oldPassword, dto.newPassword);
  }

  @Post('forget-pwd')
  async forgetPwd(@Body() dto: ForgetPwdDto) {
    return this.authService.forgetPwd(dto.email);
  }

  @Post('reset-password')
  async resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(dto.token, dto.newPassword);
  }

  @Post('logout')
  async logout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie('jwt');
    return { message: 'Déconnexion réussie' };
  }
}