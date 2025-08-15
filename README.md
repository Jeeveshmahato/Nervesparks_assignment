# Legal Research Assistant (JavaScript Version)

## Overview
This is a JavaScript implementation of a Multi-Document Legal Research Assistant. The application allows users to upload legal documents (contracts, statutes, case law), ask questions, and receive contextually relevant answers with proper citations.

## Features
- Multi-format document processing (PDF, DOCX, TXT)
- Semantic search across legal documents
- Citation tracking and formatting
- Conflict detection between documents
- Section-specific referencing
- User-friendly web interface

## Technical Architecture

### Frontend
- React.js for the user interface
- Material UI for component styling
- React Router for navigation

### Backend
- Node.js with Express
- LangChain.js for RAG pipeline
- OpenAI API for embeddings and response generation
- Vector database (Chroma or Pinecone) for document storage

### Document Processing
- PDF.js for PDF parsing
- Mammoth.js for DOCX parsing
- Custom parsers for legal document structure extraction

## Project Structure
```
├── client/                 # React frontend
│   ├── public/             # Static files
│   └── src/                # React components and logic
│       ├── components/     # UI components
│       ├── services/       # API service calls
│       ├── utils/          # Utility functions
│       └── App.js          # Main application
├── server/                 # Node.js backend
│   ├── controllers/        # Request handlers
│   ├── models/             # Data models
│   ├── routes/             # API routes
│   ├── services/           # Business logic
│   │   ├── documentProcessor.js  # Document parsing and chunking
│   │   ├── embeddingHandler.js   # Vector embeddings
│   │   ├── retrievalEngine.js    # Document retrieval
│   │   └── responseGenerator.js  # Answer generation
│   ├── utils/              # Utility functions
│   └── server.js           # Express server setup
├── .env.example            # Environment variables template
└── package.json            # Project dependencies
```

## Installation

1. Clone the repository
2. Install dependencies:
   ```
   npm install
   cd client && npm install
   ```
3. Create a `.env` file based on `.env.example`
4. Add your OpenAI API key to the `.env` file

## Usage

1. Start the backend server:
   ```
   npm run server
   ```

2. Start the frontend development server:
   ```
   npm run client
   ```

3. Open your browser and navigate to `http://localhost:3000`

4. Upload legal documents and start asking questions

## Dependencies

### Backend
- express
- langchain
- openai
- chromadb (or pinecone-client)
- pdf.js
- mammoth
- cors
- multer
- dotenv

### Frontend
- react
- react-dom
- react-router-dom
- material-ui
- axios
- react-markdown

## License
MIT