import { Module, DynamicModule } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { VectorDbService } from './vector-db.service';
import { PineconeService } from './pinecone.service';
import { ChromaDbService } from './chromadb.service';

@Module({})
export class VectorDbModule {
  static register(): DynamicModule {
    return {
      module: VectorDbModule,
      imports: [ConfigModule],
      providers: [
        {
          provide: VectorDbService,
          useFactory: async (configService: ConfigService) => {
            // Determine which service to use based on config
            // For now, let's default to Pinecone if API key is present, else Chroma
            const pineconeKey = configService.get('vectorDb.pinecone.apiKey');
            if (pineconeKey && pineconeKey !== 'your-pinecone-key') {
                return new PineconeService(configService);
            }
            return new ChromaDbService(configService);
          },
          inject: [ConfigService],
        },
      ],
      exports: [VectorDbService],
    };
  }
}
