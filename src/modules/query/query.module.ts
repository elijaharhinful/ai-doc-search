import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Query } from './entities/query.entity';
import { Chunk } from '../documents/entities/chunk.entity';
import { QueryController } from './query.controller';
import { QueryService } from './query.service';
import { EmbeddingsModule } from '../embeddings/embeddings.module';
import { VectorDbModule } from '../vector-db/vector-db.module';
import { LlmModule } from '../llm/llm.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Query, Chunk]),
    EmbeddingsModule,
    VectorDbModule.register(),
    LlmModule
  ],
  controllers: [QueryController],
  providers: [QueryService],
})
export class QueryModule {}
