import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Request,
  ParseIntPipe,
} from '@nestjs/common';

import { RoomsService } from './rooms.service';
import { CreateRoomDto } from './dto/create-room.dto';
import { AuthGuard } from 'src/auth/guards/auth.guard';

@Controller('api/hotels/:hotelId/rooms')
export class RoomsController {
  constructor(private readonly roomsService: RoomsService) {}

  // =========================
  // PUBLIC - ALL ROOMS
  // =========================
  @Get()
  findAll(@Param('hotelId', ParseIntPipe) hotelId: number) {
    return this.roomsService.findAllByHotel(hotelId);
  }

  // =========================
  // PRIVATE - ONLY MY ROOMS
  // =========================
  @UseGuards(AuthGuard)
  @Get('my/rooms')
  findMyRooms(
    @Param('hotelId', ParseIntPipe) hotelId: number,
    @Request() req: any,
  ) {
    const userId = req.user.id || req.user.sub;
    return this.roomsService.findMyRoomsByHotel(hotelId, userId);
  }

  // =========================
  // PUBLIC - SINGLE ROOM
  // =========================
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.roomsService.findOnePublic(id);
  }

  // =========================
  // CREATE ROOM
  // =========================
  @UseGuards(AuthGuard)
  @Post('add-rooms')
  create(
    @Param('hotelId', ParseIntPipe) hotelId: number,
    @Body() dto: CreateRoomDto,
    @Request() req: any,
  ) {
    const userId = req.user.id || req.user.sub;
    return this.roomsService.create(hotelId, dto, userId);
  }

  // =========================
  // FIX OLD ROOMS - RUN ONCE THEN REMOVE
  // =========================
  @UseGuards(AuthGuard)
  @Patch('fix/old-rooms')
  fixOldRooms(@Request() req: any) {
    const userId = req.user.id || req.user.sub;
    return this.roomsService.fixOldRooms(userId);
  }

  // =========================
  // UPDATE ROOM - OWNER ONLY
  // =========================
  @UseGuards(AuthGuard)
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: any,   // 'any' so nothing is stripped by class-transformer
    @Request() req: any,
  ) {
    const userId = req.user.id || req.user.sub;
    return this.roomsService.update(id, dto, userId);
  }

  // =========================
  // DELETE ROOM - OWNER ONLY
  // =========================
  @UseGuards(AuthGuard)
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number, @Request() req: any) {
    const userId = req.user.id || req.user.sub;
    return this.roomsService.remove(id, userId);
  }
}