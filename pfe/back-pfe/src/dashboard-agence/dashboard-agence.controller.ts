import {
  Controller, Delete, Get, HttpException, HttpStatus,
  Param, ParseIntPipe, Query, Req, Res, UseGuards,
} from '@nestjs/common';
import { DashboardAgencyService } from './dashboard-agence.service';
import { AuthGuard } from 'src/auth/guards/auth.guard';
import axios from 'axios';
import type { Response } from 'express';

@UseGuards(AuthGuard)
@Controller('api/agency-dashboard')
export class DashboardAgencyController {
  constructor(private readonly service: DashboardAgencyService) {}

  // ── Live dashboard endpoints (no date filter — use defaults) ─────────────
  @Get('summary')
  summary(@Req() req) {
    return this.service.getSummary(req.user.id);
  }

  @Get('hotels')
  hotels(@Req() req) {
    return this.service.getHotels(req.user.id);
  }

  @Get('rooms')
  rooms(@Req() req) {
    return this.service.getRooms(req.user.id);
  }

  @Get('reservations')
  reservations(@Req() req) {
    return this.service.getReservations(req.user.id);
  }

  @Get('revenue')
  revenue(@Req() req) {
    return this.service.getRevenue(req.user.id);
  }

  // ── Generate + auto-archive report ──────────────────────────────────────
  @Get('report')
  async generateReport(
    @Req() req,
    @Res() res: Response,
    @Query('from') fromParam?: string,
    @Query('to')   toParam?: string,
  ) {
    const agencyId = req.user.id;
    const now      = new Date();
    const todayStr = now.toISOString().slice(0, 10);

    const accountCreatedAt  = await this.service.getAccountCreatedAt(agencyId);
    const accountCreatedStr = accountCreatedAt.toISOString().slice(0, 10);

    // isFiltered = true only when the user explicitly picked a period
    const isFiltered = !!(fromParam && toParam);

    let startDate: Date | undefined = undefined;
    let endDate:   Date | undefined = undefined;
    let fromDate = '';
    let toDate   = '';

    if (isFiltered) {
      // Clamp: cannot go before account creation or after today
      fromDate = fromParam! < accountCreatedStr ? accountCreatedStr : fromParam!;
      toDate   = toParam!   > todayStr          ? todayStr          : toParam!;
      if (fromDate > toDate) fromDate = toDate;

      startDate = new Date(`${fromDate}T00:00:00.000Z`);
      endDate   = new Date(`${toDate}T23:59:59.999Z`);
    }
    // For general report: startDate and endDate stay undefined
    // → service methods will use ALL data (no date filter)

    const [summary, hotels, rooms, reservations, revenue] = await Promise.all([
      this.service.getSummary(agencyId, startDate, endDate),
      this.service.getHotels(agencyId),
      this.service.getRooms(agencyId),
      this.service.getReservations(agencyId, startDate, endDate),
      this.service.getRevenue(agencyId, startDate, endDate),
    ]);

    const payload = {
      agencyName:  req.user.name ?? 'Agence',
      generatedAt: now.toISOString(),
      // null for general report, date strings for filtered report
      periodFrom:  isFiltered ? fromDate : null,
      periodTo:    isFiltered ? toDate   : null,
      summary,
      hotels,
      rooms,
      reservations,
      revenue,
    };

    console.log('[Agency Report] isFiltered:', isFiltered, '| from:', fromDate || 'ALL', '| to:', toDate || 'ALL');
    console.log('[Agency Report] summary.total_reservations:', summary.total_reservations);
    console.log('[Agency Report] revenue months:', revenue.map(r => r.month));

    try {
      const flaskUrl = process.env.FLASK_URL?.replace('/process', '') ?? 'http://localhost:5000';
      const response = await axios.post(`${flaskUrl}/generate-report`, payload, {
        responseType: 'arraybuffer',
        timeout:      120_000,
      });

      const pdfBuffer = Buffer.from(response.data);
      const filename  = isFiltered
        ? `rapport_${fromDate}_${toDate}.pdf`
        : `rapport_general_${todayStr}.pdf`;

      this.service.saveReport(agencyId, filename, pdfBuffer).catch(err =>
        console.error('[Report archive] Failed to save:', err),
      );

      res.set({
        'Content-Type':        'application/pdf',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Content-Length':      pdfBuffer.length,
      });
      res.send(pdfBuffer);
    } catch (err: any) {
      console.error('[Agency Report] Flask error:', err?.message);
      throw new HttpException(
        'Erreur lors de la génération du rapport',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  // ── List archived reports ────────────────────────────────────────────────
  @Get('reports')
  getReports(@Req() req) {
    return this.service.getReports(req.user.id);
  }

  // ── Download an archived report ──────────────────────────────────────────
  @Get('reports/:id/download')
  async downloadReport(
    @Req() req,
    @Res() res: Response,
    @Param('id', ParseIntPipe) id: number,
  ) {
    const report = await this.service.getReportFile(req.user.id, id);
    if (!report) {
      throw new HttpException('Rapport introuvable', HttpStatus.NOT_FOUND);
    }
    res.set({
      'Content-Type':        'application/pdf',
      'Content-Disposition': `attachment; filename="${report.filename}"`,
      'Content-Length':      report.data.length,
    });
    res.send(report.data);
  }

  // ── Delete an archived report ────────────────────────────────────────────
  @Delete('reports/:id')
  async deleteReport(
    @Req() req,
    @Param('id', ParseIntPipe) id: number,
  ) {
    await this.service.deleteReport(req.user.id, id);
    return { success: true };
  }
}