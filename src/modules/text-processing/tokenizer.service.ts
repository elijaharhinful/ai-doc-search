import { Injectable, Logger } from '@nestjs/common';
import { encode, decode } from 'gpt-tokenizer';

@Injectable()
export class TokenizerService {
  private readonly logger = new Logger(TokenizerService.name);

  countTokens(text: string): number {
    try {
      const tokens = encode(text);
      return tokens.length;
    } catch (error) {
      this.logger.error(`Error counting tokens: ${error.message}`);
      // Fallback approximation (avg 4 chars per token)
      return Math.ceil(text.length / 4);
    }
  }

  // Helper to truncate text to max tokens if needed
  truncateText(text: string, maxTokens: number): string {
    const tokens = encode(text);
    if (tokens.length <= maxTokens) {
      return text;
    }
    const truncatedTokens = tokens.slice(0, maxTokens);
    return decode(truncatedTokens);
  }
}
