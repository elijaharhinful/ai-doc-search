import { Controller, Post, Body, Logger } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { QueryService } from './query.service';
import { QueryRequestDto } from './dto/query-request.dto';
import { QueryResponseDto } from './dto/query-response.dto';

@Controller('query')
@ApiTags('Query')
export class QueryController {
  private readonly logger = new Logger(QueryController.name);

  constructor(private readonly queryService: QueryService) {}

  @Post()
  @ApiOperation({ summary: 'Ask a question about the uploaded documents' })
  @ApiResponse({ status: 200, type: QueryResponseDto })
  async query(@Body() dto: QueryRequestDto): Promise<QueryResponseDto> {
    return this.queryService.executeQuery(dto);
  }
}
