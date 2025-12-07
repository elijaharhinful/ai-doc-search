export default () => ({
  port: parseInt(process.env.PORT ?? '3000', 10),
  database: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT ?? '5432', 10),
    username: process.env.DB_USERNAME || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
    name: process.env.DB_NAME || 'ai_doc_search',
  },
  openrouter: {
    apiKey: process.env.OPENROUTER_API_KEY,
    embeddingModel: process.env.OPENROUTER_EMBEDDING_MODEL,
    llmModel: process.env.OPENROUTER_LLM_MODEL,
  },
  vectorDb: {
    pinecone: {
      apiKey: process.env.PINECONE_API_KEY,
      environment: process.env.PINECONE_ENVIRONMENT,
      indexName: process.env.PINECONE_INDEX_NAME,
    },
    chromadb: {
      url: process.env.CHROMADB_URL,
      collection: process.env.CHROMADB_COLLECTION,
    },
  },
  storage: {
    uploadDir: process.env.UPLOAD_DIR || './uploads',
    maxFileSize: parseInt(process.env.MAX_FILE_SIZE ?? '10485760', 10),
  },
});
