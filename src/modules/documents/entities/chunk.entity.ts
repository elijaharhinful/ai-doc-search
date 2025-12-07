import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Document } from './document.entity';

@Entity()
export class Chunk {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  documentId: string;

  @ManyToOne(() => Document, (document) => document.chunks, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'documentId' })
  document: Document;

  @Column('text')
  text: string;

  @Column()
  chunkIndex: number;

  @Column()
  tokenCount: number;

  @Column({ unique: true })
  vectorId: string;

  @Column({ nullable: true })
  startPosition: number;

  @Column({ nullable: true })
  endPosition: number;

  @CreateDateColumn()
  createdAt: Date;
}
