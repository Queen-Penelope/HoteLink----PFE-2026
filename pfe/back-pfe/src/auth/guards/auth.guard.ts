import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";

@Injectable()
export class AuthGuard implements CanActivate {
    constructor(private jwtService: JwtService) { }

    async canActivate(context: ExecutionContext) {
        const request = context.switchToHttp().getRequest();
        const token = request.cookies?.jwt || request.headers.authorization?.split(' ')[1];

        if (!token) throw new UnauthorizedException('Token manquant');

        try {
            const payload = await this.jwtService.verifyAsync(token);

            // Use || to handle both 'sub' and 'id' just in case
            request.user = {
                id: payload.id || payload.sub,
                email: payload.email,
                role: payload.role,
                name: payload.name
            };

            return true;
        } catch (error) {
            // Log the error to your console so you can see WHY it failed (expired? wrong secret?)
            console.error('JWT Verification Error:', error);
            throw new UnauthorizedException('Session expirée ou invalide');
        }
    }
}