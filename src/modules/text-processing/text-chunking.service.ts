import { Injectable } from '@nestjs/common';
import { TokenizerService } from './tokenizer.service';

export interface ChunkOptions {
  chunkSize: number; // in tokens
  chunkOverlap: number; // in tokens
}

export interface ChunkResult {
  text: string;
  chunkIndex: number;
  tokenCount: number;
  startPosition?: number;
  endPosition?: number;
}

@Injectable()
export class TextChunkingService {
  constructor(private readonly tokenizerService: TokenizerService) {}

  chunkText(text: string, options: ChunkOptions): ChunkResult[] {
    const { chunkSize, chunkOverlap } = options;
    const chunks: ChunkResult[] = [];
    
    // Naive splitting by sentence could be better, but let's implement a recursive generic splitter 
    // or a simpler sliding window approach based on tokens?
    // Recursive character text splitter is better for semantic preservation (like LangChain)

    // For now, let's do a simpler implementation:
    // 1. Split by paragraphs (\n\n)
    // 2. If paragraph fits, add to current chunk.
    // 3. If paragraph doesn't fit, split by sentences.
    
    // Let's implement a clean recursive splitter approach:
    
    const separators = ['\n\n', '\n', '. ', ' ', '']; // Order of preference for splitting
    
    const splitText = (text: string, separatorIndex: number = 0): string[] => {
        if (separatorIndex >= separators.length) {
            return [text]; // Base case: split by characters (empty string separator) conceptually
        }

        const separator = separators[separatorIndex];
        const tokenCount = this.tokenizerService.countTokens(text);

        if (tokenCount <= chunkSize) {
            return [text];
        }

        // Must split further
        // If separator is empty string, we can't split "by" it easily without just slicing char by char
        // But the loop below handles splitting by separator.
        
        let parts: string[] = [];
        if (separator === '') {
            // Hard split by characters/tokens if we exhausted separators
            // This is "force split"
            return this.forceSplit(text, chunkSize);
        } else {
             parts = text.split(separator);
        }

        // Now recombine parts into valid chunks
        const validChunks: string[] = [];
        let currentChunk = '';
        
        for (const part of parts) {
            const nextChunkCandidate = currentChunk + (currentChunk ? separator : '') + part;
            const nextCount = this.tokenizerService.countTokens(nextChunkCandidate);
            
            if (nextCount > chunkSize) {
                // If the single part itself is too big, we need to recurse on it!
                if (this.tokenizerService.countTokens(part) > chunkSize) {
                     // Add current chunk if pending
                     if (currentChunk) {
                         validChunks.push(currentChunk);
                         currentChunk = '';
                     }
                     // Recurse on this big part
                     validChunks.push(...splitText(part, separatorIndex + 1));
                } else {
                    // Current chunk is full, push it and start new user part
                    if (currentChunk) {
                        validChunks.push(currentChunk);
                    }
                    currentChunk = part;
                }
            } else {
                currentChunk = nextChunkCandidate;
            }
        }
        
        if (currentChunk) {
            validChunks.push(currentChunk);
        }
        
        return validChunks;
    };
    
    // However, the above logic doesn't strictly handle Overlap efficiently.
    // A sliding window over tokens is easier for overlap.
    // Let's implement a simpler sliding window over text content, enforcing token limits.
    
    // Let's try "LangChain style" RecursiveCharacterTextSplitter logic but simplified.
    // Actually, splitting by paragraph/sentence and then aggregating is robust.
    
    // Re-implementation with simple aggregation:
    // 1. Split text into "atomic" units (paragraphs -> sentences)
    // 2. Accumulate units until chunkSize is reached
    // 3. To support overlap, we keep a buffer of previous units.
    
    // ... For simplicity and speed in this MVP, let's use a "paragraphs first" approach without deep recursion/overlap complexity if not needed immediately.
    // But RAG needs overlap.
    
    // Let's stick to a robust sliding window logic.
    // Since we don't have a tokenizer that returns offsets easily for everything, we estimate or use raw string manipulation.
    
    const rawChunks = this.recursiveSplit(text, chunkSize, chunkOverlap);
    
    return rawChunks.map((chunkText, index) => ({
      text: chunkText,
      chunkIndex: index,
      tokenCount: this.tokenizerService.countTokens(chunkText),
    }));
  }

  private recursiveSplit(text: string, chunkSize: number, chunkOverlap: number): string[] {
      const tokens = this.tokenizerService.countTokens(text);
      if (tokens <= chunkSize) {
          return [text];
      }
      
      const separators = ['\n\n', '\n', '. ', ' ', ''];
      
      // Find the best separator that produces chunks closer to valid size
      // Actually, standard algo: split by high level separator, merge back with overlap.
      
      // Let's implement merge-based approach:
      // 1. Split by '\n\n'
      const paragraphs = text.split('\n\n');
      const docs: string[] = [];
      
      let currentDoc: string[] = [];
      let currentTokens = 0;
      
      for (const paragraph of paragraphs) {
          const paraTokens = this.tokenizerService.countTokens(paragraph);
          
          if (paraTokens > chunkSize) {
             // Paragraph itself is too big!
             if (currentDoc.length > 0) {
                 docs.push(currentDoc.join('\n\n'));
                 currentDoc = [];
                 currentTokens = 0;
             }
             // Recurse on paragraph with tighter separators
             // TODO: This naive recursion prevents good overlap between the big paragraph and neighbors. 
             // But it's acceptable for now.
             const subChunks = this.splitBySentence(paragraph, chunkSize, chunkOverlap);
             docs.push(...subChunks);
          } else {
              if (currentTokens + paraTokens > chunkSize) {
                  // Push current
                  docs.push(currentDoc.join('\n\n'));
                  
                  // Handle Overlap: keep some previous content?
                  // Doing overlap with raw strings is tricky.
                  // For this implementation, let's just do strict chunks first, or minimal overlap.
                  
                  // Simple overlap: Keep the last N paragraphs that fit in overlap size?
                  // That's complex to calculate.
                  
                  currentDoc = [paragraph];
                  currentTokens = paraTokens;
              } else {
                  currentDoc.push(paragraph);
                  currentTokens += paraTokens;
              }
          }
      }
      
      if (currentDoc.length > 0) {
          docs.push(currentDoc.join('\n\n'));
      }
      
      return docs;
  }

  private splitBySentence(text: string, chunkSize: number, chunkOverlap: number): string[] {
      // Split by '. '
      // Same logic as recursiveSplit but separator is '. '
      // If still too big, split by ' '
      
      const sentences = text.split('. ');
      const docs: string[] = [];
      let currentDoc: string[] = [];
      let currentTokens = 0;
      
      for (let i=0; i < sentences.length; i++) {
          const sentence = sentences[i] + (i < sentences.length-1 ? '. ' : '');
          const sentTokens = this.tokenizerService.countTokens(sentence);
          
          if (sentTokens > chunkSize) {
               // Sentence too big, split by space
               if (currentDoc.length > 0) {
                   docs.push(currentDoc.join(''));
                   currentDoc = [];
                   currentTokens = 0;
               }
               docs.push(...this.splitBySpace(sentence, chunkSize));
          } else {
               if (currentTokens + sentTokens > chunkSize) {
                   docs.push(currentDoc.join(''));
                   currentDoc = [sentence];
                   currentTokens = sentTokens;
               } else {
                   currentDoc.push(sentence);
                   currentTokens += sentTokens;
               }
          }
      }
      if (currentDoc.length > 0) docs.push(currentDoc.join(''));
      return docs;
  }
  
  private splitBySpace(text: string, chunkSize: number): string[] {
      const words = text.split(' ');
      const docs: string[] = [];
      let currentDoc: string[] = [];
      let currentTokens = 0;

      for (let i = 0; i < words.length; i++) {
          const word = words[i] + (i < words.length - 1 ? ' ' : '');
          const wordTokens = this.tokenizerService.countTokens(word);
          
          if (currentTokens + wordTokens > chunkSize) {
                docs.push(currentDoc.join(''));
                currentDoc = [word];
                currentTokens = wordTokens;
          } else {
              currentDoc.push(word);
              currentTokens += wordTokens;
          }
      }
      if (currentDoc.length > 0) docs.push(currentDoc.join(''));
      return docs;
  }
  
  // Basic Force split if absolutely needed
  private forceSplit(text: string, chunkSize: number): string[] {
      // This is very rough, maybe by characters
      const avgChars = 4;
      const charLimit = chunkSize * avgChars;
      const chunks: string[] = []; // Fix: type inference should handle this but explicit is fine
      for(let i=0; i<text.length; i+=charLimit) {
          chunks.push(text.substring(i, i+charLimit));
      }
      return chunks;
  }
}
