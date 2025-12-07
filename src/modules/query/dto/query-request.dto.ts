import { IsString, IsNotEmpty, IsOptional, IsInt, Min, Max } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class QueryRequestDto {
  @IsString()
  @IsNotEmpty()
  @ApiProperty({ example: 'What is the main topic of the document?' })
  question: string;
  
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(20)
  @ApiProperty({ default: 5, description: 'Number of relevant chunks to retrieve' })
  topK?: number;
}
