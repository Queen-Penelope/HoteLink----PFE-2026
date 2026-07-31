import {
  Injectable,
  ConflictException,
  NotFoundException,
  InternalServerErrorException,
} from '@nestjs/common';

import { DatabaseService } from 'src/database/database.service';
import { CreateSuplierDto } from './dto/create-suplier.dto';

import { HttpService } from '@nestjs/axios';
import { lastValueFrom } from 'rxjs';

import FormData = require('form-data');

@Injectable()
export class SuplierService {
  constructor(
    private readonly db: DatabaseService,
    private readonly httpService: HttpService,
  ) {}

  // ─────────────────────────────
  // CREATE
  // ─────────────────────────────
  async create(dto: CreateSuplierDto) {
    const existing = await this.db.suplier.findUnique({
      where: { code: dto.code },
    });
    if (existing) throw new ConflictException('Supplier code already exists');
    return this.db.suplier.create({ data: dto });
  }

  // ─────────────────────────────
  // FIND ALL
  // ─────────────────────────────
  async findAll() {
    return this.db.suplier.findMany({
      include: {
        _count: { select: { imports: true, hotels: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  // ─────────────────────────────
  // FIND ONE
  // ─────────────────────────────
  async findOne(id: number, page: number = 1, limit: number = 10) {
    const skip = (page - 1) * limit;

    const supplier = await this.db.suplier.findUnique({
      where: { id },
      include: { imports: true },
    });
    if (!supplier) throw new NotFoundException('Supplier not found');

    const totalDuplicates = supplier.imports.reduce(
      (sum, imp) => sum + (imp.duplicates || 0), 0,
    );
    const totalInserted = supplier.imports.reduce(
      (sum, imp) => sum + (imp.newRecords || 0), 0,
    );

    const hotelWhere = {
      suppliers: { some: { suplierId: id } },
    };

    const [hotels, totalHotels] = await Promise.all([
      this.db.hotelCleaned.findMany({
        where: hotelWhere,
        skip,
        take: limit,
        orderBy: { name: 'asc' },
        select: {
          id: true,
          name: true,
          stars: true,
          address: true,
          cityId: true,
          uid: true,
          photo: true,
          country: true,
          latitude: true,
          longitude: true,
        },
      }),
      this.db.hotelCleaned.count({ where: hotelWhere }),
    ]);

    return {
      supplierName: supplier.name,
      hotels,
      totalHotels,
      generalStats: { totalDuplicates, totalInserted },
    };
  }

  // ─────────────────────────────
  // TOGGLE STATUS
  // ─────────────────────────────
  async toggleStatus(id: number) {
    const supplier = await this.db.suplier.findUnique({ where: { id } });
    if (!supplier) throw new NotFoundException('Supplier not found');
    const newStatus = supplier.status === 'ACTIVE' ? 'ARCHIVED' : 'ACTIVE';
    return this.db.suplier.update({
      where: { id },
      data: { status: newStatus as any },
    });
  }

  // ─────────────────────────────
  // DELETE SUPPLIER
  // ─────────────────────────────
  async deleteSupplier(id: number) {
    const supplier = await this.db.suplier.findUnique({ where: { id } });
    if (!supplier) throw new NotFoundException('Supplier not found');

    await this.db.roomCleaned.deleteMany({ where: { suplierId: id } });
    await this.db.hotelSupplier.deleteMany({ where: { suplierId: id } });
    await this.db.hotelPending.deleteMany({ where: { suplierId: id } });
    await this.db.fileImport.deleteMany({ where: { suplierId: id } });

    await this.db.$executeRaw`
      DELETE FROM "HotelCleaned"
      WHERE id NOT IN (SELECT "hotelId" FROM "HotelSupplier")
    `;

    return this.db.suplier.delete({ where: { id } });
  }

  // ─────────────────────────────
  // GET ROOMS FOR A HOTEL (admin)
  // ─────────────────────────────
  async getRoomsForHotel(hotelId: number, suplierId: number) {
    const hotel = await this.db.hotelCleaned.findUnique({
      where: { id: hotelId },
    });
    if (!hotel) throw new NotFoundException('Hotel not found');

    const rooms = await this.db.roomCleaned.findMany({
      where: {
        hotelId,
        suplierId,  // ← only rooms belonging to this supplier
      },
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        uid: true,
        name: true,
        type: true,
        capacity: true,
        price: true,
        currency: true,
        bedTypes: true,
        equipments: true,
        suplierId: true,
        createdAt: true,
      },
    });

    return {
      hotelName: hotel.name,
      hotelPhoto: hotel.photo,
      rooms,
    };
  }

  // ─────────────────────────────
  // DELETE A ROOM
  // ─────────────────────────────
  async deleteRoom(roomId: number) {
    const room = await this.db.roomCleaned.findUnique({ where: { id: roomId } });
    if (!room) throw new NotFoundException('Room not found');
    return this.db.roomCleaned.delete({ where: { id: roomId } });
  }

  // ─────────────────────────────
  // PROCESS HOTELS FILE
  // ─────────────────────────────
  async processSupplierFile(file: Express.Multer.File, suplierId: number) {
    const flaskBase = process.env.FLASK_URL || 'http://127.0.0.1:5000';
    const flaskUrl = `${flaskBase.replace(/\/$/, '')}/process`;
    console.log('🚀 Sending hotels file to Flask:', flaskUrl);
    return this._callFlask(file, suplierId, flaskUrl, true);
  }

  // ─────────────────────────────
  // PROCESS ROOMS FILE
  // ─────────────────────────────
  async processRoomsFile(file: Express.Multer.File, suplierId: number) {
    const flaskBase = process.env.FLASK_URL || 'http://127.0.0.1:5000';
    const flaskUrl = `${flaskBase.replace(/\/$/, '')}/process-rooms`;
    console.log('🚀 Sending rooms file to Flask:', flaskUrl);
    return this._callFlask(file, suplierId, flaskUrl, false);
  }

  // ─────────────────────────────
  // SHARED FLASK CALLER
  // ─────────────────────────────
  private async _callFlask(
    file: Express.Multer.File,
    suplierId: number,
    flaskUrl: string,
    saveImportRecord: boolean,
  ) {
    try {
      const formData = new FormData();
      formData.append('file', file.buffer, {
        filename: file.originalname,
        contentType: file.mimetype,
      });
      formData.append('suplierId', suplierId.toString());

      const response = await lastValueFrom(
        this.httpService.post(flaskUrl, formData, {
          headers: { ...formData.getHeaders() },
          maxBodyLength: Infinity,
          maxContentLength: Infinity,
          timeout: 1000 * 60 * 10,
        }),
      );

      console.log('✅ Flask response:', response.data);

      if (saveImportRecord) {
        const { inserted_count = 0, duplicate_count = 0 } = response.data;
        await this.db.fileImport.create({
          data: {
            fileName: file.originalname,
            status: 'PROCESSED',
            suplierId,
            newRecords: inserted_count,
            duplicates: duplicate_count,
          },
        });
      }

      return response.data;
    } catch (error: any) {
      console.error('❌ FLASK ERROR:', error?.response?.data || error.message);
      throw new InternalServerErrorException(
        error?.response?.data?.error ||
          error?.message ||
          'Flask processing failed',
      );
    }
  }

  // ─────────────────────────────
  // DELETE PENDING
  // ─────────────────────────────
  async deletePendingHotel(uid: string) {
    return this.db.hotelPending.deleteMany({ where: { uid } });
  }

  // ─────────────────────────────────────────────────────────────────────────
  // PUBLIC: supplier hotels for the homepage
  // ─────────────────────────────────────────────────────────────────────────
  async getSupplierHotels(
    search?: string,
    page: number = 1,
    limit: number = 100,
  ) {
    const skip = (page - 1) * limit;

    const where = search
      ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' as const } },
            { cityId: { contains: search, mode: 'insensitive' as const } },
            { country: { contains: search, mode: 'insensitive' as const } },
          ],
        }
      : {};

    const [rawHotels, total] = await Promise.all([
      this.db.hotelCleaned.findMany({
        where,
        skip,
        take: limit,
        select: {
          id: true,
          name: true,
          stars: true,
          address: true,
          cityId: true,
          country: true,
          latitude: true,
          longitude: true,
          uid: true,
          photo: true,
          rooms: {
            where: { suplier: { status: 'ACTIVE' } },
            select: {
              id: true,
              name: true,
              type: true,
              capacity: true,
              price: true,
              currency: true,
              bedTypes: true,
              equipments: true,
              suplierId: true,
              suplier: {
                select: { id: true, name: true, status: true },
              },
            },
          },
          suppliers: {
            where: { suplier: { status: 'ACTIVE' } },
            include: {
              suplier: {
                select: { id: true, name: true, code: true, status: true },
              },
            },
          },
        },
        orderBy: { name: 'asc' },
      }),
      this.db.hotelCleaned.count({ where }),
    ]);

    const hotels = rawHotels.filter((h) => h.rooms.length > 0);

    return { hotels, total, page, limit, totalPages: Math.ceil(total / limit) };
  }
}