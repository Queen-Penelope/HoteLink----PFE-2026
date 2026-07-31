import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { DatabaseService } from 'src/database/database.service';
import { MailService } from 'src/auth/services/mail.service';
import * as bcrypt from 'bcrypt';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { Status } from '@prisma/client';

@Injectable()
export class UsersService {
  private readonly saltRounds = Number(process.env.SALT_ROUND) || 10;

  constructor(
    private readonly db: DatabaseService,
    private readonly mail: MailService,
  ) {}

  // ─── Regular user register (USER role) ───────────────────────────────────
  async create(dto: CreateUserDto) {
    const existing = await this.db.user.findUnique({ where: { email: dto.email } });
    if (existing) throw new ConflictException('Email déjà utilisé');

    const hashedPassword = await bcrypt.hash(dto.password, this.saltRounds);

    return this.db.user.create({
      data: {
        name:     dto.name,
        email:    dto.email,
        password: hashedPassword,
        phone:    dto.phone ? Number(dto.phone) : null,
        role:     dto.role ?? 'USER',
        city:     dto.city,
        country:  dto.country,
        status:   Status.ACTIVE,
      },
      select: { id: true, email: true, name: true, role: true, status: true },
    });
  }

  // ─── Agency register: user + contract in one atomic transaction ───────────
  async registerAgencyWithContract(dto: {
    name:     string;
    email:    string;
    password: string;
    phone?:   number;
    country:  string;
    city?:    string;
    contract: {
      patente:            string;
      platformFeePercent: number;
      startDate:          string;
      endDate:            string;
      notes?:             string;
    };
  }) {
    const existing = await this.db.user.findUnique({ where: { email: dto.email } });
    if (existing) throw new ConflictException('Email déjà utilisé');

    const existingPatente = await this.db.contract.findUnique({
      where: { patente: dto.contract.patente },
    });
    if (existingPatente) throw new ConflictException('Numéro de patente déjà utilisé');

    const hashedPassword = await bcrypt.hash(dto.password, this.saltRounds);

    const agency = await this.db.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name:     dto.name,
          email:    dto.email,
          password: hashedPassword,
          phone:    dto.phone ? Number(dto.phone) : null,
          role:     'AGENCY',
          city:     dto.city,
          country:  dto.country,
          status:   Status.DESACTIVATED,
        },
      });

      await tx.contract.create({
        data: {
          agencyId:           user.id,
          patente:            dto.contract.patente,
          platformFeePercent: dto.contract.platformFeePercent,
          startDate:          new Date(dto.contract.startDate),
          endDate:            new Date(dto.contract.endDate),
          notes:              dto.contract.notes,
          status:             'PENDING',
        },
      });

      return user;
    });

    await this.mail.sendAgencyPendingEmail(agency.email, agency.name, dto.contract.patente);

    return { message: 'Dossier soumis. Un email de confirmation vous a été envoyé.' };
  }

  // ─── Admin: approve agency ────────────────────────────────────────────────
  async approveAgency(agencyId: number) {
    const agency = await this.db.user.findUnique({
      where:   { id: agencyId },
      include: { contract: true },
    });

    if (!agency || agency.role !== 'AGENCY') throw new NotFoundException('Agence introuvable');
    if (!agency.contract) throw new NotFoundException('Aucun contrat soumis pour cette agence');

    await this.db.$transaction([
      this.db.user.update({
        where: { id: agencyId },
        data:  { status: Status.ACTIVE },
      }),
      this.db.contract.update({
        where: { agencyId },
        data:  { status: 'ACTIVE', startDate: new Date() },
      }),
    ]);

    await this.mail.sendAgencyApprovedEmail(agency.email, agency.name);

    return { message: 'Agence approuvée avec succès' };
  }

  // ─── Admin: pending agencies ──────────────────────────────────────────────
  async getPendingAgencies() {
    return this.db.user.findMany({
      where: {
        role:     'AGENCY',
        contract: { status: 'PENDING' },
      },
      select: {
        id: true, name: true, email: true,
        phone: true, city: true, country: true, createdAt: true,
        contract: {
          select: { id: true, patente: true, status: true, createdAt: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  // ─── Find all users ───────────────────────────────────────────────────────
  async findAll() {
  return this.db.user.findMany({
    select: {
      id: true, name: true, email: true, role: true,
      status: true, createdAt: true,
      phone: true, city: true, country: true,  // ← add these
    },
  });
}

  async findOne(id: number) {
    const user = await this.db.user.findUnique({
      where:   { id },
      include: {
        hotels:       { include: { rooms: true } },
        reservations: { include: { room: { include: { hotel: true } } } },
      },
    });
    if (!user) throw new NotFoundException('Utilisateur introuvable');
    const { password, ...result } = user;
    return result;
  }

  async update(id: number, dto: UpdateUserDto) {
    const user = await this.db.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('Utilisateur introuvable');
    const updateData: any = { ...dto };
    if (dto.password) updateData.password = await bcrypt.hash(dto.password, this.saltRounds);
    return this.db.user.update({
      where:  { id },
      data:   updateData,
      select: { id: true, name: true, email: true, role: true, phone: true, city: true, country: true },
    });
  }

  async toggleStatus(id: number) {
    const user = await this.db.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('Utilisateur introuvable');
    const newStatus = user.status === Status.ACTIVE ? Status.DESACTIVATED : Status.ACTIVE;
    return this.db.user.update({
      where:  { id },
      data:   { status: newStatus },
      select: { id: true, name: true, status: true },
    });
  }

  async remove(id: number, currentUser: any) {
    if (currentUser.role !== 'ADMIN' && currentUser.id !== id) {
      throw new ForbiddenException('Permission refusée');
    }
    return this.db.user.delete({ where: { id } });
  }

  async findAgencies() {
    return this.db.user.findMany({
      where: {
        role: 'AGENCY',
        NOT: { contract: { status: 'PENDING' } },
      },
      select: {
        id: true, name: true, email: true, phone: true,
        city: true, country: true, status: true, createdAt: true,
        contract: { select: { status: true, patente: true } },
        hotels: {
          select: {
            id: true, name: true, city: true, country: true, hotelStatus: true,
            _count: { select: { rooms: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findAgencyDetails(id: number) {
    const agency = await this.db.user.findUnique({
      where: { id, role: 'AGENCY' },
      select: {
        id: true, name: true, email: true, phone: true,
        city: true, country: true, status: true,
        contract: {
          select: {
            patente: true, status: true,
            platformFeePercent: true, startDate: true,
          },
        },
        hotels: {
          select: {
            id: true, name: true, city: true, country: true, hotelStatus: true,
            rooms: { select: { id: true, status: true } },
          },
        },
      },
    });
    if (!agency) throw new NotFoundException('Agence introuvable');
    return agency;
  }

  // ─── findAgencyById ───────────────────────────────────────────────────────
  // ✅ FIXED: only returns rooms added by THIS agency (agencyId = id)
  // Hotels are still shown if the agency has ANY rooms in them,
  // but only those rooms — not rooms from other owners in the same hotel.
  async findAgencyById(id: number) {
    // Step 1: get the agency's basic info + contract
    const agency = await this.db.user.findFirst({
      where: { id, role: 'AGENCY' },
      select: {
        id: true, name: true, email: true, phone: true,
        city: true, country: true, status: true,
        createdAt: true, updatedAt: true,
        contract: {
          select: {
            patente: true, status: true,
            platformFeePercent: true, startDate: true, endDate: true,
          },
        },
      },
    });

    if (!agency) throw new NotFoundException('Agence introuvable');

    // Step 2: get ONLY rooms added by this agency, with their hotel info + reservations
    const rooms = await this.db.room.findMany({
      where: { agencyId: id }, // ✅ ONLY this agency's rooms
      select: {
        id:           true,
        type:         true,
        status:       true,
        pricePerNight: true,
        currency:     true,
        hotel: {
          select: {
            id:          true,
            name:        true,
            city:        true,
            country:     true,
            hotelStatus: true,
          },
        },
        reservations: {
          select: {
            id:            true,
            status:        true,
            paymentStatus: true,
            checkIn:       true,
            checkOut:      true,
            totalPrice:    true,
            createdAt:     true,
            user: { select: { name: true, email: true } },
          },
        },
      },
    });

    // Step 3: group rooms by hotel so the frontend shape stays identical
    const hotelMap: Record<number, {
      id:          number;
      name:        string;
      city:        string;
      country:     string;
      hotelStatus: string;
      rooms:       typeof rooms;
    }> = {};

    for (const room of rooms) {
      const h = room.hotel;
      if (!hotelMap[h.id]) {
        hotelMap[h.id] = {
          id:          h.id,
          name:        h.name,
          city:        h.city,
          country:     h.country,
          hotelStatus: h.hotelStatus,
          rooms:       [],
        };
      }
      // strip the nested hotel from the room before pushing
      const { hotel: _, ...roomWithoutHotel } = room;
      hotelMap[h.id].rooms.push(roomWithoutHotel as any);
    }

    return {
      ...agency,
      hotels: Object.values(hotelMap),
    };
  }

  // ─── Reject agency ────────────────────────────────────────────────────────
  async rejectAgency(agencyId: number) {
    const agency = await this.db.user.findUnique({
      where:   { id: agencyId },
      include: { contract: true },
    });

    if (!agency || agency.role !== 'AGENCY') throw new NotFoundException('Agence introuvable');
    if (!agency.contract || agency.contract.status !== 'PENDING')
      throw new BadRequestException('Aucun contrat en attente pour cette agence');

    await this.db.$transaction([
      this.db.contract.delete({ where: { agencyId } }),
      this.db.user.delete({ where: { id: agencyId } }),
    ]);

    await this.mail.sendAgencyRejectedEmail(agency.email, agency.name);

    return { message: 'Agence rejetée et supprimée' };
  }
}