import { PartialType } from '@nestjs/mapped-types';
import { CreateDashboardAgenceDto } from './create-dashboard-agence.dto';

export class UpdateDashboardAgenceDto extends PartialType(CreateDashboardAgenceDto) {}
