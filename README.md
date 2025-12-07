# AI-Powered Document Search & RAG Service

A NestJS-based backend service that implements Retrieval-Augmented Generation (RAG) for document search using OpenRouter for LLM/Embeddings and Vector Database (Pinecone/ChromaDB).

## Features

- **Document Upload**: Support for PDF, DOCX, and TXT files.
- **Text Processing**: Automatic text extraction, token counting, and smart chunking.
- **Vector Search**: Embeddings generation and semantic search using Vector DB.
- **RAG Query**: Context-aware question answering using retrieved document chunks.
- **Metadata**: Stores document and query metadata in PostgreSQL.

## Technology Stack

- **Framework**: NestJS
- **Database**: PostgreSQL (with TypeORM)
- **Vector DB**: Pinecone or ChromaDB
- **LLM/Embeddings**: OpenRouter (OpenAI SDK compatible)
- **Text Extraction**: pdfjs-dist, mammoth

## Setup

### Prerequisites

- Node.js (v18+)
- PostgreSQL
- Pinecone Account OR ChromaDB (local)
- OpenRouter API Key

### Installation

1. Clone the repository:
   ```bash
   git clone <repo-url>
   cd ai-doc-search
   ```

2. Install dependencies:
   ```bash
   npm install
   ```
   **Note**: We use `pdfjs-dist` which may require a compatible Node.js environment.

3. Configuration:
   Copy `.env.example` (or create one) to `.env` and fill in your credentials.
   
   ```env
   # Database
   DB_HOST=localhost
   DB_PORT=5432
   DB_USERNAME=postgres
   DB_PASSWORD=yourpassword
   DB_NAME=ai_doc_search

   # OpenRouter
   OPENROUTER_API_KEY=your-api-key
   OPENROUTER_LLM_MODEL=openai/gpt-4-turbo-preview
   OPENROUTER_EMBEDDING_MODEL=openai/text-embedding-3-small

   # Vector DB - Pinecone (Option A)
   PINECONE_API_KEY=your-pinecone-key
   PINECONE_INDEX_NAME=doc-search

   # Vector DB - ChromaDB (Option B)
   CHROMADB_URL=http://localhost:8000
   CHROMADB_COLLECTION=documents

   # Storage
   UPLOAD_DIR=./uploads
   ```

4. Database Setup:
   Ensure your local PostgreSQL service is running and you have created a database named `ai_doc_search`.

5. Vector Database Setup (Choose One):

   **Option A: Pinecone (Recommended for Cloud/No Desktop Deps)**
   - Sign up at [Pinecone](https://www.pinecone.io).
   - Create an index named `doc-search` (Metric: Cosine, Dimensions: 1536).
   - Get your API Key.
   - Set `PINECONE_API_KEY` in `.env`.

   **Option B: ChromaDB (Local without Docker)**
   - You need Python (3.8+) installed.
   - Open a new terminal and run:
     ```bash
     pip install chromadb
     chroma run --path ./chroma_db
     ```
   - This starts Chroma at `http://localhost:8000`.
   - Ensure `CHROMADB_URL` in `.env` is set to `http://localhost:8000`.

6. Run the application:
   ```bash
   # Development
   npm run start:dev
   ```

   The server will start on `http://localhost:3000`.

## API Documentation

Swagger UI is available at `http://localhost:3000/api`.

### Endpoints

- **POST /documents/upload**: Upload a file (multipart/form-data).
- **POST /query**: Ask a question about uploaded documents.

## Module Structure

- **Documents**: Handles file upload, text extraction, chunking, and storage.
- **Query**: Handles RAG queries (Embed -> Search -> Chat).
- **Vector DB**: Abstracted service for Pinecone/ChromaDB.
- **Embeddings**: OpenRouter embedding generation.
- **LLM**: OpenRouter chat completion.
