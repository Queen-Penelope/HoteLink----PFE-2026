import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  ParseIntPipe,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  Request,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';

import { FileInterceptor } from '@nestjs/platform-express';
import { AuthGuard } from '../auth/guards/auth.guard';
import { SuplierService } from './suplier.service';
import { CreateSuplierDto } from './dto/create-suplier.dto';

@Controller('api/admin/supliers')
@UseGuards(AuthGuard)
export class SuplierController {
  constructor(private readonly suplierService: SuplierService) {}

  // ── Static / root routes ─────────────────────────────────────────────

  @Post()
  async create(@Body() dto: CreateSuplierDto, @Request() req: any) {
    if (req.user.role !== 'ADMIN') throw new ForbiddenException('Admins only');
    return this.suplierService.create(dto);
  }

  @Get()
  async findAll(@Request() req: any) {
    if (req.user.role !== 'ADMIN') throw new ForbiddenException('Admins only');
    return this.suplierService.findAll();
  }

  // ── Specific static-segment routes (must come before :id wildcards) ──

  @Delete('rooms/:roomId')
  async deleteRoom(
    @Param('roomId', ParseIntPipe) roomId: number,
    @Request() req: any,
  ) {
    if (req.user.role !== 'ADMIN') throw new ForbiddenException('Admins only');
    return this.suplierService.deleteRoom(roomId);
  }

  @Delete('pending/:uid')
  async deletePending(@Param('uid') uid: string, @Request() req: any) {
    if (req.user.role !== 'ADMIN') throw new ForbiddenException('Admins only');
    return this.suplierService.deletePendingHotel(uid);
  }

  // ── Dynamic :id routes ───────────────────────────────────────────────

  @Get(':id')
  async findOne(
    @Param('id', ParseIntPipe) id: number,
    @Query('page') page: string,
    @Query('limit') limit: string,
    @Request() req: any,
  ) {
    if (req.user.role !== 'ADMIN') throw new ForbiddenException('Admins only');
    return this.suplierService.findOne(
      id,
      page ? parseInt(page) : 1,
      limit ? parseInt(limit) : 10,
    );
  }

  @Patch(':id/status')
  async toggleStatus(
    @Param('id', ParseIntPipe) id: number,
    @Request() req: any,
  ) {
    if (req.user.role !== 'ADMIN') throw new ForbiddenException('Admins only');
    return this.suplierService.toggleStatus(id);
  }

  @Delete(':id')
  async delete(
    @Param('id', ParseIntPipe) id: number,
    @Request() req: any,
  ) {
    if (req.user.role !== 'ADMIN') throw new ForbiddenException('Admins only');
    return this.suplierService.deleteSupplier(id);
  }

  // ── Supplier-scoped hotel rooms (supplier id in URL for context) ─────

  @Get(':id/hotels/:hotelId/rooms')
  async getRoomsForHotel(
    @Param('id', ParseIntPipe) id: number,
    @Param('hotelId', ParseIntPipe) hotelId: number,
    @Request() req: any,
  ) {
    if (req.user.role !== 'ADMIN') throw new ForbiddenException('Admins only');
    return this.suplierService.getRoomsForHotel(hotelId, id);
  }

  @Post(':id/import')
  @UseInterceptors(FileInterceptor('file'))
  async importHotels(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile() file: Express.Multer.File,
    @Request() req: any,
  ) {
    if (req.user.role !== 'ADMIN') throw new ForbiddenException('Admins only');
    if (!file) throw new BadRequestException('No file uploaded');
    return this.suplierService.processSupplierFile(file, id);
  }

  @Post(':id/import-rooms')
  @UseInterceptors(FileInterceptor('file'))
  async importRooms(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile() file: Express.Multer.File,
    @Request() req: any,
  ) {
    if (req.user.role !== 'ADMIN') throw new ForbiddenException('Admins only');
    if (!file) throw new BadRequestException('No file uploaded');
    return this.suplierService.processRoomsFile(file, id);
  }
}