import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, OneToMany } from 'typeorm';
import { Chunk } from './chunk.entity';

@Entity()
export class Document {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  filename: string;

  @Column()
  originalName: string;

  @Column()
  fileType: string;

  @Column()
  fileSize: number;

  @Column()
  filePath: string;

  @CreateDateColumn()
  uploadedAt: Date;

  @Column('text')
  rawText: string;

  @Column()
  totalTokens: number;

  @Column('json', { nullable: true })
  metadata: any;

  @OneToMany(() => Chunk, (chunk) => chunk.document)
  chunks: Chunk[];
}
