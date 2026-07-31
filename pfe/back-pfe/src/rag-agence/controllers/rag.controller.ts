// rag-agence/controllers/rag.controller.ts

import { Controller, Post, Body } from '@nestjs/common';
import { RagService } from '../services/rag.service';

@Controller('api/rag-agence')
export class RagController {
  constructor(private rag: RagService) {}

  @Post('ask')
  async ask(@Body() body: { message: string }) {
    return this.rag.ask(body.message);
  }
}