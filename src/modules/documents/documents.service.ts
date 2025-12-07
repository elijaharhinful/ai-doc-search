import { Injectable, Logger, InternalServerErrorException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, EntityManager } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { Document } from './entities/document.entity';
import { Chunk } from './entities/chunk.entity';
import { StorageService } from '../storage/storage.service';
import { TextExtractionService } from '../text-processing/text-extraction.service';
import { TokenizerService } from '../text-processing/tokenizer.service';
import { TextChunkingService } from '../text-processing/text-chunking.service';
import { OpenRouterEmbeddingsService } from '../embeddings/openrouter-embeddings.service';
import { VectorDbService, VectorData } from '../vector-db/vector-db.service';
import { DocumentResponseDto } from './dto/document-response.dto';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class DocumentsService {
  private readonly logger = new Logger(DocumentsService.name);

  constructor(
    @InjectRepository(Document)
    private readonly documentRepository: Repository<Document>,
    @InjectRepository(Chunk)
    private readonly chunkRepository: Repository<Chunk>,
    private readonly storageService: StorageService,
    private readonly textExtractionService: TextExtractionService,
    private readonly tokenizerService: TokenizerService,
    private readonly textChunkingService: TextChunkingService,
    private readonly embeddingsService: OpenRouterEmbeddingsService,
    private readonly vectorDbService: VectorDbService,
    private readonly configService: ConfigService,
    private readonly dataSource: DataSource,
  ) {}

  async uploadDocument(file: Express.Multer.File, metadata?: any): Promise<DocumentResponseDto> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    let savedFilePath: string | null = null;
    let documentId: string | null = null;

    try {
      // 1. Save file to storage
      const { filename, filePath } = await this.storageService.saveFile(file);
      savedFilePath = filename; // Store only filename or relative path if preferred
      
      this.logger.log(`File saved: ${filename}`);

      // 2. Extract text
      const rawText = await this.textExtractionService.extractText(file.buffer, file.mimetype);
      if (!rawText || rawText.length === 0) {
        throw new Error('No text extracted from document');
      }
      this.logger.log(`Extracted ${rawText.length} characters`);

      // 3. Count tokens
      const totalTokens = this.tokenizerService.countTokens(rawText);

      // 4. Create Document Entity (Pending)
      const doc = new Document();
      doc.filename = filename;
      doc.originalName = file.originalname;
      doc.fileType = file.mimetype;
      doc.fileSize = file.size;
      doc.filePath = filePath;
      doc.rawText = rawText;
      doc.totalTokens = totalTokens;
      doc.metadata = metadata;
      
      const savedDoc = await queryRunner.manager.save(doc);
      documentId = savedDoc.id;

      // 5. Chunk Text
      const chunkSize = this.configService.get<number>('CHUNK_SIZE', 500);
      const chunkOverlap = this.configService.get<number>('CHUNK_OVERLAP', 50);
      
      const chunkResults = this.textChunkingService.chunkText(rawText, {
        chunkSize,
        chunkOverlap,
      });
      
      this.logger.log(`Created ${chunkResults.length} chunks`);

      // 6. Generate Embeddings & Upsert to Vector DB
      // We process in batches to avoid rate limits
      const chunksData: Chunk[] = [];
      const vectorDataList: VectorData[] = [];
      const batchSize = 10; // Embeddings batch size
      
      for (let i = 0; i < chunkResults.length; i += batchSize) {
        const batch = chunkResults.slice(i, i + batchSize);
        const batchTexts = batch.map(c => c.text);
        
        const embeddings = await this.embeddingsService.generateBatchEmbeddings(batchTexts);
        
        for (let j = 0; j < batch.length; j++) {
            const chunkRes = batch[j];
            const embedding = embeddings[j];
            const vectorId = uuidv4();
            
            // Prepare DB Chunk Entity
            const chunkEntity = new Chunk();
            chunkEntity.document = savedDoc;
            chunkEntity.text = chunkRes.text;
            chunkEntity.chunkIndex = chunkRes.chunkIndex;
            chunkEntity.tokenCount = chunkRes.tokenCount;
            chunkEntity.vectorId = vectorId;
            // chunkEntity.startPosition = ... (if we tracked it)
            
            chunksData.push(chunkEntity);
            
            // Prepare Vector Data
            vectorDataList.push({
                id: vectorId,
                vector: embedding,
                metadata: {
                    documentId: savedDoc.id,
                    chunkId: vectorId, // Using vectorId as chunk identifier in metadata
                    text: chunkRes.text, // Store text in vector DB too for easier RAG retrieval
                    chunkIndex: chunkRes.chunkIndex,
                    originalName: savedDoc.originalName
                }
            });
        }
      }

      // Upsert to Vector DB
      await this.vectorDbService.upsertVectors(vectorDataList);
      
      // Save Chunks to Postgres
      await queryRunner.manager.save(Chunk, chunksData);

      await queryRunner.commitTransaction();

      this.logger.log(`Document processed successfully: ${savedDoc.id}`);

      return {
        id: savedDoc.id,
        filename: savedDoc.filename,
        originalName: savedDoc.originalName,
        fileType: savedDoc.fileType,
        fileSize: savedDoc.fileSize,
        uploadedAt: savedDoc.uploadedAt,
        totalTokens: savedDoc.totalTokens,
        chunkCount: chunkResults.length,
        metadata: savedDoc.metadata
      };

    } catch (error) {
      this.logger.error(`Error processing document: ${error.message}`, error.stack);
      await queryRunner.rollbackTransaction();
      
      // Cleanup file if saved
      if (savedFilePath) {
          await this.storageService.deleteFile(savedFilePath).catch(e => 
            this.logger.error(`Failed to cleanup file: ${e.message}`)
          );
      }
      
      // If we managed to put vectors but transaction failed (rare if we order correctly, but here we put vectors then commit DB),
      // Ideally we should delete vectors. 
      if (documentId) {
          try {
             await this.vectorDbService.deleteByDocumentId(documentId);
          } catch (e) {
             this.logger.warn(`Failed to cleanup vectors: ${e.message}`);
          }
      }

      throw new InternalServerErrorException(`Failed to process document: ${error.message}`);
    } finally {
      await queryRunner.release();
    }
  }

  async findAll(page: number = 1, limit: number = 10): Promise<{ documents: DocumentResponseDto[]; total: number }> {
    const skip = (page - 1) * limit;
    
    // We want to count chunks as well, which might be expensive if we join every time.
    // For list view, we might not need exact chunk count or we can do a subquery count.
    // Let's rely on relations count or separate query if needed.
    // TypeORM supports relations count? Yes but let's see.
    
    const [docs, total] = await this.documentRepository.findAndCount({
      skip,
      take: limit,
      order: { uploadedAt: 'DESC' },
      relations: ['chunks'], // Eager load chunks just to count them? Might be heavy.
      // Better way: use loadRelationCountAndMap
    });

    // If 'chunks' relation is loaded, mapping is easy.
    // Ideally we optimize this later. For now, let's just map.
    
    const documents = docs.map(doc => ({
        id: doc.id,
        filename: doc.filename,
        originalName: doc.originalName,
        fileType: doc.fileType,
        fileSize: doc.fileSize,
        uploadedAt: doc.uploadedAt,
        totalTokens: doc.totalTokens,
        chunkCount: doc.chunks?.length || 0,
        metadata: doc.metadata
    }));

    return { documents, total };
  }

  async findOne(id: string): Promise<any> {
    const doc = await this.documentRepository.findOne({
      where: { id },
      relations: ['chunks'],
      order: {
          chunks: {
              chunkIndex: 'ASC'
          }
      }
    });
    
    if (!doc) {
        return null;
    }

    // Map chunks to detail DTO
    const chunks = doc.chunks.map(c => ({
        id: c.id,
        text: c.text,
        chunkIndex: c.chunkIndex,
        tokenCount: c.tokenCount,
        startPosition: c.startPosition,
        endPosition: c.endPosition
    }));

    return {
        id: doc.id,
        filename: doc.filename,
        originalName: doc.originalName,
        fileType: doc.fileType,
        fileSize: doc.fileSize,
        uploadedAt: doc.uploadedAt,
        totalTokens: doc.totalTokens,
        chunkCount: chunks.length,
        metadata: doc.metadata,
        rawText: doc.rawText,
        chunks
    };
  }
}
