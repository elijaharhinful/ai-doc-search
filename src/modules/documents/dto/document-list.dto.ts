import { ApiProperty } from '@nestjs/swagger';
import { DocumentResponseDto } from './document-response.dto';

export class ChunkDetailDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  text: string;

  @ApiProperty()
  chunkIndex: number;

  @ApiProperty()
  tokenCount: number;

  @ApiProperty({ required: false })
  startPosition?: number;

  @ApiProperty({ required: false })
  endPosition?: number;
}

export class DocumentDetailDto extends DocumentResponseDto {
  @ApiProperty()
  rawText: string;

  @ApiProperty({ type: [ChunkDetailDto] })
  chunks: ChunkDetailDto[];
}

export class PaginatedDocumentsDto {
  @ApiProperty({ type: [DocumentResponseDto] })
  documents: DocumentResponseDto[];

  @ApiProperty()
  total: number;

  @ApiProperty()
  page: number;

  @ApiProperty()
  limit: number;

  @ApiProperty()
  totalPages: number;
}
