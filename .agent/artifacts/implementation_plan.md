# AI-Powered Document Search & RAG Query Service - Implementation Plan

## Project Overview
Build a NestJS backend service that implements Retrieval-Augmented Generation (RAG) for document search using OpenRouter for embeddings/LLM and a vector database (Pinecone or ChromaDB) for semantic search.

---

## Technology Stack

### Core Framework
- **NestJS**: TypeScript-based Node.js framework with built-in dependency injection, modular architecture, and excellent API development support

### AI/ML Services
- **OpenRouter**: Unified API for accessing multiple LLM providers
  - Embedding model: `text-embedding-3-small` or `text-embedding-ada-002`
  - LLM model: `gpt-4-turbo-preview` or `claude-3-sonnet`

### Vector Database (Choose One)
- **Option A - Pinecone**: Managed vector database (cloud-based, easier setup)
- **Option B - ChromaDB**: Open-source, can run locally or self-hosted

### Document Processing
- **pdfjs-dist**: PDF text extraction
- **mammoth**: DOCX text extraction
- **tiktoken** or **gpt-tokenizer**: Token counting for chunking

### Database
- **PostgreSQL** with **TypeORM**: Store document metadata, chunk references, and user data

### File Storage
- **Local filesystem** (development) or **AWS S3/MinIO** (production)

### Additional Libraries
- **class-validator** & **class-transformer**: Request validation
- **@nestjs/swagger**: API documentation
- **multer**: File upload handling

---

## Database Schema Design

### TypeORM Entities

```typescript
// document.entity.ts
@Entity()
export class Document {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  filename: string;

  @Column()
  originalName: string;

  @Column()
  fileType: string;

  @Column()
  fileSize: number;

  @Column()
  filePath: string;

  @CreateDateColumn()
  uploadedAt: Date;

  @Column('text')
  rawText: string;

  @Column()
  totalTokens: number;

  @Column('json', { nullable: true })
  metadata: any;

  @OneToMany(() => Chunk, chunk => chunk.document)
  chunks: Chunk[];
}

// chunk.entity.ts
@Entity()
export class Chunk {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  documentId: string;

  @ManyToOne(() => Document, document => document.chunks, { onDelete: 'CASCADE' })
  document: Document;

  @Column('text')
  text: string;

  @Column()
  chunkIndex: number;

  @Column()
  tokenCount: number;

  @Column({ unique: true })
  vectorId: string;

  @Column({ nullable: true })
  startPosition: number;

  @Column({ nullable: true })
  endPosition: number;

  @CreateDateColumn()
  createdAt: Date;
}

// query.entity.ts
@Entity()
export class Query {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('text')
  question: string;

  @Column('text')
  answer: string;

  @Column('json')
  chunksUsed: any;

  @Column()
  modelUsed: string;

  @Column({ nullable: true })
  tokensUsed: number;

  @CreateDateColumn()
  createdAt: Date;
}
```

---

## Project Structure

```
src/
├── app.module.ts
├── main.ts
├── config/
│   ├── configuration.ts          # Environment config
│   └── validation.schema.ts      # Env validation
├── common/
│   ├── decorators/
│   ├── filters/
│   ├── guards/
│   ├── interceptors/
│   └── pipes/
├── modules/
│   ├── documents/
│   │   ├── documents.module.ts
│   │   ├── documents.controller.ts
│   │   ├── documents.service.ts
│   │   ├── dto/
│   │   │   ├── upload-document.dto.ts
│   │   │   ├── document-response.dto.ts
│   │   │   └── document-list.dto.ts
│   │   └── entities/
│   │       └── document.entity.ts
│   ├── query/
│   │   ├── query.module.ts
│   │   ├── query.controller.ts
│   │   ├── query.service.ts
│   │   └── dto/
│   │       ├── query-request.dto.ts
│   │       └── query-response.dto.ts
│   ├── vector-db/
│   │   ├── vector-db.module.ts
│   │   ├── vector-db.service.ts          # Abstract interface
│   │   ├── pinecone.service.ts           # Pinecone implementation
│   │   └── chromadb.service.ts           # ChromaDB implementation
│   ├── embeddings/
│   │   ├── embeddings.module.ts
│   │   └── openrouter-embeddings.service.ts
│   ├── llm/
│   │   ├── llm.module.ts
│   │   └── openrouter-llm.service.ts
│   ├── text-processing/
│   │   ├── text-processing.module.ts
│   │   ├── text-extraction.service.ts    # PDF/DOCX/TXT extraction
│   │   ├── text-chunking.service.ts      # Smart chunking logic
│   │   └── tokenizer.service.ts          # Token counting
│   └── storage/
│       ├── storage.module.ts
│       └── storage.service.ts            # File storage abstraction
└── prisma/
    ├── schema.prisma
    └── migrations/
```

---

## Implementation Phases

### Phase 1: Project Setup & Configuration
**Duration**: 1-2 hours

#### Tasks:
1. **Initialize NestJS Project**
   ```bash
   npm i -g @nestjs/cli
   nest new ai-doc-search
   cd ai-doc-search
   ```

2. **Install Core Dependencies**
   ```bash
   # Core
   npm install @nestjs/config @nestjs/swagger class-validator class-transformer
   
   # Database
   npm install @nestjs/typeorm typeorm pg
   
   # File handling
   npm install multer @nestjs/platform-express
   npm install @types/multer -D
   
   # Document processing
   npm install pdfjs-dist mammoth
   npm install gpt-tokenizer
   
   # OpenRouter/LLM
   npm install openai  # OpenRouter uses OpenAI SDK format
   npm install axios
   ```

3. **Install Vector DB SDK** (Choose one)
   ```bash
   # Option A: Pinecone
   npm install @pinecone-database/pinecone
   
   # Option B: ChromaDB
   npm install chromadb
   ```

4. **Setup TypeORM**
   - Configure `typeorm.config.ts` or `app.module.ts` with database connection options
   - Create entities in `src/modules/*/entities/`
   - Update `.env` with database credentials

5. **Environment Configuration**
   Create `.env` file:
   ```env
   # Database
   DATABASE_URL="postgresql://user:password@localhost:5432/ai_doc_search"
   
   # OpenRouter
   OPENROUTER_API_KEY="your-api-key"
   OPENROUTER_EMBEDDING_MODEL="openai/text-embedding-3-small"
   OPENROUTER_LLM_MODEL="openai/gpt-4-turbo-preview"
   
   # Vector DB - Pinecone
   PINECONE_API_KEY="your-pinecone-key"
   PINECONE_ENVIRONMENT="us-east-1"
   PINECONE_INDEX_NAME="doc-search"
   
   # Vector DB - ChromaDB (alternative)
   CHROMADB_URL="http://localhost:8000"
   CHROMADB_COLLECTION="documents"
   
   # Storage
   UPLOAD_DIR="./uploads"
   MAX_FILE_SIZE=10485760  # 10MB
   
   # RAG Settings
   CHUNK_SIZE=500
   CHUNK_OVERLAP=50
   TOP_K_RESULTS=5
   
   # Server
   PORT=3000
   ```

6. **Create Configuration Module**
   - Implement `config/configuration.ts` with typed config
   - Add validation schema for environment variables

---

### Phase 2: Database & Storage Setup
**Duration**: 1-2 hours

#### Tasks:
1. **Define TypeORM Entities**
   - Create entity files in respective modules
   - Configure synchronization (dev) or migrations (prod)
   - Ensure relationships are correctly defined
   ```

2. **Create Storage Module**
   - Implement `StorageService` for file upload/retrieval
   - Support local filesystem (with future S3 extensibility)
   - Methods:
     - `saveFile(file: Express.Multer.File): Promise<string>`
     - `getFile(path: string): Promise<Buffer>`
     - `deleteFile(path: string): Promise<void>`

3. **Setup Upload Directory**
   - Create uploads folder structure
   - Implement file naming strategy (UUID-based)

---

### Phase 3: Text Processing Module
**Duration**: 2-3 hours

#### Tasks:
1. **Text Extraction Service**
   - Implement `extractTextFromPDF(buffer: Buffer): Promise<string>` (using pdfjs-dist)
   - Implement `extractTextFromDOCX(buffer: Buffer): Promise<string>`
   - Implement `extractTextFromTXT(buffer: Buffer): Promise<string>`
   - Add error handling for corrupted files

2. **Tokenizer Service**
   - Implement `countTokens(text: string): number`
   - Use `gpt-tokenizer` for accurate token counting
   - Cache tokenizer instance for performance

3. **Text Chunking Service**
   - Implement smart chunking algorithm:
     ```typescript
     interface ChunkOptions {
       maxTokens: number;
       overlap: number;
       preserveSentences?: boolean;
     }
     
     chunkText(text: string, options: ChunkOptions): Chunk[]
     ```
   - Strategy:
     - Split by paragraphs first
     - If paragraph > maxTokens, split by sentences
     - If sentence > maxTokens, split by tokens
     - Add overlap between chunks for context continuity
   - Return chunks with metadata (position, token count)

---

### Phase 4: Embeddings & Vector DB Module
**Duration**: 3-4 hours

#### Tasks:
1. **OpenRouter Embeddings Service**
   - Create service to call OpenRouter embedding API
   - Methods:
     ```typescript
     generateEmbedding(text: string): Promise<number[]>
     generateBatchEmbeddings(texts: string[]): Promise<number[][]>
     ```
   - Implement retry logic and rate limiting
   - Add error handling for API failures

2. **Vector DB Service (Abstract Interface)**
   ```typescript
   interface VectorDBService {
     initialize(): Promise<void>;
     upsertVectors(vectors: VectorData[]): Promise<void>;
     search(queryVector: number[], topK: number): Promise<SearchResult[]>;
     deleteByDocumentId(documentId: string): Promise<void>;
   }
   
   interface VectorData {
     id: string;
     vector: number[];
     metadata: {
       documentId: string;
       chunkId: string;
       text: string;
       chunkIndex: number;
     };
   }
   
   interface SearchResult {
     id: string;
     score: number;
     metadata: any;
   }
   ```

3. **Pinecone Implementation**
   - Initialize Pinecone client
   - Create index if not exists (dimension: 1536 for OpenAI embeddings)
   - Implement all interface methods
   - Add namespace support for multi-tenancy (future)

4. **ChromaDB Implementation** (Alternative)
   - Initialize ChromaDB client
   - Create collection if not exists
   - Implement all interface methods
   - Use cosine similarity for search

5. **Vector DB Module Configuration**
   - Use factory pattern to inject correct implementation based on env
   - Allow switching between Pinecone/ChromaDB via config

---

### Phase 5: Documents Module - Upload Endpoint
**Duration**: 3-4 hours

#### Tasks:
1. **Create DTOs**
   ```typescript
   // upload-document.dto.ts
   export class UploadDocumentDto {
     @ApiProperty({ type: 'string', format: 'binary' })
     file: Express.Multer.File;
     
     @IsOptional()
     @IsObject()
     metadata?: Record<string, any>;
   }
   
   // document-response.dto.ts
   export class DocumentResponseDto {
     id: string;
     filename: string;
     originalName: string;
     fileType: string;
     fileSize: number;
     uploadedAt: Date;
     totalTokens: number;
     chunkCount: number;
     metadata?: any;
   }
   ```

2. **Documents Controller**
   ```typescript
   @Controller('documents')
   @ApiTags('Documents')
   export class DocumentsController {
     @Post('upload')
     @UseInterceptors(FileInterceptor('file'))
     @ApiConsumes('multipart/form-data')
     async uploadDocument(
       @UploadedFile() file: Express.Multer.File,
       @Body() dto: UploadDocumentDto,
     ): Promise<DocumentResponseDto> {
       // Implementation in service
     }
   }
   ```

3. **Documents Service - Upload Logic**
   ```typescript
   async uploadDocument(file: Express.Multer.File, metadata?: any): Promise<DocumentResponseDto> {
     // 1. Validate file type (PDF, DOCX, TXT)
     // 2. Save file to storage
     // 3. Extract text based on file type
     // 4. Count tokens
     // 5. Chunk text
     // 6. Generate embeddings for each chunk
     // 7. Store chunks in vector DB
     // 8. Save document metadata to PostgreSQL
     // 9. Save chunk references to PostgreSQL
     // 10. Return response
   }
   ```

4. **Detailed Implementation Steps**
   - **Step 1**: Validate file type and size
   - **Step 2**: Save file using `StorageService`
   - **Step 3**: Extract text using `TextExtractionService`
   - **Step 4**: Count tokens using `TokenizerService`
   - **Step 5**: Chunk text using `TextChunkingService`
   - **Step 6**: Generate embeddings using `EmbeddingsService` (batch processing)
   - **Step 7**: Upsert vectors to vector DB with metadata
   - **Step 8**: Create document record in Prisma
   - **Step 9**: Create chunk records in Prisma with vectorId references
   - **Step 10**: Return formatted response with chunk count

5. **Error Handling**
   - Implement transaction rollback if any step fails
   - Clean up uploaded file if processing fails
   - Remove vectors from vector DB if database save fails
   - Provide detailed error messages

6. **Optimization**
   - Process embeddings in batches (e.g., 20 chunks at a time)
   - Consider background job queue for large documents (Bull/BullMQ)
   - Add progress tracking for long-running uploads

---

### Phase 6: Query Module - RAG Endpoint
**Duration**: 3-4 hours

#### Tasks:
1. **Create DTOs**
   ```typescript
   // query-request.dto.ts
   export class QueryRequestDto {
     @IsString()
     @IsNotEmpty()
     @ApiProperty({ example: 'What is the main topic of the document?' })
     question: string;
     
     @IsOptional()
     @IsInt()
     @Min(1)
     @Max(10)
     @ApiProperty({ default: 5 })
     topK?: number;
   }
   
   // query-response.dto.ts
   export class ChunkUsedDto {
     chunkId: string;
     documentId: string;
     documentName: string;
     text: string;
     score: number;
     chunkIndex: number;
   }
   
   export class QueryResponseDto {
     answer: string;
     chunksUsed: ChunkUsedDto[];
     modelUsed: string;
     tokensUsed?: number;
     processingTimeMs: number;
   }
   ```

2. **LLM Service (OpenRouter)**
   ```typescript
   interface RAGPromptData {
     question: string;
     context: string[];
   }
   
   async generateAnswer(promptData: RAGPromptData): Promise<{
     answer: string;
     tokensUsed: number;
   }> {
     // Build RAG prompt
     // Call OpenRouter LLM API
     // Return answer and token usage
   }
   ```

3. **Query Controller**
   ```typescript
   @Controller('query')
   @ApiTags('Query')
   export class QueryController {
     @Post()
     async query(@Body() dto: QueryRequestDto): Promise<QueryResponseDto> {
       // Implementation in service
     }
   }
   ```

4. **Query Service - RAG Logic**
   ```typescript
   async executeQuery(dto: QueryRequestDto): Promise<QueryResponseDto> {
     const startTime = Date.now();
     
     // 1. Generate embedding for user question
     const questionEmbedding = await this.embeddingsService.generateEmbedding(dto.question);
     
     // 2. Search vector DB for top-K similar chunks
     const topK = dto.topK || 5;
     const searchResults = await this.vectorDbService.search(questionEmbedding, topK);
     
     // 3. Fetch chunk details from database
     const chunks = await this.prisma.chunk.findMany({
       where: { vectorId: { in: searchResults.map(r => r.id) } },
       include: { document: true }
     });
     
     // 4. Build context from chunks (preserve order by score)
     const context = searchResults.map(result => {
       const chunk = chunks.find(c => c.vectorId === result.id);
       return chunk.text;
     });
     
     // 5. Generate answer using LLM with RAG prompt
     const { answer, tokensUsed } = await this.llmService.generateAnswer({
       question: dto.question,
       context
     });
     
     // 6. Format chunks used for response
     const chunksUsed = searchResults.map(result => {
       const chunk = chunks.find(c => c.vectorId === result.id);
       return {
         chunkId: chunk.id,
         documentId: chunk.documentId,
         documentName: chunk.document.originalName,
         text: chunk.text,
         score: result.score,
         chunkIndex: chunk.chunkIndex
       };
     });
     
     // 7. Save query to database for analytics
     await this.prisma.query.create({
       data: {
         question: dto.question,
         answer,
         chunksUsed: chunksUsed,
         modelUsed: process.env.OPENROUTER_LLM_MODEL,
         tokensUsed
       }
     });
     
     // 8. Return response
     return {
       answer,
       chunksUsed,
       modelUsed: process.env.OPENROUTER_LLM_MODEL,
       tokensUsed,
       processingTimeMs: Date.now() - startTime
     };
   }
   ```

5. **RAG Prompt Engineering**
   ```typescript
   private buildRAGPrompt(question: string, context: string[]): string {
     return `You are a helpful AI assistant. Answer the user's question based on the provided context.
     
Context:
${context.map((c, i) => `[${i + 1}] ${c}`).join('\n\n')}

Question: ${question}

Instructions:
- Answer based ONLY on the provided context
- If the context doesn't contain enough information, say so
- Be concise but comprehensive
- Cite which context sections you used (e.g., [1], [2])

Answer:`;
   }
   ```

---

### Phase 7: Documents Module - List & Detail Endpoints
**Duration**: 1-2 hours

#### Tasks:
1. **List Documents Endpoint**
   ```typescript
   @Get()
   async listDocuments(
     @Query('page') page: number = 1,
     @Query('limit') limit: number = 10,
   ): Promise<PaginatedDocumentsDto> {
     // Return paginated list of documents with chunk counts
   }
   ```

2. **Get Document Detail Endpoint**
   ```typescript
   @Get(':id')
   async getDocument(@Param('id') id: string): Promise<DocumentDetailDto> {
     // Return document with full text, chunks, and metadata
   }
   ```

3. **DTOs**
   ```typescript
   export class DocumentDetailDto extends DocumentResponseDto {
     rawText: string;
     chunks: ChunkDetailDto[];
   }
   
   export class ChunkDetailDto {
     id: string;
     text: string;
     chunkIndex: number;
     tokenCount: number;
     startPosition?: number;
     endPosition?: number;
   }
   
   export class PaginatedDocumentsDto {
     documents: DocumentResponseDto[];
     total: number;
     page: number;
     limit: number;
     totalPages: number;
   }
   ```

4. **Service Implementation**
   - Implement pagination logic
   - Include chunk counts in list view
   - Optimize queries with Prisma includes

---

### Phase 8: API Documentation & Validation
**Duration**: 1-2 hours

#### Tasks:
1. **Swagger Setup**
   - Configure Swagger in `main.ts`
   - Add API tags and descriptions
   - Document all endpoints with examples

2. **Global Validation**
   - Setup global validation pipe
   - Add custom validation decorators if needed
   - Implement file type validator

3. **Error Handling**
   - Create global exception filter
   - Define custom exceptions (DocumentNotFound, InvalidFileType, etc.)
   - Return consistent error responses

4. **Request/Response Interceptors**
   - Add logging interceptor
   - Add response transformation interceptor
   - Add request timing interceptor

---

### Phase 9: Testing
**Duration**: 2-3 hours

#### Tasks:
1. **Unit Tests**
   - Test text extraction for each file type
   - Test chunking algorithm
   - Test embedding generation
   - Test RAG prompt building

2. **Integration Tests**
   - Test full upload flow
   - Test query flow
   - Test error scenarios

3. **E2E Tests**
   - Test complete user journeys
   - Test with real files
   - Test edge cases (empty files, large files, etc.)

4. **Manual Testing**
   - Upload various document types
   - Test queries with different complexity
   - Verify chunk retrieval accuracy
   - Check similarity scores

---

### Phase 10: Optimization & Production Readiness
**Duration**: 2-3 hours

#### Tasks:
1. **Performance Optimization**
   - Add caching for embeddings (Redis)
   - Implement batch processing for large documents
   - Add request rate limiting
   - Optimize database queries

2. **Security**
   - Add file upload validation (magic bytes check)
   - Sanitize file names
   - Add authentication/authorization (JWT)
   - Implement API key management

3. **Monitoring & Logging**
   - Add structured logging (Winston/Pino)
   - Implement health check endpoint
   - Add metrics collection (Prometheus)
   - Setup error tracking (Sentry)

4. **Documentation**
   - Write README with setup instructions
   - Document environment variables
   - Add API usage examples
   - Create deployment guide

5. **Docker Setup**
   - Create Dockerfile
   - Create docker-compose.yml with PostgreSQL
   - Add ChromaDB container (if using ChromaDB)

---

## API Endpoints Summary

### 1. POST /documents/upload
**Request:**
```typescript
Content-Type: multipart/form-data

file: <binary>
metadata: { "author": "John Doe", "category": "research" }
```

**Response:**
```json
{
  "id": "uuid",
  "filename": "stored-filename.pdf",
  "originalName": "research-paper.pdf",
  "fileType": "pdf",
  "fileSize": 1024000,
  "uploadedAt": "2024-01-01T00:00:00Z",
  "totalTokens": 5000,
  "chunkCount": 10,
  "metadata": { "author": "John Doe", "category": "research" }
}
```

### 2. POST /query
**Request:**
```json
{
  "question": "What are the main findings of the research?",
  "topK": 5
}
```

**Response:**
```json
{
  "answer": "Based on the research, the main findings are...",
  "chunksUsed": [
    {
      "chunkId": "uuid",
      "documentId": "uuid",
      "documentName": "research-paper.pdf",
      "text": "The study found that...",
      "score": 0.92,
      "chunkIndex": 3
    }
  ],
  "modelUsed": "openai/gpt-4-turbo-preview",
  "tokensUsed": 450,
  "processingTimeMs": 1200
}
```

### 3. GET /documents
**Query Params:** `?page=1&limit=10`

**Response:**
```json
{
  "documents": [...],
  "total": 50,
  "page": 1,
  "limit": 10,
  "totalPages": 5
}
```

### 4. GET /documents/:id
**Response:**
```json
{
  "id": "uuid",
  "filename": "stored-filename.pdf",
  "originalName": "research-paper.pdf",
  "fileType": "pdf",
  "fileSize": 1024000,
  "uploadedAt": "2024-01-01T00:00:00Z",
  "totalTokens": 5000,
  "chunkCount": 10,
  "rawText": "Full extracted text...",
  "chunks": [
    {
      "id": "uuid",
      "text": "Chunk text...",
      "chunkIndex": 0,
      "tokenCount": 500,
      "startPosition": 0,
      "endPosition": 2000
    }
  ],
  "metadata": {}
}
```

---

## Key Implementation Considerations

### 1. Chunking Strategy
- **Fixed-size chunking**: Simple but may break semantic units
- **Sentence-based chunking**: Better semantic preservation
- **Paragraph-based chunking**: Best for structured documents
- **Recommended**: Hybrid approach with overlap for context continuity

### 2. Embedding Model Selection
- **text-embedding-3-small**: Faster, cheaper, good for most use cases
- **text-embedding-3-large**: Higher quality, more expensive
- **Dimension**: Ensure vector DB index matches embedding dimension

### 3. Vector DB Choice
- **Pinecone**: 
  - Pros: Managed, scalable, easy setup
  - Cons: Cost, vendor lock-in
- **ChromaDB**: 
  - Pros: Open-source, free, local development
  - Cons: Self-hosting complexity, scaling considerations

### 4. RAG Prompt Optimization
- Include clear instructions for the LLM
- Add citation requirements
- Handle cases where context is insufficient
- Limit context length to avoid token limits

### 5. Error Handling
- Handle API rate limits gracefully
- Implement retry logic with exponential backoff
- Provide meaningful error messages to users
- Log errors for debugging

### 6. Scalability Considerations
- Use background jobs for large document processing
- Implement caching for frequently accessed data
- Consider sharding for large vector databases
- Add load balancing for high traffic

---

## Estimated Timeline

| Phase | Duration | Cumulative |
|-------|----------|------------|
| 1. Project Setup | 1-2 hours | 2 hours |
| 2. Database & Storage | 1-2 hours | 4 hours |
| 3. Text Processing | 2-3 hours | 7 hours |
| 4. Embeddings & Vector DB | 3-4 hours | 11 hours |
| 5. Upload Endpoint | 3-4 hours | 15 hours |
| 6. Query Endpoint | 3-4 hours | 19 hours |
| 7. List/Detail Endpoints | 1-2 hours | 21 hours |
| 8. Documentation & Validation | 1-2 hours | 23 hours |
| 9. Testing | 2-3 hours | 26 hours |
| 10. Production Readiness | 2-3 hours | 29 hours |

**Total Estimated Time**: 25-30 hours

---

## Next Steps

1. **Review and approve this plan**
2. **Choose vector database** (Pinecone vs ChromaDB)
3. **Setup OpenRouter account** and get API key
4. **Setup vector database** account/instance
5. **Begin Phase 1** - Project initialization

---

## Future Enhancements

- [ ] Multi-user support with authentication
- [ ] Document versioning
- [ ] Advanced search filters (date, metadata, file type)
- [ ] Streaming responses for real-time answers
- [ ] Support for more file types (PPT, HTML, Markdown)
- [ ] Conversation history and follow-up questions
- [ ] Fine-tuning embeddings for domain-specific content
- [ ] Analytics dashboard for query patterns
- [ ] Webhook notifications for document processing
- [ ] Batch query processing
