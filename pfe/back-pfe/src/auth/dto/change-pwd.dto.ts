// src/partners/dto/create-partner.dto.ts
import { IsString, IsNotEmpty, MinLength } from 'class-validator';

export class ChangePwdDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(8)
  oldPassword!: string;


  @IsString()
  @IsNotEmpty()
  @MinLength(8)
  newPassword!: string;
}