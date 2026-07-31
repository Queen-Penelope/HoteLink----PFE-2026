// src/auth/dto/forget-pwd.dto.ts
import { IsEmail, IsNotEmpty } from 'class-validator';

export class ForgetPwdDto {
  @IsEmail()
  @IsNotEmpty()
  email!: string;
}