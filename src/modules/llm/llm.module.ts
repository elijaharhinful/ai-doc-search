import { Module } from '@nestjs/common';
import { OpenRouterLLMService } from './openrouter-llm.service';

@Module({
  providers: [OpenRouterLLMService],
  exports: [OpenRouterLLMService],
})
export class LlmModule {}
