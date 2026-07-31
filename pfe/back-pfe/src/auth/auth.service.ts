import { BadRequestException, ConflictException, Injectable, UnauthorizedException, ForbiddenException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { DatabaseService } from 'src/database/database.service';
import { MailService } from './services/mail.service';
import { CreateUserDto } from 'src/users/dto/create-user.dto'; // Use the unified DTO
import { nanoid } from 'nanoid';

@Injectable()
export class AuthService {
  constructor(
    private readonly db: DatabaseService,
    private readonly jwtService: JwtService,
    private readonly mailService: MailService,
  ) {}

  // --- VALIDATION (Used by Login) ---
  async validateUser(input: { email: string; password: string }): Promise<any> {
    const user = await this.db.user.findUnique({ where: { email: input.email } });

    if (!user) return null;

    // Check if account is desactivated
    if (user.status === 'DESACTIVATED') {
      throw new ForbiddenException("Votre compte est désactivé. Veuillez contacter l'administration.");
    }

    const isMatch = await bcrypt.compare(input.password, user.password);
    if (isMatch) {
      const { password, ...result } = user;
      return result;
    }

    return null;
  }

  // --- LOGIN LOGIC ---
  async login(input: { email: string; password: string }) {
    const user = await this.validateUser(input);
    if (!user) {
      throw new UnauthorizedException('Email ou mot de passe incorrect');
    }

    const payload = { 
      sub: user.id, 
      email: user.email, 
      role: user.role,
      name: user.name 
    };
    
    return {
      accessToken: await this.jwtService.signAsync(payload),
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        name: user.name
      }
    };
  }

  // --- UNIFIED SIGNUP ---
  async register(dto: CreateUserDto) {
    const hashedPassword = await bcrypt.hash(dto.password, 10);
    
    // Check if email exists
    const existing = await this.db.user.findUnique({ where: { email: dto.email } });
    if (existing) throw new ConflictException('Email already in use');

    const newUser = await this.db.user.create({
      data: {
        ...dto,
        password: hashedPassword,
        phone: dto.phone ? Number(dto.phone) : null,
      },
    });

    if (newUser.role === 'AGENCY') {
      await this.mailService.sendWelcomeEmail(newUser.email, newUser.name);
    }

    return { message: 'User created successfully', id: newUser.id };
  }

  // --- PASSWORD MANAGEMENT (Now 100% cleaner) ---
  async changePwd(userId: number, oldPwd: string, newPwd: string) {
    const user = await this.db.user.findUnique({ where: { id: userId } });

    if (!user || !(await bcrypt.compare(oldPwd, user.password))) {
      throw new UnauthorizedException('Ancien mot de passe incorrect');
    }

    const hashed = await bcrypt.hash(newPwd, 10);
    await this.db.user.update({
      where: { id: userId },
      data: { password: hashed },
    });
    return { message: 'Mot de passe mis à jour' };
  }

  async forgetPwd(email: string) {
    const user = await this.db.user.findUnique({ where: { email } });
    if (!user) throw new UnauthorizedException('Utilisateur non trouvé');

    const token = nanoid(64);
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 1);

    await this.db.passwordResetToken.create({
      data: {
        email: user.email,
        token: token,
        expiresAt: expiresAt,
        //role: user.role // Keep this for legacy or tracking
      }
    });

    const resetLink = `http://localhost:5173/reset-password?token=${token}`;
    await this.mailService.sendEmail({
      recipient: user.email,
      subject: 'Réinitialisation de mot de passe',
      html: `<a href="${resetLink}">Réinitialiser mon mot de passe</a>`,
    });
    return { message: 'Vérifiez votre email' };
  }

  async resetPassword(token: string, newPassword: string) {
    const record = await this.db.passwordResetToken.findUnique({ where: { token } });
    if (!record || record.expiresAt < new Date()) throw new BadRequestException('Token invalide ou expiré');

    const hashed = await bcrypt.hash(newPassword, 10);

    await this.db.user.update({
      where: { email: record.email },
      data: { password: hashed }
    });

    await this.db.passwordResetToken.delete({ where: { token } });
    return { message: 'Mot de passe réinitialisé avec succès' };
  }
}