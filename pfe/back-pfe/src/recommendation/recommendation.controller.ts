import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { RecommendationService } from './recommendation.service';
import { AuthGuard } from 'src/auth/guards/auth.guard';
// import your auth guard

@Controller('api/recommendations')
export class RecommendationController {
  constructor(private readonly recommendationService: RecommendationService) {}

  @UseGuards(AuthGuard)
  @Get()
  async getMyRecommendations(@Req() req: any) {
    const userId = req.user.id; // comes from JWT
    return this.recommendationService.getRecommendations(userId);
  }
}