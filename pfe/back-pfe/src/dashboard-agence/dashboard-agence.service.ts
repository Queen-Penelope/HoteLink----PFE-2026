import { Injectable } from '@nestjs/common';
import { DatabaseService } from 'src/database/database.service';

@Injectable()
export class DashboardAgencyService {
  constructor(private readonly db: DatabaseService) {}

  private async getPlatformFee(agencyId: number): Promise<number> {
    const contract = await this.db.contract.findUnique({
      where:  { agencyId },
      select: { platformFeePercent: true },
    });
    return contract?.platformFeePercent ?? 0;
  }

  // ── Revenue: APPROVED regardless of paymentStatus ──
  // CANCELED reservations are never included.
  // If PAID + CANCELED: already excluded because status = CANCELED.
  // If PENDING payment + CANCELED: excluded too (FAILED paymentStatus).
  private calcNet(totalPrice: number, agencyPct: number, platformPct: number): number {
    const agencyGross = totalPrice * (agencyPct / 100);
    const platformCut = agencyGross * (platformPct / 100);
    return agencyGross - platformCut;
  }

  private buildDateFilter(
    startDate: Date | undefined,
    endDate:   Date | undefined,
    dashboardDefault: boolean,
  ): object {
    if (dashboardDefault) {
      const now          = new Date();
      const defaultStart = new Date(now);
      defaultStart.setDate(now.getDate() - 30);
      return { gte: defaultStart };
    }
    if (!startDate && !endDate) {
      return {};
    }
    return {
      ...(startDate ? { gte: startDate } : {}),
      ...(endDate   ? { lte: endDate   } : {}),
    };
  }

  async getAccountCreatedAt(agencyId: number): Promise<Date> {
    const user = await this.db.user.findUnique({
      where:  { id: agencyId },
      select: { createdAt: true },
    });
    return user?.createdAt ?? new Date(0);
  }

  async getSummary(userId: number, startDate?: Date, endDate?: Date, dashboardDefault = true) {
    const platformFee = await this.getPlatformFee(userId);

    const hotelsWithMyRooms = await this.db.room.findMany({
      where:    { agencyId: userId },
      select:   { hotelId: true },
      distinct: ['hotelId'],
    });

    const linkedHotels = await this.db.agencyHotel.findMany({
      where:  { agencyId: userId },
      select: { hotelId: true },
    });

    const allHotelIds = new Set([
      ...hotelsWithMyRooms.map(r => r.hotelId),
      ...linkedHotels.map(h => h.hotelId),
    ]);

    const rooms = await this.db.room.findMany({
      where:  { agencyId: userId },
      select: { count: true },
    });
    const total_rooms = rooms.reduce((sum, r) => sum + r.count, 0);

    const dateFilter    = this.buildDateFilter(startDate, endDate, dashboardDefault);
    const hasDateFilter = Object.keys(dateFilter).length > 0;

    const reservations = await this.db.reservation.findMany({
      where: {
        ...(hasDateFilter ? { createdAt: dateFilter } : {}),
        room: { agencyId: userId },
      },
      select: { status: true },
    });

    // ── Revenue: APPROVED only (no paymentStatus filter) ──
    const revenueReservations = await this.db.reservation.findMany({
      where: {
        status: 'APPROVED',
        ...(hasDateFilter ? { createdAt: dateFilter } : {}),
        room:   { agencyId: userId },
      },
      select: {
        totalPrice: true,
        room:       { select: { agencyPercentage: true } },
      },
    });

    const revenue_this_month = revenueReservations.reduce(
      (sum, r) => sum + this.calcNet(r.totalPrice, r.room.agencyPercentage ?? 0, platformFee),
      0,
    );

    const accountCreatedAt = await this.getAccountCreatedAt(userId);

    return {
      total_hotels:       allHotelIds.size,
      total_rooms,
      total_reservations: reservations.length,
      revenue_this_month: Math.round(revenue_this_month * 100) / 100,
      pending:            reservations.filter(r => r.status === 'PENDING').length,
      account_created_at: accountCreatedAt.toISOString(),
    };
  }

  async getHotels(userId: number) {
    const hotelsWithMyRooms = await this.db.room.findMany({
      where:    { agencyId: userId },
      select:   { hotelId: true },
      distinct: ['hotelId'],
    });

    const linkedHotels = await this.db.agencyHotel.findMany({
      where:  { agencyId: userId },
      select: { hotelId: true },
    });

    const allHotelIds = new Set([
      ...hotelsWithMyRooms.map(r => r.hotelId),
      ...linkedHotels.map(h => h.hotelId),
    ]);

    const hotels = await this.db.hotel.findMany({
      where:   { id: { in: [...allHotelIds] } },
      orderBy: { createdAt: 'desc' },
    });

    return hotels.map(h => ({
      id:         h.id,
      name:       h.name,
      created_at: h.createdAt,
    }));
  }

  async getRooms(userId: number) {
    const rooms = await this.db.room.findMany({
      where:  { agencyId: userId },
      select: { id: true, count: true },
    });

    const total   = rooms.reduce((sum, r) => sum + r.count, 0);
    const roomIds = rooms.map(r => r.id);

    if (roomIds.length === 0) return { total: 0, available: 0, reserved: 0 };

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const activeReservations = await this.db.reservation.findMany({
      where: {
        roomId:   { in: roomIds },
        status:   { in: ['PENDING', 'APPROVED'] },
        checkOut: { gte: today },
      },
      select: { roomId: true },
    });

    const reservationCountPerRoom = new Map<number, number>();
    for (const r of activeReservations) {
      reservationCountPerRoom.set(
        r.roomId,
        (reservationCountPerRoom.get(r.roomId) ?? 0) + 1,
      );
    }

    const reserved = rooms.reduce((sum, r) => {
      const resCount = reservationCountPerRoom.get(r.id) ?? 0;
      return sum + Math.min(resCount, r.count);
    }, 0);

    return { total, available: total - reserved, reserved };
  }

  async getReservations(userId: number, startDate?: Date, endDate?: Date, dashboardDefault = true) {
    const dateFilter    = this.buildDateFilter(startDate, endDate, dashboardDefault);
    const hasDateFilter = Object.keys(dateFilter).length > 0;

    const reservations = await this.db.reservation.findMany({
      where: {
        ...(hasDateFilter ? { createdAt: dateFilter } : {}),
        room: { agencyId: userId },
      },
      select: {
        status: true,
        roomId: true,
        room:   { select: { hotel: { select: { id: true, name: true } } } },
      },
    });

    const hotels = await this.db.agencyHotel.findMany({
      where:  { agencyId: userId },
      select: { hotel: { select: { id: true, name: true } } },
    });

    const MONTHS_FR = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun', 'Jul', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];
    const now       = new Date();

    let periodStart: Date;
    let periodEnd:   Date;

    if (dashboardDefault) {
      periodEnd   = now;
      periodStart = new Date(now.getFullYear(), now.getMonth() - 2, 1);
    } else if (startDate && endDate) {
      periodStart = startDate;
      periodEnd   = endDate;
    } else {
      const acct  = await this.getAccountCreatedAt(userId);
      periodStart = new Date(acct.getFullYear(), acct.getMonth(), 1);
      periodEnd   = now;
    }

    const monthKeys: { year: number; month: number }[] = [];
    const cursor = new Date(periodStart.getFullYear(), periodStart.getMonth(), 1);
    while (cursor <= periodEnd) {
      monthKeys.push({ year: cursor.getFullYear(), month: cursor.getMonth() });
      cursor.setMonth(cursor.getMonth() + 1);
    }
    const cappedKeys = monthKeys.slice(-12);

    const trend: Record<string, any>[] = [];
    for (const { year, month } of cappedKeys) {
      const start = new Date(year, month, 1);
      const end   = new Date(year, month + 1, 0, 23, 59, 59, 999);

      const monthRes = await this.db.reservation.findMany({
        where: {
          createdAt: { gte: start, lte: end },
          room:      { agencyId: userId },
        },
        select: { room: { select: { hotel: { select: { id: true, name: true } } } } },
      });

      const row: Record<string, any> = {
        month: start.toISOString().slice(0, 7),
        label: `${MONTHS_FR[month]} ${String(year).slice(2)}`,
      };
      hotels.forEach(({ hotel }) => {
        row[hotel.name] = monthRes.filter(r => r.room.hotel.id === hotel.id).length;
      });
      trend.push(row);
    }

    // ── Room type breakdown: APPROVED only (no paymentStatus filter) ──
    const approvedRes = await this.db.reservation.findMany({
      where: {
        status: 'APPROVED',
        ...(hasDateFilter ? { createdAt: dateFilter } : {}),
        room:   { agencyId: userId },
      },
      select: { room: { select: { type: true } } },
    });

    const typeMap: Record<string, number> = {};
    approvedRes.forEach(r => {
      const t = r.room.type ?? 'Standard';
      typeMap[t] = (typeMap[t] ?? 0) + 1;
    });
    const total_approved      = approvedRes.length;
    const room_type_breakdown = Object.entries(typeMap).map(([type, count]) => ({
      type,
      count,
      percentage: total_approved > 0 ? Math.round((count / total_approved) * 100) : 0,
    }));

    return {
      total:    reservations.length,
      pending:  reservations.filter(r => r.status === 'PENDING').length,
      approved: reservations.filter(r => r.status === 'APPROVED').length,
      canceled: reservations.filter(r => r.status === 'CANCELED').length,
      per_hotel_trend:    trend,
      room_type_breakdown,
    };
  }

  async getRevenue(userId: number, startDate?: Date, endDate?: Date, dashboardDefault = true) {
    const platformFee = await this.getPlatformFee(userId);
    const now         = new Date();
    const MONTHS_FR   = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun', 'Jul', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];

    let periodStart: Date;
    let periodEnd:   Date;

    if (dashboardDefault) {
      periodStart = new Date(now.getFullYear(), now.getMonth() - 4, 1);
      periodEnd   = now;
    } else if (startDate && endDate) {
      periodStart = startDate;
      periodEnd   = endDate;
    } else {
      const acct  = await this.getAccountCreatedAt(userId);
      periodStart = new Date(acct.getFullYear(), acct.getMonth(), 1);
      periodEnd   = now;
    }

    const monthKeys: { year: number; month: number }[] = [];
    const cursor = new Date(periodStart.getFullYear(), periodStart.getMonth(), 1);
    while (cursor <= periodEnd) {
      monthKeys.push({ year: cursor.getFullYear(), month: cursor.getMonth() });
      cursor.setMonth(cursor.getMonth() + 1);
    }
    const cappedKeys = monthKeys.slice(-24);

    const result: { month: string; label: string; net_revenue: number }[] = [];

    for (const { year, month } of cappedKeys) {
      const start = new Date(year, month, 1);
      const end   = new Date(year, month + 1, 0, 23, 59, 59, 999);

      // ── Revenue: APPROVED only, no paymentStatus filter ──
      const reservations = await this.db.reservation.findMany({
        where: {
          status:    'APPROVED',
          createdAt: { gte: start, lte: end },
          room:      { agencyId: userId },
        },
        select: {
          totalPrice: true,
          room:       { select: { agencyPercentage: true } },
        },
      });

      const net_revenue = reservations.reduce(
        (sum, r) => sum + this.calcNet(r.totalPrice, r.room.agencyPercentage ?? 0, platformFee),
        0,
      );

      result.push({
        month:       start.toISOString().slice(0, 7),
        label:       `${MONTHS_FR[month]} ${year}`,
        net_revenue: Math.round(net_revenue * 100) / 100,
      });
    }

    return result.reverse();
  }

  async saveReport(agencyId: number, filename: string, data: Buffer): Promise<void> {
    await this.db.report.create({
      data: { agencyId, filename, data: new Uint8Array(data) },
    });
  }

  async getReports(agencyId: number) {
    const reports = await this.db.report.findMany({
      where:   { agencyId },
      orderBy: { createdAt: 'desc' },
      select:  { id: true, filename: true, createdAt: true },
    });
    return reports.map(r => ({
      id:        r.id,
      filename:  r.filename,
      createdAt: r.createdAt,
    }));
  }

  async getReportFile(agencyId: number, reportId: number) {
    return this.db.report.findFirst({
      where:  { id: reportId, agencyId },
      select: { filename: true, data: true },
    });
  }

  async deleteReport(agencyId: number, reportId: number): Promise<void> {
    await this.db.report.deleteMany({
      where: { id: reportId, agencyId },
    });
  }
}