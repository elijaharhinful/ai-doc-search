import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Pinecone } from '@pinecone-database/pinecone';
import { VectorDbService, VectorData, SearchResult } from './vector-db.service';

@Injectable()
export class PineconeService extends VectorDbService implements OnModuleInit {
  private readonly logger = new Logger(PineconeService.name);
  private pinecone: Pinecone;
  private indexName: string;

  constructor(private readonly configService: ConfigService) {
    super();
    this.indexName = this.configService.get<string>('vectorDb.pinecone.indexName') || 'doc-search';
  }

  async onModuleInit() {
    await this.initialize();
  }

  async initialize(): Promise<void> {
    const apiKey = this.configService.get<string>('vectorDb.pinecone.apiKey');
    if (!apiKey) {
      this.logger.warn('Pinecone API key not found. Pinecone service will not function correctly.');
      return;
    }

    this.pinecone = new Pinecone({
      apiKey: apiKey,
    });
    
    // Check if index exists, else create it?
    // Usually indices are created ahead of time or we can list and create.
    // Index creation is async and takes time, best to assume it exists or fail helpfuly.
    try {
        const indexList = await this.pinecone.listIndexes();
        const exists = indexList.indexes?.some(i => i.name === this.indexName);
        if (!exists) {
             this.logger.warn(`Pinecone Index ${this.indexName} does not exist. Please create it manually with dimension 1536 (OpenAI).`);
        } else {
            this.logger.log(`Pinecone service initialized with index: ${this.indexName}`);
        }
    } catch (e) {
        this.logger.error(`Failed to connect to Pinecone: ${e.message}`);
    }
  }

  async upsertVectors(vectors: VectorData[]): Promise<void> {
    const index = this.pinecone.index(this.indexName);
    
    // Pinecone upsert format: { id, values, metadata }
    const records = vectors.map(v => ({
      id: v.id,
      values: v.vector,
      metadata: v.metadata, 
    }));

    // Pinecone recommends batches of 100 or so. 
    // If vectors length is large, we should batch.
    const batchSize = 100;
    for (let i = 0; i < records.length; i += batchSize) {
      const batch = records.slice(i, i + batchSize);
      await index.upsert(batch);
    }
  }

  async search(queryVector: number[], topK: number): Promise<SearchResult[]> {
    const index = this.pinecone.index(this.indexName);
    const results = await index.query({
      vector: queryVector,
      topK: topK,
      includeMetadata: true,
    });

    return results.matches.map(match => ({
      id: match.id,
      score: match.score || 0,
      metadata: match.metadata,
    }));
  }

  async deleteByDocumentId(documentId: string): Promise<void> {
    const index = this.pinecone.index(this.indexName);
    // Delete by metadata filter is supported in Pinecone
    await index.deleteMany({
        documentId: { $eq: documentId }
    });
  }
}
