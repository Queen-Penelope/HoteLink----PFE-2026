// rag-agence/services/rag.service.ts

import { Injectable, OnModuleInit } from '@nestjs/common';
import { EmbeddingService } from './embedding.service';
import { VectorService } from './vector.service';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class RagService implements OnModuleInit {
  private data!: any[];

  constructor(
    private embedding: EmbeddingService,
    private vector: VectorService,
  ) {}

  async onModuleInit() {
    const filePath = path.join(
      process.cwd(),
      'data/agency.json',
    );

    this.data = JSON.parse(fs.readFileSync(filePath, 'utf-8'));

    for (const item of this.data) {
      const emb = await this.embedding.embed(item.text);
      this.vector.add(item.id, item.text, emb);
    }

    console.log('✅ RAG index loaded');
  }

  async ask(question: string) {
    const queryEmbedding = await this.embedding.embed(question);

    const results = this.vector.search(queryEmbedding, 3);

    const context = results.map((r) => r.text).join('\n');

    return {
      context,
      sources: results,
    };
  }
}