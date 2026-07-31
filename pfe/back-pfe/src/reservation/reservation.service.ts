import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from 'src/database/database.service';
import { StripeService } from '../stripe/stripe.service';
import { PaymentStatus, ReservationStatus, PaymentMethod } from '@prisma/client';
import { MailService } from 'src/auth/services/mail.service';
import { RoomsService } from 'src/rooms/rooms.service';

@Injectable()
export class ReservationService {
  constructor(
    private readonly db: DatabaseService,
    private readonly stripeService: StripeService,
    private readonly mailService: MailService,
    private readonly roomsService: RoomsService,
  ) {}

  // ─────────────────────────────────────────────────────────────────────
  // HELPER — admin's net cut from a single reservation
  //
  //  Admin room  (agencyId = null OR agency.role = 'ADMIN'):
  //    adminProfit = totalPrice × agencyPercentage / 100
  //
  //  Agency room (agencyId set, role = 'AGENCY'):
  //    agencyGross = totalPrice × agencyPercentage / 100
  //    adminProfit = agencyGross × platformFeePercent / 100
  //
  //  Counted for ALL APPROVED reservations regardless of paymentStatus.
  //  CANCELED reservations are never counted.
  // ─────────────────────────────────────────────────────────────────────
  private calcAdminRevenue(
    totalPrice:         number,
    agencyId:           number | null,
    agencyPercentage:   number | null,
    platformFeePercent: number | null,
    agencyRole?:        string | null,
  ): number {
    const agencyPct   = agencyPercentage   ?? 0;
    const platformPct = platformFeePercent ?? 0;
    const isAdminRoom = !agencyId || agencyRole === 'ADMIN';

    if (isAdminRoom) {
      return totalPrice * (agencyPct / 100);
    } else {
      const agencyGross = totalPrice * (agencyPct / 100);
      return agencyGross * (platformPct / 100);
    }
  }

  // ─────────────────────────────────────────────────────────────────────

  private getActivePrice(room: any): number {
    const now = new Date();
    const hasDiscount =
      room.discountPrice &&
      room.discountExpires &&
      new Date(room.discountExpires) > now;
    return hasDiscount ? room.discountPrice : room.pricePerNight;
  }

  async create(dto: any) {
    const room = await this.db.room.findUnique({ where: { id: dto.roomId } });
    if (!room) throw new NotFoundException('Room not found');

    const checkIn  = new Date(dto.checkIn);
    const checkOut = new Date(dto.checkOut);

    const nights = Math.max(
      1,
      Math.ceil((checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24)),
    );

    const pricePerNight = this.getActivePrice(room);
    const totalPrice    = pricePerNight * nights;

    const overlappingCount = await this.db.reservation.count({
      where: {
        roomId: dto.roomId,
        status: { in: [ReservationStatus.PENDING, ReservationStatus.APPROVED] },
        AND: [
          { checkIn:  { lt: checkOut } },
          { checkOut: { gt: checkIn  } },
        ],
      },
    });

    if (overlappingCount >= room.count) {
      throw new BadRequestException(
        `No rooms available for the selected dates (${overlappingCount}/${room.count} booked)`,
      );
    }

    const reservation = await this.db.reservation.create({
      data: {
        userId:        dto.userId,
        roomId:        dto.roomId,
        checkIn,
        checkOut,
        totalPrice,
        paymentMethod: dto.paymentMethod,
        paymentStatus: PaymentStatus.PENDING,
        status:        ReservationStatus.PENDING,
      },
    });

    await this.roomsService.refreshStatus(dto.roomId);

    if (dto.paymentMethod === PaymentMethod.ONLINE) {
      const session = await this.stripeService.create(reservation.id);
      return {
        message:      'Redirect to Stripe',
        reservation,
        checkoutUrl:  session.url,
        pricePerNight,
        nights,
        totalPrice,
      };
    }

    return {
      message:      'Reservation created (pending approval)',
      reservation,
      pricePerNight,
      nights,
      totalPrice,
    };
  }

  async approve(reservationId: number) {
    return this.db.reservation.update({
      where:   { id: reservationId },
      data:    { status: ReservationStatus.APPROVED },
      include: { user: true, room: true },
    });
  }

  async markAsPaid(reservationId: number) {
    const reservation = await this.db.reservation.update({
      where:   { id: reservationId },
      data: {
        paymentStatus: PaymentStatus.PAID,
        status:        ReservationStatus.APPROVED,
      },
      include: { user: true, room: true },
    });

    await this.mailService.sendReservationApproved(
      reservation.user.email,
      reservation,
    );

    return reservation;
  }

  // ─────────────────────────────────────────────────────────────────────
  // CANCEL
  //  - If already PAID  → keep paymentStatus as PAID (revenue unaffected)
  //  - If PENDING/other → set paymentStatus to FAILED (revenue excluded)
  // ─────────────────────────────────────────────────────────────────────
  async cancel(reservationId: number) {
    const existing = await this.db.reservation.findUnique({
      where:  { id: reservationId },
      select: { paymentStatus: true },
    });

    if (!existing) throw new NotFoundException('Reservation not found');

    return this.db.reservation.update({
      where: { id: reservationId },
      data: {
        status: ReservationStatus.CANCELED,
        // Preserve PAID status so past revenue is not affected;
        // only unpaid cancellations are marked FAILED
        ...(existing.paymentStatus !== PaymentStatus.PAID && {
          paymentStatus: PaymentStatus.FAILED,
        }),
      },
    });
  }

  async findByUser(userId: number) {
    return this.db.reservation.findMany({
      where:   { userId },
      include: {
        room: {
          include: {
            hotel: {
              include: {
                owner: {
                  select: { name: true, email: true, phone: true },
                },
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findAllForAdminHotels(adminId: number) {
    const reservations = await this.db.reservation.findMany({
      where: {
        room: {
          OR: [
            { agencyId: null },
            { agency: { role: 'ADMIN' } },
          ],
        },
      },
      include: {
        user: { select: { name: true, email: true, role: true } },
        room: {
          select: {
            agencyId:         true,
            agencyPercentage: true,
            hotel:  { select: { name: true } },
            agency: {
              select: {
                role:     true,
                contract: { select: { platformFeePercent: true } },
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const [directBookings, agencyBookings] = await Promise.all([
      this.db.reservation.count({
        where: {
          room:   { OR: [{ agencyId: null }, { agency: { role: 'ADMIN' } }] },
          status: { not: ReservationStatus.CANCELED },
        },
      }),
      this.db.reservation.count({
        where: {
          room:   { agency: { role: 'AGENCY' } },
          status: { not: ReservationStatus.CANCELED },
        },
      }),
    ]);

    // ── Revenue: all APPROVED reservations (paid or not), never CANCELED ──
    const allApproved = await this.db.reservation.findMany({
      where: {
        status: ReservationStatus.APPROVED, // CANCELED excluded automatically
      },
      select: {
        totalPrice: true,
        room: {
          select: {
            agencyId:         true,
            agencyPercentage: true,
            agency: {
              select: {
                role:     true,
                contract: { select: { platformFeePercent: true } },
              },
            },
          },
        },
      },
    });

    const totalRevenue = allApproved.reduce((sum, r) => {
      return sum + this.calcAdminRevenue(
        r.totalPrice,
        r.room.agencyId,
        r.room.agencyPercentage,
        r.room.agency?.contract?.platformFeePercent ?? null,
        r.room.agency?.role ?? null,
      );
    }, 0);

    const stats = {
      pendingCount:  reservations.filter((r) => r.status === ReservationStatus.PENDING).length,
      approvedCount: reservations.filter((r) => r.status === ReservationStatus.APPROVED).length,
      canceledCount: reservations.filter((r) => r.status === ReservationStatus.CANCELED).length,
      directBookings,
      agencyBookings,
      totalRevenue: Math.round(totalRevenue * 100) / 100,
    };

    return { reservations, stats };
  }

  async findAllForAgency(agencyId: number) {
    return this.db.reservation.findMany({
      where:   { room: { agencyId } },
      include: {
        user: {
          select: { id: true, name: true, email: true, role: true },
        },
        room: {
          include: {
            hotel: {
              select: { id: true, name: true, city: true, address: true },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getDetailedRates(agencyId: number) {
    const reservations = await this.db.reservation.findMany({
      where: {
        room:   { agencyId },
        status: { not: ReservationStatus.CANCELED },
      },
      include: {
        room: {
          include: {
            hotel: { select: { id: true, name: true } },
          },
        },
      },
    });

    const hotelMap: Record<string, {
      id:         number;
      name:       string;
      total:      number;
      approved:   number;
      revenue:    number;
      roomCounts: Record<string, number>;
    }> = {};

    for (const r of reservations) {
      const hotel    = r.room.hotel;
      const key      = String(hotel.id);
      const roomType = r.room.type ?? 'Standard';

      if (!hotelMap[key]) {
        hotelMap[key] = { id: hotel.id, name: hotel.name, total: 0, approved: 0, revenue: 0, roomCounts: {} };
      }

      const entry = hotelMap[key];
      entry.total++;

      // ── Revenue: APPROVED regardless of paymentStatus ──
      if (r.status === 'APPROVED') {
        entry.approved++;
        const pct = r.room.agencyPercentage ?? 0;
        entry.revenue += (r.totalPrice ?? 0) * (pct / 100);
      }

      entry.roomCounts[roomType] = (entry.roomCounts[roomType] ?? 0) + 1;
    }

    const hotelRates = Object.values(hotelMap).map((h) => {
      const bestRoom =
        Object.entries(h.roomCounts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? '—';
      return {
        id:             h.id,
        name:           h.name,
        conversionRate: h.total > 0 ? Math.round((h.approved / h.total) * 100) : 0,
        totalRev:       h.revenue,
        bestRoom,
      };
    });

    return { hotelRates };
  }

  async updateStatus(reservationId: number, status: ReservationStatus) {
    const allowed: ReservationStatus[] = [
      ReservationStatus.APPROVED,
      ReservationStatus.CANCELED,
    ];
    if (!allowed.includes(status)) {
      throw new BadRequestException(`Status '${status}' not allowed`);
    }

    // ── For cancellations, check paymentStatus first ──
    if (status === ReservationStatus.CANCELED) {
      const existing = await this.db.reservation.findUnique({
        where:  { id: reservationId },
        select: { paymentStatus: true, user: true, room: true },
      });
      if (!existing) throw new NotFoundException('Reservation not found');

      return this.db.reservation.update({
        where: { id: reservationId },
        data: {
          status: ReservationStatus.CANCELED,
          ...(existing.paymentStatus !== PaymentStatus.PAID && {
            paymentStatus: PaymentStatus.FAILED,
          }),
        },
        include: { user: true, room: true },
      });
    }

    const reservation = await this.db.reservation.update({
      where: { id: reservationId },
      data:  { status },
      include: { user: true, room: true },
    });

    if (status === ReservationStatus.APPROVED) {
      await this.mailService.sendReservationApproved(
        reservation.user.email,
        reservation,
      );
    }

    return reservation;
  }

  async getAvailableCountForDates(
    roomId:   number,
    checkIn:  Date,
    checkOut: Date,
  ): Promise<number> {
    const room = await this.db.room.findUnique({ where: { id: roomId } });
    if (!room) throw new NotFoundException('Room not found');

    if (isNaN(checkIn.getTime()) || isNaN(checkOut.getTime())) {
      return room.count;
    }

    const overlappingCount = await this.db.reservation.count({
      where: {
        roomId,
        status: { in: [ReservationStatus.PENDING, ReservationStatus.APPROVED] },
        AND: [
          { checkIn:  { lt: checkOut } },
          { checkOut: { gt: checkIn  } },
        ],
      },
    });

    const remaining = room.count - overlappingCount;
    return remaining > 0 ? remaining : 0;
  }
}