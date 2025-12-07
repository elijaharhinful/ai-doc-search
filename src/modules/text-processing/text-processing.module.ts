import { Module } from '@nestjs/common';
import { TextExtractionService } from './text-extraction.service';
import { TokenizerService } from './tokenizer.service';
import { TextChunkingService } from './text-chunking.service';

@Module({
  providers: [TextExtractionService, TokenizerService, TextChunkingService],
  exports: [TextExtractionService, TokenizerService, TextChunkingService],
})
export class TextProcessingModule {}
