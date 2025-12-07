import { Controller, Post, Get, UseInterceptors, UploadedFile, Body, Query, Param, BadRequestException, NotFoundException, Logger } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiConsumes, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { DocumentsService } from './documents.service';
import { UploadDocumentDto } from './dto/upload-document.dto';
import { DocumentResponseDto } from './dto/document-response.dto';
import { PaginatedDocumentsDto, DocumentDetailDto } from './dto/document-list.dto';
import * as multer from 'multer';

@Controller('documents')
@ApiTags('Documents')
export class DocumentsController {
  private readonly logger = new Logger(DocumentsController.name);

  constructor(private readonly documentsService: DocumentsService) {}

  @Post('upload')
  @ApiOperation({ summary: 'Upload and process a document (PDF, DOCX, TXT)' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file', {
    limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
    fileFilter: (req, file, cb) => {
      // Allow pdf, docx, txt
      if (file.mimetype === 'application/pdf' || 
          file.mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' || 
          file.mimetype === 'text/plain') {
        cb(null, true);
      } else {
        cb(new BadRequestException('Unsupported file type'), false);
      }
    }
  }))
  async uploadDocument(
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: UploadDocumentDto,
  ): Promise<DocumentResponseDto> {
    if (!file) {
      throw new BadRequestException('File is required');
    }
    
    // Parse metadata if it comes as a string (common in multipart/form-data)
    let parsedMetadata = dto.metadata;
    if (typeof parsedMetadata === 'string') {
        try {
            parsedMetadata = JSON.parse(parsedMetadata);
        } catch (e) {
            // ignore or warn
            this.logger.warn('Failed to parse metadata string');
        }
    }

    return this.documentsService.uploadDocument(file, parsedMetadata);
  }

  @Get()
  @ApiOperation({ summary: 'List uploaded documents' })
  @ApiResponse({ status: 200, type: PaginatedDocumentsDto })
  async listDocuments(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
  ): Promise<PaginatedDocumentsDto> {
    const { documents, total } = await this.documentsService.findAll(page, limit);
    return {
      documents,
      total,
      page: Number(page),
      limit: Number(limit),
      totalPages: Math.ceil(total / limit),
    };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get document details' })
  @ApiResponse({ status: 200, type: DocumentDetailDto })
  async getDocument(@Param('id') id: string): Promise<DocumentDetailDto> {
    const doc = await this.documentsService.findOne(id);
    if (!doc) {
      throw new NotFoundException(`Document with ID ${id} not found`);
    }
    return doc;
  }
}
