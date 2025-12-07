import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ChromaClient, Collection } from 'chromadb';
import { VectorDbService, VectorData, SearchResult } from './vector-db.service';

@Injectable()
export class ChromaDbService extends VectorDbService implements OnModuleInit {
  private readonly logger = new Logger(ChromaDbService.name);
  private client: ChromaClient;
  private collection: Collection;
  private collectionName: string;

  constructor(private readonly configService: ConfigService) {
    super();
    this.collectionName = this.configService.get<string>('vectorDb.chromadb.collection', 'documents');
  }

  async onModuleInit() {
    await this.initialize();
  }

  async initialize(): Promise<void> {
    const url = this.configService.get<string>('vectorDb.chromadb.url');
    if (!url) {
       this.logger.warn('ChromaDB URL not configured.');
       return;
    }
    
    this.client = new ChromaClient({ path: url });
    
    try {
        this.collection = await this.client.getOrCreateCollection({
            name: this.collectionName,
             // distance function can be l2, ip (inner product), or cosine
             metadata: { "hnsw:space": "cosine" } 
        });
        this.logger.log(`ChromaDB initialized with collection: ${this.collectionName}`);
    } catch (e) {
        this.logger.error(`Failed to connect to ChromaDB: ${e.message}`);
    }
  }

  async upsertVectors(vectors: VectorData[]): Promise<void> {
    if (!this.collection) await this.initialize();

    const ids = vectors.map(v => v.id);
    const embeddings = vectors.map(v => v.vector);
    const metadatas = vectors.map(v => v.metadata);
    // documents content is optional if using embeddings directly, 
    // but useful to store text if we want chroma to handle it. 
    // We already store text in Postgres/TypeORM, but storing here can be redundancy.
    // Let's pass empty strings or the textMetadata.
    const documents = vectors.map(v => v.metadata.text as string || '');

    await this.collection.upsert({
      ids,
      embeddings,
      metadatas,
      documents
    });
  }

  async search(queryVector: number[], topK: number): Promise<SearchResult[]> {
    if (!this.collection) await this.initialize();

    const results = await this.collection.query({
      queryEmbeddings: [queryVector],
      nResults: topK,
    });

    // results structure: { ids: [[]], distances: [[]], metadatas: [[]] }
    // We take the first result since we only sent one query vector
    const matches: SearchResult[] = [];
    const ids = results.ids[0];
    const distances = results.distances ? results.distances[0] : null;
    const metadatas = results.metadatas[0];

    for (let i = 0; i < ids.length; i++) {
        // Chroma returns distances? Converting to score (similarity) depends on metric.
        // For cosine distance: score = 1 - distance
        const dist = distances ? distances[i] : null;
        const score = dist !== null ? (1 - dist) : 0; 
        
        matches.push({
            id: ids[i],
            score: score,
            metadata: metadatas[i]
        });
    }

    return matches;
  }

  async deleteByDocumentId(documentId: string): Promise<void> {
      if (!this.collection) await this.initialize();
      
      await this.collection.delete({
          where: { documentId: documentId }
      });
  }
}
