import {
  Controller, Get, Post, Patch, Body, Param,
  ParseIntPipe, UseGuards, Request,
} from '@nestjs/common';
import { ContractService } from './contract.service';
import { AuthGuard } from 'src/auth/guards/auth.guard';

@Controller('api/contracts')
@UseGuards(AuthGuard)
export class ContractController {
  constructor(private readonly contractService: ContractService) {}

  // ── AGENCY ────────────────────────────────────────────────────────────────

  @Post()
  create(@Request() req: any, @Body() body: any) {
    return this.contractService.create(req.user.id || req.user.sub, body);
  }

  @Get('mine')
  findMine(@Request() req: any) {
    return this.contractService.findMine(req.user.id || req.user.sub);
  }

  @Patch('mine/fee')
  updateFee(@Request() req: any, @Body() body: { platformFeePercent: number }) {
    return this.contractService.updateFee(req.user.id || req.user.sub, body.platformFeePercent);
  }

  /**
   * Agency edits their own notes on a PENDING contract.
   * Body: { notes: string | null }
   * Pass null to clear notes.
   */
  @Patch('mine/notes')
  updateNotes(@Request() req: any, @Body() body: { notes: string | null }) {
    return this.contractService.updateNotes(req.user.id || req.user.sub, body.notes ?? null);
  }

  // ── ADMIN ─────────────────────────────────────────────────────────────────

  @Get()
  findAll() {
    return this.contractService.findAll();
  }

  @Get('agency/:agencyId')
  findByAgency(@Param('agencyId', ParseIntPipe) agencyId: number) {
    return this.contractService.findByAgency(agencyId);
  }

  @Patch('agency/:agencyId/activate')
  activate(@Param('agencyId', ParseIntPipe) agencyId: number) {
    return this.contractService.activate(agencyId);
  }

  @Patch('agency/:agencyId/end')
  end(@Param('agencyId', ParseIntPipe) agencyId: number) {
    return this.contractService.end(agencyId);
  }

  @Patch('agency/:agencyId/reactivate')
  reactivate(
    @Param('agencyId', ParseIntPipe) agencyId: number,
    @Body() body: { newEndDate: string },
  ) {
    return this.contractService.reactivate(agencyId, body.newEndDate);
  }

  @Patch('agency/:agencyId')
  updateContract(
    @Param('agencyId', ParseIntPipe) agencyId: number,
    @Body() body: { platformFeePercent?: number; startDate?: string; endDate?: string },
  ) {
    return this.contractService.updateContract(agencyId, body);
  }
}