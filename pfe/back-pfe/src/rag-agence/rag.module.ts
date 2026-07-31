// rag-agence/rag.module.ts

import { Module } from '@nestjs/common';
import { RagController } from './controllers/rag.controller';
import { RagService } from './services/rag.service';
import { EmbeddingService } from './services/embedding.service';
import { VectorService } from './services/vector.service';

@Module({
  controllers: [RagController],
  providers: [RagService, EmbeddingService, VectorService],
})
export class RagModule {}