import {
  Controller,
  Post,
  Body,
  UseGuards,
  Get,
  Req,
  Patch,
  Param,
  ParseIntPipe,
  Request,
  Query,
} from '@nestjs/common';

import { ReservationService } from './reservation.service';
import { CreateReservationDto } from './dto/create-reservation.dto';
import { AuthGuard } from 'src/auth/guards/auth.guard';
import { DatabaseService } from 'src/database/database.service';

@Controller('api/reservations')
export class ReservationController {
  constructor(
    private readonly reservationService: ReservationService,
    private readonly db: DatabaseService, // ← add this

  ) {}

  @Post('create')
  @UseGuards(AuthGuard)
  create(@Body() dto: CreateReservationDto) {
    return this.reservationService.create(dto);
  }

  @UseGuards(AuthGuard) // if you use auth
  @Get('my-reservations')
  getMyReservations(@Req() req: any) {
    return this.reservationService.findByUser(req.user.id);
  }

  // src/reservations/reservations.controller.ts

@UseGuards(AuthGuard)
@Get('admin/manage') // Specific route for the Management Space
async getAdminManagement(@Request() req: any) {
  const userId = req.user.id || req.user.sub;
  
  // We fetch all reservations for hotels OWNED by this Admin
  return this.reservationService.findAllForAdminHotels(userId);
}

@UseGuards(AuthGuard)
@Patch(':id/approve')
async approve(@Param('id', ParseIntPipe) id: number) {
  return this.reservationService.approve(id);
}

@UseGuards(AuthGuard)
@Patch(':id/cancel')
async cancel(@Param('id', ParseIntPipe) id: number) {
  return this.reservationService.cancel(id);
}


// ─────────────────────────────────────────────────────────────────────────────
// ADD THESE ROUTES TO reservation.controller.ts  (or a new AgencyController)
// Also add:  import { Body } from '@nestjs/common'  if not already there
// ─────────────────────────────────────────────────────────────────────────────

// ── GET /api/reservations/agency ─────────────────────────────────────────────
@UseGuards(AuthGuard)
@Get('agency')
async getAgencyReservations(@Request() req: any) {
  const agencyId = req.user.id ?? req.user.sub;
  return this.reservationService.findAllForAgency(agencyId);
}

// ── GET /api/reservations/agency/stats/detailed-rates ────────────────────────
@UseGuards(AuthGuard)
@Get('agency/stats/detailed-rates')
async getDetailedRates(@Request() req: any) {
  const agencyId = req.user.id ?? req.user.sub;
  return this.reservationService.getDetailedRates(agencyId);
}

// ── PATCH /api/reservations/:id/status ───────────────────────────────────────
// Replaces the separate /approve and /cancel endpoints with a single one
// Body: { status: 'APPROVED' | 'CANCELED' }
@UseGuards(AuthGuard)
@Patch(':id/status')
async updateStatus(
  @Param('id', ParseIntPipe) id: number,
  @Body() body: { status: string },
) {
  return this.reservationService.updateStatus(id, body.status as any);
}

// reservation.controller.ts
@Get('availability')
async checkAvailability(
  @Query('roomId', ParseIntPipe) roomId: number,
  @Query('checkIn') checkIn: string,
  @Query('checkOut') checkOut: string,
) {
  const available = await this.reservationService.getAvailableCountForDates(
    roomId,
    new Date(checkIn),
    new Date(checkOut),
  );
  return { roomId, available };
}

// ─────────────────────────────────────────────────────────────────────────────
// NOTE: Your frontend calls these paths:
//   GET  /agency/reservations          → map to  GET  /api/reservations/agency
//   GET  /agency/stats/detailed-rates  → map to  GET  /api/reservations/agency/stats/detailed-rates
//   PATCH /reservations/:id/status     → map to  PATCH /api/reservations/:id/status
//
// Option A – keep paths as-is above and update the frontend api calls:
//   api.get('/reservations/agency')
//   api.get('/reservations/agency/stats/detailed-rates')
//
// Option B – create a dedicated AgencyController with @Controller('api/agency')
//   then keep the frontend paths exactly as written (/agency/reservations etc.)
// ─────────────────────────────────────────────────────────────────────────────
@UseGuards(AuthGuard)
@Get('admin/debug')
async debug(@Request() req: any) {
  const adminId = req.user.id ?? req.user.sub;

  const hotels = await this.db.hotel.findMany({
    where: { ownerId: adminId },
    select: { id: true, name: true, ownerId: true },
  });

  const rooms = await this.db.room.findMany({
    where: { hotel: { ownerId: adminId } },
    select: { id: true, type: true, agencyId: true, hotelId: true },
  });

  const reservations = await this.db.reservation.findMany({
    where: { room: { hotel: { ownerId: adminId } } },
    select: { id: true, status: true, roomId: true },
  });

  return { adminId, hotels, rooms, reservations };
}
}