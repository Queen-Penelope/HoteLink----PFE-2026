import { Injectable } from '@nestjs/common';
import { DatabaseService } from 'src/database/database.service';

@Injectable()
export class RecommendationService {
  constructor(private readonly db: DatabaseService) {}

  async getRecommendations(userId: number) {
    const reservations = await this.db.reservation.findMany({
      where: { userId },
      include: {
        room: {
          include: {
            hotel: true,
          },
        },
      },
    });

    if (!reservations.length) {
      return this.getFallbackHotels();
    }

    const profile = this.buildUserProfile(reservations);

    const topEnv = Object.entries(profile.environment)
      .sort((a, b) => b[1] - a[1])[0]?.[0];

    const visitedHotelIds = new Set(
      reservations.map(r => r.room.hotel.id)
    );

    // ✅ Include images relation here
    const hotels = await this.db.hotel.findMany({
      where: { hotelStatus: 'UNARCHIVED' },
      take: 50,
      include: {
        images: { select: { id: true, order: true } }, // Fetch image IDs
        rooms: {
          select: {
            pricePerNight: true,
          },
        },
      },
    });

    const baseUrl = process.env.BACKEND_URL || 'http://localhost:3000';

    const scored = hotels
      .map((hotel) => {
        const room = hotel.rooms?.[0];
        if (!room) return null;
        if (visitedHotelIds.has(hotel.id)) return null;

        let score = 0;

        // 🔥 STRICT ENVIRONMENT RULE
        if (hotel.environment === topEnv) {
          score += 100;
        } else {
          score -= 50;
        }

        // 💰 price similarity
        const priceDiff = Math.abs(room.pricePerNight - profile.avgPrice);
        score += Math.max(0, 100 - priceDiff);

        // ⭐ stars similarity
        const starDiff = Math.abs(hotel.stars - profile.avgStars);
        score += Math.max(0, 5 - starDiff) * 3;

        // 🖼️ MAP IMAGES TO URLS
        const imageUrls = hotel.images
          .sort((a, b) => a.order - b.order)
          .map(img => `${baseUrl}/api/hotels/images/${img.id}`);

        return {
          hotel: {
            ...hotel,
            images: imageUrls, // Overwrite with URL array
          },
          score,
          reason: this.generateReason(topEnv),
        };
      })
      .filter((item): item is any => item !== null)
      .filter(item => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);

    if (!scored.length) {
      return this.getFallbackHotels();
    }

    return scored;
  }

  private buildUserProfile(reservations: any[]) {
    const profile = {
      environment: {} as Record<string, number>,
      avgPrice: 0,
      avgStars: 0,
    };

    let totalPrice = 0;
    let totalStars = 0;

    reservations.forEach((r) => {
      const hotel = r.room.hotel;
      profile.environment[hotel.environment] =
        (profile.environment[hotel.environment] || 0) + 1;

      totalPrice += r.room.pricePerNight || 0;
      totalStars += hotel.stars || 0;
    });

    profile.avgPrice = totalPrice / reservations.length;
    profile.avgStars = totalStars / reservations.length;

    return profile;
  }

  private generateReason(topEnv: string) {
    if (!topEnv) return "Basé sur vos préférences";
    return `Basé sur vos séjours en ${topEnv.toLowerCase()}`;
  }

  private async getFallbackHotels() {
    const baseUrl = process.env.BACKEND_URL || 'http://localhost:3000';
    
    const hotels = await this.db.hotel.findMany({
      where: { hotelStatus: 'UNARCHIVED' },
      take: 5,
      include: { 
        rooms: true,
        images: { select: { id: true, order: true } } 
      },
      orderBy: { stars: 'desc' },
    });

    return hotels.map((h) => ({
      hotel: {
        ...h,
        images: h.images
          .sort((a, b) => a.order - b.order)
          .map(img => `${baseUrl}/api/hotels/images/${img.id}`)
      },
      score: 1,
      reason: "Hôtels populaires",
    }));
  }
}