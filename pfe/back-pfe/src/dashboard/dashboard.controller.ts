import {
  Controller,
  Delete,
  Get,
  InternalServerErrorException,
  Param,
  ParseIntPipe,
  Query,
  Res,
} from '@nestjs/common';

import type { Response } from 'express';
import { DashboardService } from './dashboard.service';

@Controller('api/dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  // ─────────────────────────────
  // SUMMARY
  // ─────────────────────────────
  @Get('summary')
  async getSummary() {
    return this.dashboardService.getSummary();
  }

  // ─────────────────────────────
  // RESERVATIONS TREND
  // ─────────────────────────────
  @Get('reservations-trend')
  async getReservationsTrend() {
    return this.dashboardService.getReservationsTrend();
  }

  // ─────────────────────────────
  // ROOMS BREAKDOWN
  // ─────────────────────────────
  @Get('rooms-breakdown')
  async getRoomsBreakdown() {
    return this.dashboardService.getRoomsBreakdown();
  }

  // ─────────────────────────────
  // MONTHLY REVENUE
  // ─────────────────────────────
  @Get('monthly-revenue')
  async getMonthlyRevenue() {
    return this.dashboardService.getMonthlyRevenue();
  }

  // ─────────────────────────────
  // AGENCIES PERFORMANCE
  // ─────────────────────────────
  @Get('agencies-performance')
  async getAgenciesPerformance() {
    return this.dashboardService.getAgenciesPerformance();
  }


  // ─────────────────────────────
  // REPORT DATE BOUNDS
  // ─────────────────────────────
  @Get('report-date-bounds')
  async getReportDateBounds() {
    return this.dashboardService.getReportDateBounds();
  }

  // ─────────────────────────────
  // REPORT GENERATION (ADMIN)
  // Optional query params:
  //   ?startDate=YYYY-MM-DD  — start of the analysis period
  //   ?endDate=YYYY-MM-DD    — end of the analysis period (inclusive, covers full day)
  // When neither is provided the report covers all data (general report).
  // ─────────────────────────────
  @Get('report-data')
  async getReportData(
    @Query('startDate') startDate: string | undefined,
    @Query('endDate')   endDate: string | undefined,
    @Res() res: Response,
  ) {
    try {
      // Parse date strings into Date objects when present.
      // endDate gets T23:59:59.999Z so the full last day is included.
      const start = startDate ? new Date(startDate)                        : undefined;
      const end   = endDate   ? new Date(`${endDate}T23:59:59.999Z`)       : undefined;

      const pdfBuffer = await this.dashboardService.getReportData(start, end);

      const now      = new Date();
      const filename = `rapport_admin_${now.toISOString().slice(0, 10)}.pdf`;

      res.set({
        'Content-Type':        'application/pdf',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Content-Length':      pdfBuffer.length,
      });

      return res.send(pdfBuffer);
    } catch (err) {
      console.error('[Admin Report] Error:', err);
      throw new InternalServerErrorException('Erreur génération rapport admin');
    }
  }

  // ─────────────────────────────
  // LIST REPORTS
  // ─────────────────────────────
  @Get('reports')
  async getReports() {
    return this.dashboardService.getReports();
  }

  // ─────────────────────────────
  // DOWNLOAD REPORT
  // ─────────────────────────────
  @Get('reports/:id/download')
  async downloadReport(
    @Param('id', ParseIntPipe) id: number,
    @Res() res: Response,
  ) {
    const report = await this.dashboardService.getReportFile(id);

    if (!report) {
      throw new InternalServerErrorException('Rapport introuvable');
    }

    res.set({
      'Content-Type':        'application/pdf',
      'Content-Disposition': `attachment; filename="${report.filename}"`,
      'Content-Length':      report.data.length,
    });

    return res.send(report.data);
  }

  // ─────────────────────────────
  // DELETE REPORT
  // ─────────────────────────────
  @Delete('reports/:id')
  async deleteReport(@Param('id', ParseIntPipe) id: number) {
    await this.dashboardService.deleteReport(id);
    return { success: true };
  }
}