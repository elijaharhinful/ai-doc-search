import { ApiProperty } from '@nestjs/swagger';

export class DocumentResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  filename: string;

  @ApiProperty()
  originalName: string;

  @ApiProperty()
  fileType: string;

  @ApiProperty()
  fileSize: number;

  @ApiProperty()
  uploadedAt: Date;

  @ApiProperty()
  totalTokens: number;

  @ApiProperty()
  chunkCount: number;

  @ApiProperty({ required: false })
  metadata?: any;
}
