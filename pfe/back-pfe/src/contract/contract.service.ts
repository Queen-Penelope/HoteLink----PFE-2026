import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { DatabaseService } from 'src/database/database.service';

@Injectable()
export class ContractService {
  constructor(private readonly db: DatabaseService) {}

  async create(agencyId: number, data: any) {
    const existing = await this.db.contract.findUnique({ where: { agencyId } });
    if (existing) throw new BadRequestException('Contrat déjà soumis');
    return this.db.contract.create({
      data: {
        agencyId,
        patente: data.patente,
        platformFeePercent: data.platformFeePercent,
        startDate: new Date(data.startDate),
        endDate: data.endDate ? new Date(data.endDate) : null,
        // Agency can supply notes at creation time
        notes: data.notes ?? null,
        status: 'PENDING',
      },
    });
  }

  async findMine(agencyId: number) {
    return this.db.contract.findUnique({
      where: { agencyId },
      include: { agency: { select: { id: true, name: true, email: true } } },
    });
  }

  async updateFee(agencyId: number, platformFeePercent: number) {
    const contract = await this.db.contract.findUnique({ where: { agencyId } });
    if (!contract) throw new NotFoundException('No contract found');
    if (contract.status !== 'PENDING')
      throw new BadRequestException('Cannot edit an active or ended contract');
    return this.db.contract.update({ where: { agencyId }, data: { platformFeePercent } });
  }

  /**
   * Agency updates their own notes.
   * Only allowed while the contract is still PENDING (not yet validated by admin).
   * Pass `notes: null` to clear existing notes.
   */
  async updateNotes(agencyId: number, notes: string | null) {
    const contract = await this.db.contract.findUnique({ where: { agencyId } });
    if (!contract) throw new NotFoundException('No contract found');
    if (contract.status !== 'PENDING')
      throw new BadRequestException(
        'Les notes ne peuvent être modifiées que tant que le contrat est en attente de validation.',
      );
    return this.db.contract.update({
      where: { agencyId },
      data: { notes: notes ?? null },
      include: { agency: { select: { id: true, name: true, email: true } } },
    });
  }

  async findAll() {
    return this.db.contract.findMany({
      include: { agency: { select: { id: true, name: true, email: true, status: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findByAgency(agencyId: number) {
    const contract = await this.db.contract.findUnique({
      where: { agencyId },
      include: { agency: { select: { id: true, name: true, email: true, status: true } } },
    });
    if (!contract) throw new NotFoundException('No contract found for this agency');
    return contract;
  }

  async activate(agencyId: number) {
    const contract = await this.db.contract.findUnique({ where: { agencyId } });
    if (!contract) throw new NotFoundException('No contract found');
    return this.db.contract.update({
      where: { agencyId },
      data: { status: 'ACTIVE', startDate: new Date() },
    });
  }

  async end(agencyId: number) {
    const contract = await this.db.contract.findUnique({ where: { agencyId } });
    if (!contract) throw new NotFoundException('No contract found');
    await this.db.contract.update({
      where: { agencyId },
      data: { status: 'ENDED', endDate: new Date() },
    });
    // Automatically deactivate the agency when contract ends
    await this.db.user.update({
      where: { id: agencyId },
      data: { status: 'DESACTIVATED' },
    });
    return { message: 'Contract ended and agency deactivated' };
  }

  async reactivate(agencyId: number, newEndDate: string) {
    const contract = await this.db.contract.findUnique({ where: { agencyId } });
    if (!contract) throw new NotFoundException('No contract found');
    if (contract.status !== 'ENDED') throw new BadRequestException('Contract is not ended');

    const endDate = new Date(newEndDate);
    const minDate = new Date();
    minDate.setMonth(minDate.getMonth() + 1);
    if (endDate <= minDate) {
      throw new BadRequestException(
        "La nouvelle date de fin doit être au moins un mois à partir d'aujourd'hui",
      );
    }

    await Promise.all([
      this.db.contract.update({
        where: { agencyId },
        data: { status: 'ACTIVE', startDate: new Date(), endDate },
      }),
      this.db.user.update({
        where: { id: agencyId },
        data: { status: 'ACTIVE' },
      }),
    ]);

    return { message: 'Contract reactivated and agency activated' };
  }

  async updateContract(
    agencyId: number,
    data: { platformFeePercent?: number; startDate?: string; endDate?: string },
  ) {
    const contract = await this.db.contract.findUnique({ where: { agencyId } });
    if (!contract) throw new NotFoundException('No contract found');
    if (contract.status === 'ENDED')
      throw new BadRequestException('Cannot update an ended contract');
    const newStart = data.startDate ? new Date(data.startDate) : contract.startDate;
    const newEnd   = data.endDate   ? new Date(data.endDate)   : contract.endDate;
    if (newStart && newEnd && newEnd <= newStart)
      throw new BadRequestException('End date must be after start date');
    return this.db.contract.update({
      where: { agencyId },
      data: {
        ...(data.platformFeePercent !== undefined && { platformFeePercent: data.platformFeePercent }),
        ...(data.startDate          !== undefined && { startDate: new Date(data.startDate) }),
        ...(data.endDate            !== undefined && { endDate:   new Date(data.endDate) }),
      },
      include: { agency: { select: { id: true, name: true, email: true, status: true } } },
    });
  }
}