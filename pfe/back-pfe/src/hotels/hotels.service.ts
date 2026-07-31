import { ConflictException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { CreateHotelDto } from "./dto/create-hotel.dto";
import { DatabaseService } from "src/database/database.service";

@Injectable()
export class HotelsService {
  constructor(private readonly db: DatabaseService) {}

  // 1. PUBLIC LIST
  async findAll() {
    return this.db.hotel.findMany({
      where: { hotelStatus: 'UNARCHIVED' },
      select: {
        id: true, name: true, stars: true, environment: true,
        city: true, country: true, images: true, capacity: true,
        rooms: {
          where: {
            OR: [
              { agencyId: null },
              { agency: { agencyHotels: { none: { isArchived: true } } } }
            ]
          },
          select: { pricePerNight: true },
          take: 10,
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  // 2. PUBLIC SINGLE — DEBUG VERSION
  async findOnePublic(id: number) {
    const hotel = await this.db.hotel.findUnique({
      where: { id },
      include: {
        images: { select: { id: true, order: true } },
        rooms: {
          include: { agency: { select: { id: true, name: true, email: true } } },
        },
        owner: { select: { id: true, name: true } },
      },
    });
    if (!hotel) throw new NotFoundException('Hotel not found');
    if (hotel.hotelStatus === 'ARCHIVED') throw new NotFoundException('Hotel not found');

    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('🏨 hotel.id:', hotel.id);
    console.log('🏨 hotel.name:', hotel.name);
    console.log('🏨 hotel.isArchived:', hotel.isArchived);
    console.log('🏨 hotel.hotelStatus:', hotel.hotelStatus);
    console.log('🏨 hotel.ownerId:', hotel.ownerId);
    console.log('🚪 rooms total:', hotel.rooms.length);
    console.log('🚪 rooms:', hotel.rooms.map(r => ({
      roomId: r.id, type: r.type, agencyId: r.agencyId, agencyName: r.agency?.name ?? null,
    })));

    const archivedLinks = await this.db.agencyHotel.findMany({
      where: { hotelId: id, isArchived: true },
      select: { agencyId: true },
    });

    console.log('🔒 archivedLinks found:', archivedLinks.length);
    console.log('🔒 archivedLinks:', archivedLinks);

    const archivedAgencyIds = new Set(archivedLinks.map(l => l.agencyId));

    const visibleRooms = hotel.rooms.filter(room => {
      let keep: boolean;
      if (room.agencyId === null) {
        keep = !hotel.isArchived;
      } else if (room.agencyId === hotel.ownerId) {
        keep = !hotel.isArchived;
      } else {
        keep = !archivedAgencyIds.has(room.agencyId);
      }
      console.log(`  room ${room.id} agencyId=${room.agencyId} → keep=${keep}`);
      return keep;
    });

    console.log('✅ visibleRooms after filter:', visibleRooms.length);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

    const baseUrl = process.env.BACKEND_URL || 'http://localhost:3000';
    const mappedImages = hotel.images
      .sort((a, b) => a.order - b.order)
      .map(img => `${baseUrl}/api/hotels/images/${img.id}`);

    return { ...hotel, images: mappedImages, rooms: visibleRooms };
  }

  // 3. ADMIN/AGENCY SINGLE — no filtering
  async findOne(id: number) {
    const hotel = await this.db.hotel.findUnique({
      where: { id },
      include: {
        images: { select: { id: true, order: true } },
        rooms: { include: { agency: { select: { id: true, name: true, email: true } } } },
        owner: { select: { id: true, name: true } },
      },
    });
    if (!hotel) throw new NotFoundException('Hotel not found');
    const baseUrl = process.env.BACKEND_URL || 'http://localhost:3000';
    const mappedImages = hotel.images
      .sort((a, b) => a.order - b.order)
      .map(img => `${baseUrl}/api/hotels/images/${img.id}`);
    return { ...hotel, images: mappedImages };
  }

  // 4. MY HOTELS
  async findMyHotels(agencyId: number) {
    const [owned, linked] = await Promise.all([
      this.db.hotel.findMany({
        where: { ownerId: agencyId, isArchived: false },
        select: {
          id: true, name: true, stars: true, city: true, country: true,
          environment: true, hotelStatus: true, isArchived: true, capacity: true,
          _count: { select: { rooms: true } },
          rooms: { select: { reservations: { select: { status: true } } } },
        },
      }),
      this.db.agencyHotel.findMany({
        where: { agencyId, isArchived: false },
        select: {
          hotel: {
            select: {
              id: true, name: true, stars: true, city: true, country: true,
              environment: true, hotelStatus: true, isArchived: true, capacity: true,
              _count: { select: { rooms: true } },
              rooms: { select: { reservations: { select: { status: true } } } },
            },
          },
        },
      }),
    ]);
    const linkedHotels = linked.map(l => l.hotel);
    const ownedIds = new Set(owned.map(h => h.id));
    return [...owned, ...linkedHotels.filter(h => !ownedIds.has(h.id))];
  }

  // 5. ARCHIVED
  async findArchivedHotels(agencyId: number) {
    const [owned, linked] = await Promise.all([
      this.db.hotel.findMany({
        where: { ownerId: agencyId, isArchived: true },
        select: {
          id: true, name: true, stars: true, city: true, country: true,
          address: true, environment: true, capacity: true, hotelStatus: true, isArchived: true,
        },
      }),
      this.db.agencyHotel.findMany({
        where: { agencyId, isArchived: true },
        select: {
          hotel: {
            select: {
              id: true, name: true, stars: true, city: true, country: true,
              address: true, environment: true, capacity: true, hotelStatus: true, isArchived: true,
            },
          },
        },
      }),
    ]);
    const linkedHotels = linked.map(l => l.hotel);
    const ownedIds = new Set(owned.map(h => h.id));
    return [...owned, ...linkedHotels.filter(h => !ownedIds.has(h.id))];
  }

  // 6. Available hotels to link
  async findAvailableHotels(agencyId: number) {
    const alreadyLinked = await this.db.agencyHotel.findMany({
      where: { agencyId },
      select: { hotelId: true },
    });
    const linkedIds = alreadyLinked.map(l => l.hotelId);
    return this.db.hotel.findMany({
      where: {
        isArchived: false,
        ownerId: { not: agencyId },
        id: { notIn: linkedIds.length ? linkedIds : [-1] },
      },
      select: { id: true, name: true, city: true, country: true, stars: true },
    });
  }

  // 7. Link hotel
  async linkHotel(hotelId: number, agencyId: number) {
    const hotel = await this.db.hotel.findUnique({ where: { id: hotelId }, select: { ownerId: true } });
    if (!hotel) throw new NotFoundException('Hotel not found');
    if (hotel.ownerId === agencyId) throw new ConflictException('You already own this hotel.');
    const existing = await this.db.agencyHotel.findUnique({
      where: { agencyId_hotelId: { agencyId, hotelId } },
    });
    if (existing) throw new ConflictException('This hotel is already in your portfolio.');
    return this.db.agencyHotel.create({ data: { agencyId, hotelId } });
  }

  // 8. Create
  async create(dto: CreateHotelDto, ownerId: number) {
    // ── case-insensitive duplicate check ──────────────────────────────────────
    const existing = await this.db.hotel.findFirst({
      where: {
        name: { equals: dto.name, mode: 'insensitive' },
      },
      select: { id: true, name: true },
    });
    if (existing) {
      throw new ConflictException(
        `Un hôtel nommé "${existing.name}" existe déjà.`,
      );
    }
    // ─────────────────────────────────────────────────────────────────────────
 
    try {
      return await this.db.hotel.create({
        data: {
          ...dto, ownerId,
          country: dto.country ? String(dto.country) : "Unknown",
          stars: Number(dto.stars),
          capacity: Number(dto.capacity),
        },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException(`Un hôtel nommé "${dto.name}" existe déjà à cette adresse.`);
      }
      throw error;
    }
  }
 

  // 9. Hotel + stats
  async getHotelDetails(hotelId: number) {
    const [hotel, reservations] = await Promise.all([
      this.db.hotel.findUnique({
        where: { id: hotelId },
        include: { rooms: true, owner: { select: { id: true, name: true } } },
      }),
      this.db.reservation.findMany({
        where: { room: { hotelId } },
        select: { status: true, totalPrice: true, room: { select: { agencyPercentage: true } } },
      }),
    ]);
    if (!hotel) throw new NotFoundException('Hotel not found');
    const approved = reservations.filter(r => r.status === 'APPROVED');
    const totalRevenue = approved.reduce((sum, r) => sum + (r.totalPrice * ((r.room.agencyPercentage ?? 0) / 100)), 0);
    return {
      ...hotel,
      stats: {
        totalReservations: reservations.length,
        approvedReservations: approved.length,
        pendingReservations: reservations.filter(r => r.status === 'PENDING').length,
        occupancyRate: reservations.length > 0 ? Math.round((approved.length / reservations.length) * 100) : 0,
        totalRevenue: Math.round(totalRevenue * 100) / 100,
      },
    };
  }

  // 10. Stats only — scoped to the requesting agency's rooms only
  async getHotelStats(hotelId: number, agencyId: number) {
    const reservations = await this.db.reservation.findMany({
      where: {
        room: {
          hotelId,
          agencyId, // ✅ only count reservations from this agency's rooms
        },
      },
      select: { status: true, totalPrice: true, room: { select: { agencyPercentage: true } } },
    });
    const approved = reservations.filter(r => r.status === 'APPROVED');
    const totalRevenue = approved.reduce((sum, r) => sum + (r.totalPrice * ((r.room.agencyPercentage ?? 0) / 100)), 0);
    return {
      totalReservations: reservations.length,
      approvedReservations: approved.length,
      pendingReservations: reservations.filter(r => r.status === 'PENDING').length,
      occupancyRate: reservations.length > 0 ? Math.round((approved.length / reservations.length) * 100) : 0,
      totalRevenue: Math.round(totalRevenue * 100) / 100,
    };
  }

  // 11. Update
  async update(id: number, dto: any, agencyId: number) {
    const [hotel, isLinked] = await Promise.all([
      this.db.hotel.findUnique({ where: { id }, select: { ownerId: true } }),
      this.db.agencyHotel.findUnique({ where: { agencyId_hotelId: { agencyId, hotelId: id } } }),
    ]);
    if (!hotel) throw new NotFoundException('Hotel not found');
    if (hotel.ownerId !== agencyId && !isLinked) throw new ForbiddenException('You do not have permission to update this property.');
    const { rooms, images, owner, id: _id, createdAt, updatedAt, ...updateData } = dto;
    return this.db.hotel.update({
      where: { id },
      data: {
        ...updateData,
        stars: dto.stars ? Number(dto.stars) : undefined,
        capacity: dto.capacity ? Number(dto.capacity) : undefined,
      },
    });
  }

  // 12. Remove
  async remove(id: number, agencyId: number) {
    const [hotel, link] = await Promise.all([
      this.db.hotel.findUnique({ where: { id }, select: { ownerId: true } }),
      this.db.agencyHotel.findUnique({ where: { agencyId_hotelId: { agencyId, hotelId: id } } }),
    ]);
    if (!hotel) throw new NotFoundException('Hotel not found');

    const isOwner = hotel.ownerId === agencyId;
    const isLinked = !!link;

    if (!isOwner && !isLinked) throw new ForbiddenException('You do not have access to this hotel.');

    if (isLinked && !isOwner) {
      await this.db.room.deleteMany({ where: { hotelId: id, agencyId } });
      return this.db.agencyHotel.delete({ where: { agencyId_hotelId: { agencyId, hotelId: id } } });
    }

    if (isOwner) {
      const otherLinks = await this.db.agencyHotel.count({ where: { hotelId: id } });

      if (otherLinks > 0) {
        await this.db.room.deleteMany({
          where: {
            hotelId: id,
            OR: [{ agencyId: null }, { agencyId }],
          },
        });
        return { message: 'Your rooms have been removed. Hotel remains active for other agencies.' };
      }

      return this.db.hotel.delete({ where: { id } });
    }
  }

  // 13. Archive toggle — per agency
  async toggleArchive(id: number, agencyId: number) {
    const [hotel, link] = await Promise.all([
      this.db.hotel.findUnique({
        where: { id },
        select: { ownerId: true, isArchived: true, hotelStatus: true },
      }),
      this.db.agencyHotel.findUnique({
        where: { agencyId_hotelId: { agencyId, hotelId: id } },
        select: { isArchived: true },
      }),
    ]);
    if (!hotel) throw new NotFoundException('Hotel not found');
    const isOwner = hotel.ownerId === agencyId;
    const isLinked = !!link;
    if (!isOwner && !isLinked) throw new ForbiddenException('You do not have permission to archive this hotel.');

    if (isOwner) {
      const newIsArchived = !hotel.isArchived;
      let newHotelStatus = hotel.hotelStatus;
      if (newIsArchived) {
        const activeLinks = await this.db.agencyHotel.count({ where: { hotelId: id, isArchived: false } });
        if (activeLinks === 0) newHotelStatus = 'ARCHIVED';
      } else {
        newHotelStatus = 'UNARCHIVED';
      }
      return this.db.hotel.update({
        where: { id },
        data: { isArchived: newIsArchived, hotelStatus: newHotelStatus },
      });
    } else if (link) {
      const newIsArchived = !link.isArchived;
      await this.db.agencyHotel.update({
        where: { agencyId_hotelId: { agencyId, hotelId: id } },
        data: { isArchived: newIsArchived },
      });
      if (newIsArchived && hotel.isArchived) {
        const activeLinks = await this.db.agencyHotel.count({ where: { hotelId: id, isArchived: false } });
        if (activeLinks === 0) {
          await this.db.hotel.update({ where: { id }, data: { hotelStatus: 'ARCHIVED' } });
        }
      } else if (!newIsArchived) {
        await this.db.hotel.update({ where: { id }, data: { hotelStatus: 'UNARCHIVED' } });
      }
      return { hotelId: id, agencyId, isArchived: newIsArchived };
    }
  }

  // ── IMAGE METHODS ──────────────────────────────────────────────────────────

  async uploadImages(hotelId: number, agencyId: number, files: Express.Multer.File[]) {
    const hotel = await this.db.hotel.findUnique({ where: { id: hotelId }, select: { ownerId: true } });
    if (!hotel) throw new NotFoundException('Hotel not found');
    if (hotel.ownerId !== agencyId) throw new ForbiddenException('Only the hotel owner can upload images.');
    const last = await this.db.hotelImage.findFirst({ where: { hotelId }, orderBy: { order: 'desc' }, select: { order: true } });
    const startOrder = (last?.order ?? -1) + 1;
    await this.db.hotelImage.createMany({
      data: files.map((file, i) => ({ hotelId, data: new Uint8Array(file.buffer), mimeType: file.mimetype, order: startOrder + i })),
    });
    return this.db.hotelImage.findMany({ where: { hotelId }, select: { id: true, order: true, mimeType: true }, orderBy: { order: 'asc' } });
  }

  async getImageData(imageId: number): Promise<{ data: Buffer; mimeType: string }> {
    const image = await this.db.hotelImage.findUnique({ where: { id: imageId }, select: { data: true, mimeType: true } });
    if (!image) throw new NotFoundException('Image not found');
    return { data: image.data as Buffer, mimeType: image.mimeType };
  }

  async deleteImage(imageId: number, agencyId: number) {
    const image = await this.db.hotelImage.findUnique({ where: { id: imageId }, include: { hotel: { select: { ownerId: true } } } });
    if (!image) throw new NotFoundException('Image not found');
    if (image.hotel.ownerId !== agencyId) throw new ForbiddenException('Not your hotel.');
    await this.db.hotelImage.delete({ where: { id: imageId } });
    return { deleted: imageId };
  }

  async listImages(hotelId: number) {
    return this.db.hotelImage.findMany({ where: { hotelId }, select: { id: true, order: true, mimeType: true }, orderBy: { order: 'asc' } });
  }

  async reorderImages(hotelId: number, agencyId: number, orderedIds: number[]) {
    const hotel = await this.db.hotel.findUnique({ where: { id: hotelId }, select: { ownerId: true } });
    if (!hotel) throw new NotFoundException('Hotel not found');
    if (hotel.ownerId !== agencyId) throw new ForbiddenException('Not your hotel.');
    await Promise.all(orderedIds.map((id, index) => this.db.hotelImage.update({ where: { id }, data: { order: index } })));
    return this.listImages(hotelId);
  }

  async getSupplierHotelById(id: number) {
    const hotel = await this.db.hotelCleaned.findUnique({
      where: { id },
      include: {
        rooms: {
          where: { suplier: { status: 'ACTIVE' } },
          include: { suplier: { select: { id: true, name: true, status: true } } },
        },
        suppliers: {
          where: { suplier: { status: 'ACTIVE' } },
          include: { suplier: { select: { id: true, name: true, code: true } } },
        },
      },
    });
    if (!hotel) throw new NotFoundException('Hotel not found');
    return hotel;
  }
}