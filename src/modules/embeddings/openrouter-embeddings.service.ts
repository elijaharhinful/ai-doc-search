import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';

@Injectable()
export class OpenRouterEmbeddingsService {
  private readonly logger = new Logger(OpenRouterEmbeddingsService.name);
  private openai: OpenAI;
  private model: string;

  constructor(private readonly configService: ConfigService) {
    const apiKey = this.configService.get<string>('openrouter.apiKey');
    const baseURL = 'https://openrouter.ai/api/v1';
    
    // Fallback to OpenAI direct if OpenRouter specific needed? 
    // OpenRouter uses standard OpenAI SDK.
    
    this.openai = new OpenAI({
      apiKey: apiKey,
      baseURL: baseURL,
    });
    
    this.model = this.configService.get<string>('openrouter.embeddingModel', 'text-embedding-3-small');
  }

  async generateEmbedding(text: string): Promise<number[]> {
    try {
      // Replace newlines with spaces for best embedding results
      const cleanedText = text.replace(/\n/g, ' ');
      
      const response = await this.openai.embeddings.create({
        model: this.model,
        input: cleanedText,
      });

      return response.data[0].embedding;
    } catch (error) {
      this.logger.error(`Failed to generate embedding: ${error.message}`, error.stack);
      throw error;
    }
  }

  async generateBatchEmbeddings(texts: string[]): Promise<number[][]> {
    try {
      const cleanedTexts = texts.map(t => t.replace(/\n/g, ' '));
      
      const response = await this.openai.embeddings.create({
        model: this.model,
        input: cleanedTexts,
      });

      // Sort by index to ensure order matches input
      return response.data
        .sort((a, b) => a.index - b.index)
        .map(item => item.embedding);
    } catch (error) {
      this.logger.error(`Failed to generate batch embeddings: ${error.message}`, error.stack);
      throw error;
    }
  }
}
