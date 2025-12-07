import { Module, Global } from '@nestjs/common';
import { StorageService } from './storage.service';

@Global() // Make it global so we don't have to import it everywhere
@Module({
  providers: [StorageService],
  exports: [StorageService],
})
export class StorageModule {}
