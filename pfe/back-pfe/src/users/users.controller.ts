import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  ParseIntPipe,
  Request,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { RegisterAgencyDto } from './dto/register-agency.dto';

@Controller('api/users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post('register')
  register(@Body() dto: CreateUserDto) {
    return this.usersService.create(dto);
  }

  @Post('register-agency')
  registerAgency(@Body() body: RegisterAgencyDto) {
    return this.usersService.registerAgencyWithContract(body);
  }

  @Get()
  findAll() {
    return this.usersService.findAll();
  }

  @Get('agencies')
  findAgencies() {
    return this.usersService.findAgencies();
  }

  @Get('agencies/pending')
  getPendingAgencies() {
    return this.usersService.getPendingAgencies();
  }

  @Get('agencies/:id')
  findAgencyById(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.findAgencyById(id);
  }

  @Get('profile/:id')
  getProfile(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.findOne(id);
  }

  @Patch('profile/:id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateUserDto) {
    return this.usersService.update(id, dto);
  }

  @Patch(':id/approve')
  approveAgency(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.approveAgency(id);
  }

  @Patch(':id/status')
  toggleStatus(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.toggleStatus(id);
  }

  @Delete(':id/reject')
rejectAgency(@Param('id', ParseIntPipe) id: number) {
  return this.usersService.rejectAgency(id);
}
  @Delete(':id')
  deleteAccount(@Param('id', ParseIntPipe) id: number, @Request() req: any) {
    return this.usersService.remove(id, req.user || { role: 'ADMIN' });
  }
}