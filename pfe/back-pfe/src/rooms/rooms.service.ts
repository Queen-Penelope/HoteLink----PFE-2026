import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';

import { DatabaseService } from 'src/database/database.service';
import { CreateRoomDto } from './dto/create-room.dto';

@Injectable()
export class RoomsService {
  constructor(private readonly db: DatabaseService) {}

  // =========================
  // CREATE ROOM
  // =========================
  async create(hotelId: number, dto: CreateRoomDto, userId: number) {
    return this.db.room.create({
      data: {
        ...dto,
        hotelId,
        agencyId: userId,
        discountExpires: dto.discountExpires
          ? new Date(dto.discountExpires)
          : null,
      },
    });
  }

  // =========================
  // GET ALL ROOMS OF HOTEL
  // =========================
  async findAllByHotel(hotelId: number) {
    // ✅ Refresh all room statuses before returning
    const roomIds = await this.db.room.findMany({
      where: { hotelId },
      select: { id: true },
    });

    await Promise.all(roomIds.map((r) => this.refreshStatus(r.id)));

    return this.db.room.findMany({
      where: { hotelId },
      include: {
        agency: {
          select: { id: true, name: true, email: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  // =========================
  // GET SINGLE ROOM (PRIVATE)
  // =========================
  async findOne(id: number, userId: number) {
    const room = await this.db.room.findUnique({ where: { id } });

    if (!room) throw new NotFoundException('Room not found');
    if (room.agencyId !== userId)
      throw new ForbiddenException('You cannot access this room');

    const now = new Date();
    const hasValidDiscount =
      room.discountPrice &&
      room.discountExpires &&
      room.discountExpires > now;

    return {
      ...room,
      activePrice: hasValidDiscount ? room.discountPrice : room.pricePerNight,
      isDiscounted: !!hasValidDiscount,
    };
  }

  // =========================
  // GET SINGLE ROOM (PUBLIC)
  // =========================
  async findOnePublic(id: number) {
    // ✅ Refresh status before returning
    await this.refreshStatus(id);

    const room = await this.db.room.findUnique({
      where: { id },
      include: {
        agency: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    if (!room) throw new NotFoundException('Room not found');

    const now = new Date();
    const hasValidDiscount =
      room.discountPrice &&
      room.discountExpires &&
      room.discountExpires > now;

    return {
      ...room,
      activePrice: hasValidDiscount ? room.discountPrice : room.pricePerNight,
      isDiscounted: !!hasValidDiscount,
    };
  }

  // =========================
  // UPDATE ROOM
  // =========================
  async update(id: number, dto: any, userId: number) {
    const room = await this.db.room.findUnique({ where: { id } });

    if (!room) throw new NotFoundException('Room not found');
    if (room.agencyId !== userId)
      throw new ForbiddenException('You cannot edit this room');

    const {
      id: _id,
      hotelId: _hotelId,
      agencyId: _agencyId,
      createdAt: _createdAt,
      updatedAt: _updatedAt,
      images: _images,
      activePrice: _activePrice,
      isDiscounted: _isDiscounted,
      agency: _agency,
      reservations: _reservations,
      ...cleanData
    } = dto;

    return this.db.room.update({
      where: { id: Number(id) },
      data: {
        ...cleanData,

        pricePerNight:
          cleanData.pricePerNight !== undefined
            ? parseFloat(cleanData.pricePerNight)
            : room.pricePerNight,

        capacity:
          cleanData.capacity !== undefined
            ? parseInt(cleanData.capacity)
            : room.capacity,

        count:
          cleanData.count !== undefined
            ? parseInt(cleanData.count)
            : room.count,

        agencyPercentage:
          cleanData.agencyPercentage !== undefined
            ? parseFloat(cleanData.agencyPercentage)
            : room.agencyPercentage,

        discountPrice:
          cleanData.discountPrice !== undefined &&
          cleanData.discountPrice !== null &&
          cleanData.discountPrice !== ''
            ? parseFloat(cleanData.discountPrice)
            : null,

        discountExpires: cleanData.discountExpires
          ? new Date(cleanData.discountExpires)
          : null,
      },
    });
  }

  // =========================
  // DELETE ROOM
  // =========================
  async remove(id: number, userId: number) {
    const room = await this.db.room.findUnique({ where: { id } });

    if (!room) throw new NotFoundException('Room not found');
    if (room.agencyId !== userId)
      throw new ForbiddenException('You cannot delete this room');

    return this.db.room.delete({ where: { id } });
  }

  // =========================
  // REFRESH ROOM STATUS
  // =========================
  async refreshStatus(roomId: number) {
    const room = await this.db.room.findUnique({ where: { id: roomId } });
    if (!room) return;

    const now = new Date();
    const overlappingCount = await this.db.reservation.count({
      where: {
        roomId,
        status: { in: ['PENDING', 'APPROVED'] },
        AND: [{ checkIn: { lte: now } }, { checkOut: { gte: now } }],
      },
    });

    await this.db.room.update({
      where: { id: roomId },
      data: { status: overlappingCount >= room.count ? 'Occupied' : 'Available' },
    });
  }

  // =========================
  // FIX OLD ROOMS
  // =========================
  async fixOldRooms(userId: number) {
    return this.db.room.updateMany({
      where: { agencyId: null },
      data: { agencyId: userId },
    });
  }

  // =========================
  // GET ONLY MY ROOMS
  // =========================
  async findMyRoomsByHotel(hotelId: number, userId: number) {
    return this.db.room.findMany({
      where: { hotelId, agencyId: userId },
      include: {
        agency: {
          select: { id: true, name: true, email: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  
}