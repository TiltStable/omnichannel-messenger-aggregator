import { IsEmail, IsString, MinLength, IsEnum, IsOptional, IsBoolean } from 'class-validator';
import { Transform } from 'class-transformer';

export class LoginDto {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(4)
  password!: string;
}

export class CreateUserDto {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(4)
  password!: string;

  @IsString()
  fullName!: string;

  @IsEnum(['ADMIN', 'OPERATOR'])
  @IsOptional()
  role?: 'ADMIN' | 'OPERATOR';
}

export class UpdateUserDto {
  @IsEmail()
  @IsOptional()
  email?: string;

  @IsString()
  @MinLength(4)
  @IsOptional()
  password?: string;

  @IsString()
  @IsOptional()
  fullName?: string;

  @IsEnum(['ADMIN', 'OPERATOR'])
  @IsOptional()
  role?: 'ADMIN' | 'OPERATOR';

  @IsBoolean()
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  isActive?: boolean;
}

export class ChangePasswordDto {
  @IsString()
  @MinLength(4)
  newPassword!: string;
}

// Структура ответа при логине
export class AuthResult {
  accessToken!: string;
  refreshToken!: string;
  user!: {
    id: number;
    email: string;
    fullName: string;
    role: string;
  };
}
