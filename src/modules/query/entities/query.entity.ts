import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity()
export class Query {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('text')
  question: string;

  @Column('text')
  answer: string;

  @Column('json')
  chunksUsed: any;

  @Column()
  modelUsed: string;

  @Column({ nullable: true })
  tokensUsed: number;

  @CreateDateColumn()
  createdAt: Date;
}
