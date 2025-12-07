import { ApiProperty } from '@nestjs/swagger';

export class ChunkUsedDto {
  @ApiProperty()
  chunkId: string;
  @ApiProperty()
  documentId: string;
  @ApiProperty()
  documentName: string;
  @ApiProperty()
  text: string;
  @ApiProperty()
  score: number;
  @ApiProperty()
  chunkIndex: number;
}

export class QueryResponseDto {
  @ApiProperty()
  answer: string;
  
  @ApiProperty({ type: [ChunkUsedDto] })
  chunksUsed: ChunkUsedDto[];
  
  @ApiProperty()
  modelUsed: string;
  
  @ApiProperty()
  tokensUsed?: number;
  
  @ApiProperty()
  processingTimeMs: number;
}
