// rag-agence/services/vector.service.ts

export class VectorService {
  private vectors: {
    id: number;
    text: string;
    embedding: number[];
  }[] = [];

  add(id: number, text: string, embedding: number[]) {
    this.vectors.push({ id, text, embedding });
  }

  private cosine(a: number[], b: number[]) {
    let dot = 0,
      magA = 0,
      magB = 0;

    for (let i = 0; i < a.length; i++) {
      dot += a[i] * b[i];
      magA += a[i] ** 2;
      magB += b[i] ** 2;
    }

    return dot / (Math.sqrt(magA) * Math.sqrt(magB));
  }

  search(queryEmbedding: number[], topK = 3) {
    return this.vectors
      .map((v) => ({
        ...v,
        score: this.cosine(queryEmbedding, v.embedding),
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, topK);
  }
}