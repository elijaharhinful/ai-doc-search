export interface VectorData {
  id: string;
  vector: number[];
  metadata: {
    documentId: string;
    chunkId: string;
    text: string;
    chunkIndex: number;
    [key: string]: any;
  };
}

export interface SearchResult {
  id: string;
  score: number; // Similarity score
  metadata: any;
}

export abstract class VectorDbService {
  abstract initialize(): Promise<void>;
  abstract upsertVectors(vectors: VectorData[]): Promise<void>;
  abstract search(queryVector: number[], topK: number): Promise<SearchResult[]>;
  abstract deleteByDocumentId(documentId: string): Promise<void>;
}
