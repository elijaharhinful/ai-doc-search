import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs';
import * as path from 'path';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private readonly uploadDir: string;

  constructor(private readonly configService: ConfigService) {
    this.uploadDir = this.configService.get<string>('storage.uploadDir', './uploads');
    this.ensureUploadDirExists();
  }

  private ensureUploadDirExists() {
    if (!fs.existsSync(this.uploadDir)) {
      fs.mkdirSync(this.uploadDir, { recursive: true });
      this.logger.log(`Created upload directory: ${this.uploadDir}`);
    }
  }

  async saveFile(file: Express.Multer.File): Promise<{ filename: string; filePath: string }> {
    const fileExtension = path.extname(file.originalname);
    const filename = `${uuidv4()}${fileExtension}`;
    const filePath = path.join(this.uploadDir, filename);

    return new Promise((resolve, reject) => {
      fs.writeFile(filePath, file.buffer, (err) => {
        if (err) {
          this.logger.error(`Failed to save file: ${err.message}`, err.stack);
          reject(err);
        } else {
          resolve({ filename, filePath });
        }
      });
    });
  }

  async getFile(filename: string): Promise<Buffer> {
    const filePath = path.join(this.uploadDir, filename);
    return new Promise((resolve, reject) => {
      fs.readFile(filePath, (err, data) => {
        if (err) {
          this.logger.error(`Failed to read file ${filename}: ${err.message}`);
          reject(err);
        } else {
          resolve(data);
        }
      });
    });
  }

  async deleteFile(filename: string): Promise<void> {
    const filePath = path.join(this.uploadDir, filename);
    return new Promise((resolve, reject) => {
        // Check if file exists first to avoid error on multiple delete attempts or race conditions
        fs.access(filePath, fs.constants.F_OK, (err) => {
            if (err) {
                // File doesn't exist, strictly speaking effectively deleted, but let's warn
                this.logger.warn(`File ${filename} not found when attempting deletion`);
                resolve();
                return;
            }
            
            fs.unlink(filePath, (err) => {
                if (err) {
                this.logger.error(`Failed to delete file ${filename}: ${err.message}`);
                reject(err);
                } else {
                resolve();
                }
            });
        });
    });
  }
}
