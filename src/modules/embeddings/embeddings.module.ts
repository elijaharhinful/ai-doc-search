import { Module } from '@nestjs/common';
import { OpenRouterEmbeddingsService } from './openrouter-embeddings.service';

@Module({
  providers: [OpenRouterEmbeddingsService],
  exports: [OpenRouterEmbeddingsService],
})
export class EmbeddingsModule {}
