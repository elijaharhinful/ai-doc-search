import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsObject } from 'class-validator';
import { Type } from 'class-transformer';

export class UploadDocumentDto {
  @ApiProperty({ type: 'string', format: 'binary' })
  file: any;
  
  @IsOptional()
  @IsObject()
  @Type(() => Object) // Allow arbitrary object
  metadata?: Record<string, any>; // JSON string parsing might be needed if passed as form-data field
}
