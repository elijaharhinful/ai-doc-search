import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';

export interface RAGPromptData {
  question: string;
  context: string[];
}

export interface LLMResponse {
  answer: string;
  tokensUsed: number;
}

@Injectable()
export class OpenRouterLLMService {
  private readonly logger = new Logger(OpenRouterLLMService.name);
  private openai: OpenAI;
  private model: string;

  constructor(private readonly configService: ConfigService) {
    const apiKey = this.configService.get<string>('openrouter.apiKey');
    const baseURL = 'https://openrouter.ai/api/v1';
    
    this.openai = new OpenAI({
      apiKey: apiKey,
      baseURL: baseURL,
    });
    
    this.model = this.configService.get<string>('openrouter.llmModel', 'openai/gpt-4-turbo-preview');
  }

  async generateAnswer(promptData: RAGPromptData): Promise<LLMResponse> {
    try {
      const { question, context } = promptData;
      
      const systemPrompt = `You are a helpful AI assistant. Answer the user's question based on the provided context.
      
Context:
${context.map((c, i) => `[${i + 1}] ${c}`).join('\n\n')}

Instructions:
- Answer based ONLY on the provided context
- If the context doesn't contain enough information, say query is not relevant to the documents.
- Be concise but comprehensive
- Cite which context sections you used (e.g., [1], [2]) if possible.
`;
      
      const response = await this.openai.chat.completions.create({
        model: this.model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: question },
        ],
        temperature: 0.3, // Lower temperature for more factual answers
      });

      const answer = response.choices[0]?.message?.content || 'No answer generated.';
      const tokensUsed = response.usage?.total_tokens || 0;

      return {
        answer,
        tokensUsed
      };
    } catch (error) {
      this.logger.error(`Failed to generate answer: ${error.message}`, error.stack);
      throw error;
    }
  }
}
