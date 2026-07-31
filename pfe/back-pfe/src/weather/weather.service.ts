import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { DatabaseService } from 'src/database/database.service';

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface DailyForecast {
  time: string[];
  temperature_2m_max: number[];
  temperature_2m_min: number[];
  precipitation_probability_max: number[];
  weathercode: number[];
}

export interface HotelWeatherResponse {
  city: string;
  country: string;
  forecast: DailyForecast | null;
  outOfRange?: boolean;
}

@Injectable()
export class WeatherService {
  constructor(
    private readonly httpService: HttpService,
    private readonly db: DatabaseService,
  ) {}

  async getHotelWeather(
    hotelId: number,
    checkIn: string,
    checkOut: string,
  ): Promise<HotelWeatherResponse> {
    const hotel = await this.db.hotel.findUnique({
      where: { id: hotelId },
    });

    if (!hotel) {
      throw new HttpException('Hotel not found', HttpStatus.NOT_FOUND);
    }

    let { latitude, longitude } = hotel;

    if (!latitude || !longitude) {
      const coords = await this.getCoordinates(hotel.city, hotel.country);
      latitude = coords.latitude;
      longitude = coords.longitude;
    }

    const result = await this.getForecast(latitude, longitude, checkIn, checkOut);

    return {
      city: hotel.city,
      country: hotel.country,
      forecast: result.forecast,
      outOfRange: result.outOfRange,
    };
  }

  private async getCoordinates(city: string, country: string): Promise<Coordinates> {
    const { data } = await firstValueFrom(
      this.httpService.get('https://geocoding-api.open-meteo.com/v1/search', {
        params: { name: city, count: 1, country },
      }),
    );

    if (!data.results?.length) {
      throw new HttpException('Location not found', HttpStatus.NOT_FOUND);
    }

    const { latitude, longitude } = data.results[0];
    return { latitude, longitude };
  }

  private async getForecast(
    latitude: number,
    longitude: number,
    checkIn: string,
    checkOut: string,
  ): Promise<{ forecast: DailyForecast | null; outOfRange: boolean }> {
    try {
      const { data } = await firstValueFrom(
        this.httpService.get('https://api.open-meteo.com/v1/forecast', {
          params: {
            latitude,
            longitude,
            daily: 'temperature_2m_max,temperature_2m_min,precipitation_probability_max,weathercode',
            timezone: 'auto',
            start_date: checkIn,
            end_date: checkOut,
          },
        }),
      );
      return { forecast: data.daily, outOfRange: false };
    } catch (err: any) {
      const reason = err.response?.data?.reason ?? '';
      if (typeof reason === 'string' && reason.includes('out of allowed range')) {
        return { forecast: null, outOfRange: true };
      }
      throw err;
    }
  }

  async smartSearch(
  query: string,
  checkIn: string,
  checkOut: string,
  hotels: { id: number; name: string; city: string; country: string; environment?: string }[],
): Promise<{ results: { hotelId: number; reason: string }[]; error?: string }> {
  try {
    // Filter out hotels missing city or country to prevent Flask KeyError
    const validHotels = hotels.filter(h => h.city && h.country);

    const { data } = await firstValueFrom(
      this.httpService.post('http://localhost:5000/smart-search', {
        query,
        checkIn,
        checkOut,
        hotels: validHotels,
      }),
    );
    return data;
  } catch (err: any) {
    console.error('Smart search error:', err.response?.data || err.message);
    return { results: [], error: 'Smart search unavailable' };
  }
}
}