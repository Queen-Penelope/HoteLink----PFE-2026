import {
  Controller,
  Get,
  Post,
  Param,
  Query,
  Body,
  ParseIntPipe,
  BadRequestException,
} from '@nestjs/common';
import { WeatherService, HotelWeatherResponse } from './weather.service';

interface SmartSearchHotelInput {
  id: number;
  name: string;
  city: string;
  country: string;
  environment?: string;
}

interface SmartSearchDto {
  query: string;
  checkIn: string;
  checkOut: string;
  hotels: SmartSearchHotelInput[];
}

interface SmartSearchResult {
  results: { hotelId: number; reason: string }[];
  error?: string;
}

@Controller('api/hotels')
export class WeatherController {
  constructor(private readonly weatherService: WeatherService) {}

  @Get(':id/weather')
  async getHotelWeather(
    @Param('id', ParseIntPipe) id: number,
    @Query('checkIn') checkIn: string,
    @Query('checkOut') checkOut: string,
  ): Promise<HotelWeatherResponse> {
    if (!checkIn || !checkOut) {
      throw new BadRequestException('checkIn and checkOut query params are required');
    }

    if (new Date(checkOut) <= new Date(checkIn)) {
      throw new BadRequestException('checkOut must be after checkIn');
    }

    const daysFromNow = Math.ceil(
      (new Date(checkIn).getTime() - Date.now()) / (1000 * 60 * 60 * 24),
    );

    if (daysFromNow > 120) {
      throw new BadRequestException('checkIn date must be within 120 days from today');
    }

    return this.weatherService.getHotelWeather(id, checkIn, checkOut);
  }

  @Post('smart-search')
  async smartSearch(@Body() body: SmartSearchDto): Promise<SmartSearchResult> {
    const { query, checkIn, checkOut, hotels } = body;

    if (!query || !checkIn || !checkOut) {
      throw new BadRequestException('query, checkIn and checkOut are required');
    }

    if (!hotels || hotels.length === 0) {
      return { results: [] };
    }

    return this.weatherService.smartSearch(query, checkIn, checkOut, hotels);
  }
}