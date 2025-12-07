import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Document } from './entities/document.entity';
import { Chunk } from './entities/chunk.entity';
import { TextProcessingModule } from '../text-processing/text-processing.module';
import { EmbeddingsModule } from '../embeddings/embeddings.module';
import { VectorDbModule } from '../vector-db/vector-db.module';
import { DocumentsController } from './documents.controller';
import { DocumentsService } from './documents.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Document, Chunk]),
    TextProcessingModule,
    EmbeddingsModule,
    VectorDbModule.register()
  ],
  controllers: [DocumentsController],
  providers: [DocumentsService],
  exports: [DocumentsService],
})
export class DocumentsModule {}
