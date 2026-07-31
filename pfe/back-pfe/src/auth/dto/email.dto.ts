import { IsEmail, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class EmailDto {
  @IsEmail({},{each: true})
  @IsNotEmpty()
  recipient!: string;

  @IsString()
  subject?: string;

   @IsString()
   html?: string;

   @IsOptional()
   @IsString()
   text?: string;

}