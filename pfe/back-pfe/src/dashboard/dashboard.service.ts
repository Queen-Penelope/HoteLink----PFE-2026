import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { DatabaseService } from 'src/database/database.service';
import axios from 'axios';
import { Buffer } from 'buffer';

@Injectable()
export class DashboardService {
  constructor(private readonly db: DatabaseService) {}

  // ─────────────────────────────────────────
  // ✅ FIXED FORMULA — consistent everywhere:
  //   Admin room  (agencyId = null OR role = 'ADMIN'):
  //     profit = totalPrice × agencyPercentage / 100
  //   Agency room (agencyId set, role = 'AGENCY'):
  //     agencyGross = totalPrice × agencyPercentage / 100
  //     profit      = agencyGross × platformFeePercent / 100
  // ─────────────────────────────────────────
  private calcAdminRevenue(
    totalPrice:         number,
    agencyId:           number | null,
    agencyPercentage:   number | null,
    platformFeePercent: number | null,
    agencyRole?:        string | null,
  ): number {
    const agencyPct   = agencyPercentage  ?? 0;
    const platformPct = platformFeePercent ?? 0;
    const isAdminRoom = !agencyId || agencyRole === 'ADMIN';

    if (isAdminRoom) {
      return totalPrice * (agencyPct / 100);
    } else {
      const agencyGross = totalPrice * (agencyPct / 100);
      return agencyGross * (platformPct / 100);
    }
  }

  // ─────────────────────────────────────────
  // 1. SUMMARY
  // ─────────────────────────────────────────
  async getSummary() {
    const now = new Date();
    const thirtyDaysAgo = new Date(now);
    thirtyDaysAgo.setDate(now.getDate() - 30);

    const reservations30d = await this.db.reservation.count({
      where: { createdAt: { gte: thirtyDaysAgo } },
    });

    const pendingCount = await this.db.reservation.count({
      where: { status: 'PENDING' },
    });

    const approved30d = await this.db.reservation.findMany({
      where: { status: 'APPROVED', createdAt: { gte: thirtyDaysAgo } },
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

    const netRevenue30d = approved30d.reduce((sum, r) => {
      return sum + this.calcAdminRevenue(
        r.totalPrice,
        r.room.agencyId,
        r.room.agencyPercentage,
        r.room.agency?.contract?.platformFeePercent ?? null,
        r.room.agency?.role ?? null,
      );
    }, 0);

    const roomGroups = await this.db.reservation.groupBy({
      by: ['roomId'],
      where: { status: 'APPROVED' },
      _count: { roomId: true },
      orderBy: { _count: { roomId: 'desc' } },
      take: 1,
    });

    let topRoomType: string | null = null;
    if (roomGroups.length > 0) {
      const topRoom = await this.db.room.findUnique({
        where: { id: roomGroups[0].roomId },
        select: { type: true },
      });
      topRoomType = topRoom?.type ?? null;
    }

    const totalAgencies = await this.db.user.count({ where: { role: 'AGENCY' } });
    const totalHotels   = await this.db.hotel.count();

    return {
      reservations_last_30_days: reservations30d,
      pending_reservations:      pendingCount,
      net_revenue_last_30_days:  Math.round(netRevenue30d * 100) / 100,
      top_room_type:             topRoomType,
      total_agencies:            totalAgencies,
      total_hotels:              totalHotels,
    };
  }

  // ─────────────────────────────────────────
  // 2. RESERVATIONS TREND
  // ─────────────────────────────────────────
  async getReservationsTrend() {
    const now = new Date();

    const weeks = [3, 2, 1, 0].map((offset) => {
      const end = new Date(now);
      end.setDate(now.getDate() - offset * 7);
      end.setHours(23, 59, 59, 999);

      const start = new Date(end);
      start.setDate(end.getDate() - 6);
      start.setHours(0, 0, 0, 0);

      const label =
        offset === 0 ? 'Cette semaine'
        : offset === 1 ? 'Sem. -1'
        : offset === 2 ? 'Sem. -2'
        : 'Sem. -3';

      return { start, end, label };
    });

    return Promise.all(
      weeks.map(async ({ start, end, label }) => {
        const [total, approved, pending, canceled] = await Promise.all([
          this.db.reservation.count({ where: { createdAt: { gte: start, lte: end } } }),
          this.db.reservation.count({ where: { status: 'APPROVED', createdAt: { gte: start, lte: end } } }),
          this.db.reservation.count({ where: { status: 'PENDING',  createdAt: { gte: start, lte: end } } }),
          this.db.reservation.count({ where: { status: 'CANCELED', createdAt: { gte: start, lte: end } } }),
        ]);
        return {
          week:       label,
          week_start: start.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }),
          week_end:   end.toLocaleDateString('fr-FR',   { day: 'numeric', month: 'short' }),
          total,
          approved,
          pending,
          canceled,
        };
      }),
    );
  }

  // ─────────────────────────────────────────
  // 3. ROOMS BREAKDOWN
  // ─────────────────────────────────────────
  async getRoomsBreakdown() {
    const reservations = await this.db.reservation.findMany({
      where:  { status: 'APPROVED' },
      select: { room: { select: { type: true } } },
    });

    const totals: Record<string, number> = {};
    for (const r of reservations) {
      totals[r.room.type] = (totals[r.room.type] || 0) + 1;
    }

    const total = Object.values(totals).reduce((a, b) => a + b, 0);

    return Object.entries(totals)
      .map(([type, count]) => ({
        type,
        count,
        percentage: total > 0 ? Math.round((count / total) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count);
  }

  // ─────────────────────────────────────────
  // 4. MONTHLY REVENUE
  // ─────────────────────────────────────────
  async getMonthlyRevenue() {
    const reservations = await this.db.reservation.findMany({
      where: { status: 'APPROVED' },
      select: {
        totalPrice: true,
        createdAt:  true,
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
      orderBy: { createdAt: 'asc' },
    });

    const byMonth: Record<string, { revenue: number; start: Date }> = {};

    for (const r of reservations) {
      const date  = new Date(r.createdAt);
      const key   = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      const start = new Date(date.getFullYear(), date.getMonth(), 1);

      if (!byMonth[key]) byMonth[key] = { revenue: 0, start };

      byMonth[key].revenue += this.calcAdminRevenue(
        r.totalPrice,
        r.room.agencyId,
        r.room.agencyPercentage,
        r.room.agency?.contract?.platformFeePercent ?? null,
        r.room.agency?.role ?? null,
      );
    }

    return Object.entries(byMonth)
      .map(([month, data]) => ({
        month,
        label:       data.start.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }),
        net_revenue: Math.round(data.revenue * 100) / 100,
      }))
      .reverse();
  }

  // ─────────────────────────────────────────
  // 5. AGENCIES PERFORMANCE
  // ─────────────────────────────────────────
  async getAgenciesPerformance() {
    const now          = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const reservations = await this.db.reservation.findMany({
      where:   { status: 'APPROVED', createdAt: { gte: startOfMonth } },
      include: {
        room: { include: { agency: { select: { name: true, email: true } } } },
      },
    });

    const total = reservations.length;
    const map: Record<string, { name: string; count: number }> = {};

    for (const res of reservations) {
      const agency = res.room?.agency;
      if (!agency) continue;
      if (!map[agency.email]) map[agency.email] = { name: agency.name, count: 0 };
      map[agency.email].count++;
    }

    return Object.values(map)
      .map((a) => ({
        name:       a.name,
        count:      a.count,
        percentage: total > 0 ? Math.round((a.count / total) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
  }


  // ─────────────────────────────────────────
  // REPORT DATE BOUNDS
  // Returns the earliest date the admin can select for a period report.
  // Based on the createdAt of the oldest ADMIN user in the system.
  // ─────────────────────────────────────────
  async getReportDateBounds(): Promise<{ minDate: string }> {
    const admin = await this.db.user.findFirst({
      where:   { role: 'ADMIN' },
      orderBy: { createdAt: 'asc' },
      select:  { createdAt: true },
    });
    return {
      minDate: admin?.createdAt
        ? admin.createdAt.toISOString().split('T')[0]
        : '2000-01-01',
    };
  }

  // ─────────────────────────────────────────
  // 6. REPORT DATA
  // Optional startDate / endDate filter: when provided, only reservations
  // created within that range are included in the report analysis.
  // When omitted, all data is included (general report — original behaviour).
  // ─────────────────────────────────────────
  async getReportData(startDate?: Date, endDate?: Date): Promise<Buffer> {
    const MONTHS_FR = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun', 'Jul', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];
    const now = new Date();

    // Build an optional createdAt filter — undefined means no filter (all data)
    const dateFilter = (startDate || endDate)
      ? {
          createdAt: {
            ...(startDate ? { gte: startDate } : {}),
            ...(endDate   ? { lte: endDate   } : {}),
          },
        }
      : {};

    const buildMonthlyRevenue = (
      reservations: {
        totalPrice:        number;
        createdAt:         Date;
        room: {
          agencyId:          number | null;
          agencyPercentage:  number | null;
          agencyRole?:       string | null;
          platformFeePercent?: number;
        };
      }[],
      monthCount = 5,
    ) => {
      const result: { month: string; label: string; net_revenue: number }[] = [];
      for (let i = monthCount - 1; i >= 0; i--) {
        const start    = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const end      = new Date(now.getFullYear(), now.getMonth() - i + 1, 0);
        const monthKey = start.toISOString().slice(0, 7);
        const label    = `${MONTHS_FR[start.getMonth()]} ${start.getFullYear()}`;

        const net = reservations
          .filter((r) => {
            const d = new Date(r.createdAt);
            return d >= start && d <= end;
          })
          .reduce((sum, r) => {
            return sum + this.calcAdminRevenue(
              r.totalPrice,
              r.room.agencyId,
              r.room.agencyPercentage,
              r.room.platformFeePercent ?? null,
              r.room.agencyRole ?? null,
            );
          }, 0);

        result.push({ month: monthKey, label, net_revenue: Math.round(net * 100) / 100 });
      }
      return result.reverse();
    };

    // ── Filtered summary, rooms breakdown, and monthly revenue ──────────────
    // These are computed inline so they respect the date filter.
    // getSummary / getRoomsBreakdown / getMonthlyRevenue are unfiltered and
    // only used for the live dashboard — not for the report payload.

    const [filteredApprovedForSummary, filteredAllForSummary] = await Promise.all([
      this.db.reservation.findMany({
        where: { status: 'APPROVED', ...dateFilter },
        select: {
          totalPrice: true,
          room: {
            select: {
              agencyId: true, agencyPercentage: true,
              agency: { select: { role: true, contract: { select: { platformFeePercent: true } } } },
            },
          },
        },
      }),
      this.db.reservation.findMany({
        where: { ...dateFilter },
        select: { status: true },
      }),
    ]);

    const net_revenue_period = filteredApprovedForSummary.reduce((sum, r) =>
      sum + this.calcAdminRevenue(
        r.totalPrice, r.room.agencyId, r.room.agencyPercentage,
        r.room.agency?.contract?.platformFeePercent ?? null,
        r.room.agency?.role ?? null,
      ), 0);

    const summary = {
      reservations_last_30_days: filteredAllForSummary.length,
      pending_reservations:      filteredAllForSummary.filter(r => r.status === 'PENDING').length,
      net_revenue_last_30_days:  Math.round(net_revenue_period * 100) / 100,
      top_room_type:             null,
      total_agencies:            await this.db.user.count({ where: { role: 'AGENCY' } }),
      total_hotels:              await this.db.hotel.count(),
    };

    // Rooms breakdown — filtered
    const filteredRoomsRes = await this.db.reservation.findMany({
      where:  { status: 'APPROVED', ...dateFilter },
      select: { room: { select: { type: true } } },
    });
    const roomTotals: Record<string, number> = {};
    for (const r of filteredRoomsRes) {
      roomTotals[r.room.type] = (roomTotals[r.room.type] || 0) + 1;
    }
    const roomTotal = Object.values(roomTotals).reduce((a, b) => a + b, 0);
    const rooms_breakdown = Object.entries(roomTotals)
      .map(([type, count]) => ({
        type, count,
        percentage: roomTotal > 0 ? Math.round((count / roomTotal) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count);

    // Monthly revenue — filtered, grouped by month
    const filteredRevenueRes = await this.db.reservation.findMany({
      where: { status: 'APPROVED', ...dateFilter },
      select: {
        totalPrice: true, createdAt: true,
        room: {
          select: {
            agencyId: true, agencyPercentage: true,
            agency: { select: { role: true, contract: { select: { platformFeePercent: true } } } },
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });
    const byMonth: Record<string, { revenue: number; start: Date }> = {};
    for (const r of filteredRevenueRes) {
      const date  = new Date(r.createdAt);
      const key   = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      const start = new Date(date.getFullYear(), date.getMonth(), 1);
      if (!byMonth[key]) byMonth[key] = { revenue: 0, start };
      byMonth[key].revenue += this.calcAdminRevenue(
        r.totalPrice, r.room.agencyId, r.room.agencyPercentage,
        r.room.agency?.contract?.platformFeePercent ?? null,
        r.room.agency?.role ?? null,
      );
    }
    const monthly_revenue = Object.entries(byMonth)
      .map(([month, data]) => ({
        month,
        label:       data.start.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }),
        net_revenue: Math.round(data.revenue * 100) / 100,
      }))
      .reverse();

    const allHotels = await this.db.hotel.findMany({
      include: { rooms: { select: { id: true, count: true, agencyPercentage: true, agencyId: true } } },
    });

    const [allApprovedReservations, allReservations] = await Promise.all([
      this.db.reservation.findMany({
        where: { status: 'APPROVED', ...dateFilter },
        select: {
          totalPrice: true,
          createdAt:  true,
          roomId:     true,
          room: {
            select: {
              hotelId:          true,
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
      }),
      this.db.reservation.findMany({
        where: { ...dateFilter },
        select: {
          status: true,
          roomId: true,
          room:   { select: { hotelId: true } },
        },
      }),
    ]);

    const hotels = allHotels.map((hotel) => {
      const roomIds     = new Set(hotel.rooms.map((r) => r.id));
      const totalRooms  = hotel.rooms.reduce((s, r) => s + r.count, 0);
      const hotelRes    = allReservations.filter((r) => roomIds.has(r.roomId));
      const approvedRes = allApprovedReservations.filter((r) => roomIds.has(r.roomId));

      const netRevenue = approvedRes.reduce((sum, r) => {
        return sum + this.calcAdminRevenue(
          r.totalPrice,
          r.room.agencyId,
          r.room.agencyPercentage,
          r.room.agency?.contract?.platformFeePercent ?? null,
          r.room.agency?.role ?? null,
        );
      }, 0);

      const occupationRate =
        totalRooms > 0 ? Math.round((approvedRes.length / totalRooms) * 100) : 0;

      return {
        id:                hotel.id,
        name:              hotel.name,
        totalRooms,
        totalReservations: hotelRes.length,
        approvedCount:     hotelRes.filter((r) => r.status === 'APPROVED').length,
        pendingCount:      hotelRes.filter((r) => r.status === 'PENDING').length,
        canceledCount:     hotelRes.filter((r) => r.status === 'CANCELED').length,
        netRevenue:        Math.round(netRevenue * 100) / 100,
        occupationRate,
        monthlyRevenue:    buildMonthlyRevenue(
          approvedRes.map((r) => ({
            totalPrice:  r.totalPrice,
            createdAt:   r.createdAt,
            room: {
              agencyId:           r.room.agencyId,
              agencyPercentage:   r.room.agencyPercentage,
              agencyRole:         r.room.agency?.role ?? null,
              platformFeePercent: r.room.agency?.contract?.platformFeePercent ?? 0,
            },
          })),
        ),
      };
    });

    const allAgencies = await this.db.user.findMany({
      where:   { role: 'AGENCY' },
      include: {
        contract:     { select: { platformFeePercent: true } },
        rooms:        { select: { id: true, count: true, agencyPercentage: true, hotelId: true } },
        agencyHotels: { select: { hotelId: true } },
      },
    });

    const agencies = await Promise.all(
      allAgencies.map(async (agency) => {
        const platformFeePct = agency.contract?.platformFeePercent ?? 0;
        const roomIds        = new Set(agency.rooms.map((r) => r.id));
        const totalRooms     = agency.rooms.reduce((s, r) => s + r.count, 0);
        const hotelIds       = new Set([
          ...agency.rooms.map((r) => r.hotelId),
          ...agency.agencyHotels.map((h) => h.hotelId),
        ]);

        const agencyRes      = allReservations.filter((r) => roomIds.has(r.roomId));
        const agencyApproved = allApprovedReservations.filter((r) => roomIds.has(r.roomId));

        const netRevenue = agencyApproved.reduce((sum, r) => {
          const agencyShare = r.totalPrice * ((r.room.agencyPercentage ?? 0) / 100);
          return sum + agencyShare - agencyShare * (platformFeePct / 100);
        }, 0);

        const platformRevenue = agencyApproved.reduce((sum, r) => {
          const agencyShare = r.totalPrice * ((r.room.agencyPercentage ?? 0) / 100);
          return sum + agencyShare * (platformFeePct / 100);
        }, 0);

        const totalReservations = agencyRes.length;
        const approvedCount     = agencyRes.filter((r) => r.status === 'APPROVED').length;

        return {
          id:                 agency.id,
          name:               agency.name,
          email:              agency.email,
          platformFeePercent: platformFeePct,
          totalHotels:        hotelIds.size,
          totalRooms,
          totalReservations,
          approvedCount,
          pendingCount:       agencyRes.filter((r) => r.status === 'PENDING').length,
          canceledCount:      agencyRes.filter((r) => r.status === 'CANCELED').length,
          conversionRate:
            totalReservations > 0
              ? Math.round((approvedCount / totalReservations) * 100)
              : 0,
          netRevenue:      Math.round(netRevenue * 100) / 100,
          platformRevenue: Math.round(platformRevenue * 100) / 100,
          monthlyRevenue:  buildMonthlyRevenue(
            agencyApproved.map((r) => ({
              totalPrice:  r.totalPrice,
              createdAt:   r.createdAt,
              room: {
                agencyId:           r.room.agencyId,
                agencyPercentage:   r.room.agencyPercentage,
                agencyRole:         'AGENCY',
                platformFeePercent: platformFeePct,
              },
            })),
          ),
        };
      }),
    );

    const payload = { summary, monthly_revenue, rooms_breakdown, hotels, agencies };

    const flaskUrl = (process.env.FLASK_URL ?? 'http://localhost:5000')
      .replace('/process', '')
      .replace(/\/+$/, '');

    console.log('FLASK URL =>', `${flaskUrl}/generate-report-admin`);

    let pdfBuffer: Buffer;
    try {
      const response = await axios.post<ArrayBuffer>(
        `${flaskUrl}/generate-report-admin`,
        payload,
        {
          responseType: 'arraybuffer',
          headers:      { 'Content-Type': 'application/json' },
          timeout:      120_000,
        },
      );
      pdfBuffer = Buffer.from(response.data);
    } catch (err: any) {
      console.error('[DashboardService] Flask error:', err?.response?.data || err?.message);
      const detail = err?.response?.data
        ? Buffer.from(err.response.data).toString('utf8').slice(0, 500)
        : (err?.message ?? 'unknown');
      throw new InternalServerErrorException(`Erreur Flask: ${detail}`);
    }

    const filename = `rapport_admin_${now.toISOString().slice(0, 10)}.pdf`;
    try {
      await this.db.report.create({
        data: { filename, data: Buffer.from(pdfBuffer), createdAt: now },
      });
    } catch (err: any) {
      console.error('[DashboardService] Failed to archive report:', err?.message);
    }

    return pdfBuffer;
  }

  // ─────────────────────────────────────────
  // ADMIN REPORT ARCHIVE
  // ─────────────────────────────────────────
  async saveAdminReport(filename: string, data: Buffer): Promise<void> {
    await this.db.report.create({
      data: { filename, data: new Uint8Array(data), agencyId: null },
    });
  }

  async getReports() {
    return this.db.report.findMany({
      where:   { agencyId: null },
      orderBy: { createdAt: 'desc' },
      select:  { id: true, filename: true, createdAt: true },
    });
  }

  async getReportFile(reportId: number) {
    return this.db.report.findFirst({
      where:  { id: reportId, agencyId: null },
      select: { filename: true, data: true },
    });
  }

  async deleteReport(reportId: number): Promise<void> {
    await this.db.report.deleteMany({
      where: { id: reportId, agencyId: null },
    });
  }
}