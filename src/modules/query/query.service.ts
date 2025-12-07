import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { Query } from './entities/query.entity';
import { Chunk } from '../documents/entities/chunk.entity';
import { Document } from '../documents/entities/document.entity';
import { OpenRouterEmbeddingsService } from '../embeddings/openrouter-embeddings.service';
import { VectorDbService } from '../vector-db/vector-db.service';
import { OpenRouterLLMService } from '../llm/openrouter-llm.service';
import { QueryRequestDto } from './dto/query-request.dto';
import { QueryResponseDto } from './dto/query-response.dto';

@Injectable()
export class QueryService {
  private readonly logger = new Logger(QueryService.name);

  constructor(
    @InjectRepository(Query)
    private readonly queryRepository: Repository<Query>,
    @InjectRepository(Chunk)
    private readonly chunkRepository: Repository<Chunk>,
    private readonly embeddingsService: OpenRouterEmbeddingsService,
    private readonly vectorDbService: VectorDbService,
    private readonly llmService: OpenRouterLLMService,
    private readonly configService: ConfigService,
  ) {}

  async executeQuery(dto: QueryRequestDto): Promise<QueryResponseDto> {
    const startTime = Date.now();
    
    // 1. Generate embedding for user question
    const questionEmbedding = await this.embeddingsService.generateEmbedding(dto.question);
    
    // 2. Search vector DB
    const topK = dto.topK || 5;
    const searchResults = await this.vectorDbService.search(questionEmbedding, topK);
    
    if (searchResults.length === 0) {
        return {
            answer: "No relevant documents found.",
            chunksUsed: [],
            modelUsed: this.configService.get<string>('openrouter.llmModel') || 'unknown',
            tokensUsed: 0,
            processingTimeMs: Date.now() - startTime
        };
    }

    // 3. Fetch chunk details from database
    const vectorIds = searchResults.map(r => r.id);
    const chunks = await this.chunkRepository.find({
      where: { vectorId: In(vectorIds) },
      relations: ['document']
    });
    
    // 4. Build context
    const orderedChunks = searchResults.map(result => {
        const chunk = chunks.find(c => c.vectorId === result.id);
        if (!chunk) {
            return {
             text: result.metadata?.text as string || '',
             score: result.score,
             originalName: result.metadata?.originalName || 'Unknown',
             chunkId: result.id,
             documentId: result.metadata?.documentId
            };
        }
        return {
            ...chunk,
            score: result.score,
            text: chunk.text,
            originalName: chunk.document?.originalName
        };
    }).filter(c => c && c.text);

    const contextTexts = orderedChunks.map(c => c.text);
    
    // 5. Generate Answer
    const { answer, tokensUsed } = await this.llmService.generateAnswer({
      question: dto.question,
      context: contextTexts
    });
    
    // 6. Format chunks used
    const chunksUsedDto = orderedChunks.map((c: any) => ({
        chunkId: c.id || c.chunkId,
        documentId: c.documentId,
        documentName: c.originalName || 'Unknown',
        text: c.text,
        score: c.score,
        chunkIndex: c.chunkIndex || 0
    }));

    // 7. Save Query Log (async)
    const modelUsed = this.configService.get<string>('openrouter.llmModel') || 'unknown';
    const queryLog = new Query();
    queryLog.question = dto.question;
    queryLog.answer = answer;
    queryLog.chunksUsed = chunksUsedDto;
    queryLog.modelUsed = modelUsed;
    queryLog.tokensUsed = tokensUsed;
    
    this.queryRepository.save(queryLog).catch(e => 
        this.logger.error(`Failed to save query log: ${e.message}`)
    );

    return {
      answer,
      chunksUsed: chunksUsedDto,
      modelUsed,
      tokensUsed,
      processingTimeMs: Date.now() - startTime
    };
  }
}
