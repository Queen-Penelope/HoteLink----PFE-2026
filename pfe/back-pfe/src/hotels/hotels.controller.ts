import {
  Controller, Get, Post, Body, Patch, Param, Query,
  UseGuards, Request, ParseIntPipe, ForbiddenException, Delete,
  Res, UseInterceptors, UploadedFiles,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import type { Response } from 'express';
import { HotelsService } from './hotels.service';
import { CreateHotelDto } from './dto/create-hotel.dto';
import { AuthGuard } from 'src/auth/guards/auth.guard';
import { SuplierService } from 'src/suplier/suplier.service';
import { HttpService } from '@nestjs/axios';
import { lastValueFrom } from 'rxjs';

const multerMemory = {
  storage: memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
};

@Controller('api/hotels')
export class HotelsController {
  constructor(
    private readonly hotelsService: HotelsService,
    private readonly suplierService: SuplierService,
    private readonly httpService: HttpService, // ✅ added for proxy
  ) {}

  // ─── PUBLIC ──────────────────────────────────────────────────────────────────

  @Get()
  findAll() {
    return this.hotelsService.findAll();
  }

  @Get('supplier-hotels')
  getSupplierHotels(
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.suplierService.getSupplierHotels(
      search,
      page ? parseInt(page) : 1,
      limit ? parseInt(limit) : 100,
    );
  }

  @Get('images/:imageId')
  async serveImage(
    @Param('imageId', ParseIntPipe) imageId: number,
    @Res() res: Response,
  ) {
    const { data, mimeType } = await this.hotelsService.getImageData(imageId);
    res.setHeader('Content-Type', mimeType);
    res.setHeader('Cache-Control', 'public, max-age=31536000');
    res.send(data);
  }

  // ✅ Proxy external supplier images to bypass CORS/Referer restrictions
  @Get('proxy-image')
  async proxyImage(@Query('url') url: string, @Res() res: Response) {
    try {
      const response = await lastValueFrom(
        this.httpService.get(url, {
          responseType: 'arraybuffer',
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            'Referer': 'https://www.booking.com',
            'Accept': 'image/webp,image/apng,image/*,*/*;q=0.8',
          },
        }),
      );
      const contentType = response.headers['content-type'] || 'image/jpeg';
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(Buffer.from(response.data));
    } catch {
      res.status(404).send('Image not found');
    }
  }

  // ─── PRIVATE STATIC ROUTES ───────────────────────────────────────────────────

  @UseGuards(AuthGuard)
  @Get('my-hotels')
  findMyHotels(@Request() req: any) {
    if (req.user.role !== 'AGENCY' && req.user.role !== 'ADMIN') {
      throw new ForbiddenException('Access denied.');
    }
    return this.hotelsService.findMyHotels(req.user.id);
  }

  @UseGuards(AuthGuard)
  @Get('available')
  findAvailable(@Request() req: any) {
    if (req.user.role !== 'AGENCY' && req.user.role !== 'ADMIN') {
      throw new ForbiddenException('Access denied.');
    }
    return this.hotelsService.findAvailableHotels(req.user.id);
  }

  @UseGuards(AuthGuard)
  @Get('archived/all')
  findArchived(@Request() req: any) {
    if (req.user.role !== 'AGENCY' && req.user.role !== 'ADMIN') {
      throw new ForbiddenException('Access denied.');
    }
    return this.hotelsService.findArchivedHotels(req.user.id);
  }

  // ─── PARAM ROUTES (:id) ───────────────────────────────────────────────────────

  @Get(':id/details')
  getDetails(@Param('id', ParseIntPipe) id: number) {
    return this.hotelsService.getHotelDetails(id);
  }

  @UseGuards(AuthGuard)
  @Get(':id/stats')
  getStats(@Param('id', ParseIntPipe) id: number, @Request() req: any) {
    return this.hotelsService.getHotelStats(id, req.user.id);
  }

  @UseGuards(AuthGuard)
  @Get(':id/images')
  listImages(@Param('id', ParseIntPipe) id: number) {
    return this.hotelsService.listImages(id);
  }

  @Get('supplier-hotels/:id')
  getSupplierHotelById(@Param('id', ParseIntPipe) id: number) {
    return this.hotelsService.getSupplierHotelById(id);
  }

  // ── PUBLIC detail — uses findOnePublic which filters archived agency rooms ──
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.hotelsService.findOnePublic(id);
  }

  // ─── PRIVATE WRITE ROUTES ────────────────────────────────────────────────────

  @UseGuards(AuthGuard)
  @Post('add-hotel')
  async create(@Body() dto: CreateHotelDto, @Request() req: any) {
    if (req.user.role !== 'AGENCY' && req.user.role !== 'ADMIN') {
      throw new ForbiddenException('Only agencies or admins can create hotels.');
    }
    return this.hotelsService.create(dto, req.user.id);
  }

  @UseGuards(AuthGuard)
  @Post('link/:id')
  async linkHotel(@Param('id', ParseIntPipe) id: number, @Request() req: any) {
    if (req.user.role !== 'AGENCY' && req.user.role !== 'ADMIN') {
      throw new ForbiddenException('Only agencies or admins can link hotels.');
    }
    return this.hotelsService.linkHotel(id, req.user.id);
  }

  @UseGuards(AuthGuard)
  @Post(':id/images')
  @UseInterceptors(FilesInterceptor('images', 10, multerMemory))
  uploadImages(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFiles() files: Express.Multer.File[],
    @Request() req: any,
  ) {
    const agencyId = req.user.id ?? req.user.sub;
    return this.hotelsService.uploadImages(id, agencyId, files);
  }

  @UseGuards(AuthGuard)
  @Patch(':id')
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: any,
    @Request() req: any,
  ) {
    return this.hotelsService.update(id, dto, req.user.id);
  }

  @UseGuards(AuthGuard)
  @Patch(':id/archive')
  async archive(@Param('id', ParseIntPipe) id: number, @Request() req: any) {
    return this.hotelsService.toggleArchive(id, req.user.id);
  }

  @UseGuards(AuthGuard)
  @Patch(':id/images/reorder')
  reorderImages(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { ids: number[] },
    @Request() req: any,
  ) {
    const agencyId = req.user.id ?? req.user.sub;
    return this.hotelsService.reorderImages(id, agencyId, body.ids);
  }

  @UseGuards(AuthGuard)
  @Delete('images/:imageId')
  deleteImage(
    @Param('imageId', ParseIntPipe) imageId: number,
    @Request() req: any,
  ) {
    const agencyId = req.user.id ?? req.user.sub;
    return this.hotelsService.deleteImage(imageId, agencyId);
  }

  @UseGuards(AuthGuard)
  @Delete(':id')
  async remove(@Param('id', ParseIntPipe) id: number, @Request() req: any) {
    return this.hotelsService.remove(id, req.user.id);
  }
}