import { Injectable, Logger } from '@nestjs/common';
import * as mammoth from 'mammoth';
import * as pdfjsLib from 'pdfjs-dist';

@Injectable()
export class TextExtractionService {
  private readonly logger = new Logger(TextExtractionService.name);

  constructor() {
    // Set worker for pdfjs-dist
    // In node environments, we might need to point to the built worker file not using DOM
    // For simple text extraction, often we don't need a heavy worker setup, but let's see.
    // If this fails, we might need 'pdfjs-dist/legacy/build/pdf' or setting workerSrc.
  }

  async extractText(buffer: Buffer, fileType: string): Promise<string> {
    switch (fileType.toLowerCase()) {
      case 'pdf':
      case 'application/pdf':
        return this.extractTextFromPDF(buffer);
      case 'docx':
      case 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
        return this.extractTextFromDOCX(buffer);
      case 'txt':
      case 'text/plain':
        return this.extractTextFromTXT(buffer);
      default:
        throw new Error(`Unsupported file type: ${fileType}`);
    }
  }

  async extractTextFromPDF(buffer: Buffer): Promise<string> {
    try {
      // Convert Buffer to Uint8Array which pdfjs accepts
      const data = new Uint8Array(buffer);
      
      const loadingTask = pdfjsLib.getDocument({ 
        data, 
        useSystemFonts: true,
        disableFontFace: true 
      });
      
      const pdfDocument = await loadingTask.promise;
      const numPages = pdfDocument.numPages;
      let fullText = '';

      for (let i = 1; i <= numPages; i++) {
        const page = await pdfDocument.getPage(i);
        const textContent = await page.getTextContent();
        
        // Simple concatenation of strings
        // item.str is the text content
        // item.hasEOL might be useful for newlines
        const pageText = textContent.items
          .map((item: any) => item.str)
          .join(' '); // Using space to separate items

        fullText += pageText + '\n\n';
      }

      return fullText.trim();
    } catch (error) {
      this.logger.error(`Error extracting text from PDF: ${error.message}`, error.stack);
      throw error;
    }
  }

  async extractTextFromDOCX(buffer: Buffer): Promise<string> {
    try {
      const result = await mammoth.extractRawText({ buffer });
      return result.value.trim();
    } catch (error) {
      this.logger.error(`Error extracting text from DOCX: ${error.message}`, error.stack);
      throw error;
    }
  }

  async extractTextFromTXT(buffer: Buffer): Promise<string> {
    try {
      return buffer.toString('utf-8').trim();
    } catch (error) {
      this.logger.error(`Error extracting text from TXT: ${error.message}`, error.stack);
      throw error;
    }
  }
}
