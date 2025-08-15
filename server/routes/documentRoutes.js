const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const router = express.Router();

// Import services
const LegalDocumentProcessor = require('../services/documentProcessor');
const EmbeddingHandler = require('../services/embeddingHandler');
const { extractDocumentMetadata } = require('../utils/utils');

// Initialize services
const documentProcessor = new LegalDocumentProcessor();
let embeddingHandler;

// Initialize embedding handler based on environment
if (process.env.OPENAI_API_KEY) {
  embeddingHandler = new EmbeddingHandler({
    useOpenAI: true,
    openAIApiKey: process.env.OPENAI_API_KEY,
  });
} else {
  embeddingHandler = new EmbeddingHandler({
    useOpenAI: false,
  });
}

// Configure file storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  }
});

const upload = multer({ storage });

// Store uploaded documents in memory
const documents = [];

/**
 * @route POST /api/documents/upload
 * @desc Upload and process legal documents
 * @access Public
 */
router.post('/upload', upload.array('documents', 10), async (req, res) => {
  try {
    const results = [];
    
    for (const file of req.files) {
      try {
        // Process the document
        const { chunks, metadata } = await documentProcessor.processDocument(file.path);
        
        // Add to embedding database
        const collectionName = `doc_${documents.length}`;
        await embeddingHandler.addDocuments(chunks, collectionName);
        
        // Add to documents array
        const docInfo = {
          id: documents.length,
          name: file.originalname,
          path: file.path,
          chunks: chunks.length,
          metadata: {
            ...metadata,
            file_size: file.size,
            mime_type: file.mimetype,
          },
          collection: collectionName,
        };
        
        documents.push(docInfo);
        results.push({
          success: true,
          document: docInfo,
        });
      } catch (error) {
        console.error(`Error processing ${file.originalname}:`, error);
        results.push({
          success: false,
          name: file.originalname,
          error: error.message,
        });
        
        // Clean up the file if processing failed
        fs.unlinkSync(file.path);
      }
    }
    
    res.json({
      success: true,
      results,
    });
  } catch (error) {
    console.error('Error uploading documents:', error);
    res.status(500).json({
      success: false,
      message: 'Error uploading documents',
      error: error.message,
    });
  }
});

/**
 * @route GET /api/documents
 * @desc Get all uploaded documents
 * @access Public
 */
router.get('/', (req, res) => {
  res.json({
    success: true,
    documents: documents.map(doc => ({
      id: doc.id,
      name: doc.name,
      chunks: doc.chunks,
      metadata: doc.metadata,
    })),
  });
});

/**
 * @route DELETE /api/documents/:id
 * @desc Delete a document
 * @access Public
 */
router.delete('/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const documentIndex = documents.findIndex(doc => doc.id === id);
    
    if (documentIndex === -1) {
      return res.status(404).json({
        success: false,
        message: 'Document not found',
      });
    }
    
    const document = documents[documentIndex];
    
    // Delete the collection
    await embeddingHandler.deleteCollection(document.collection);
    
    // Delete the file
    if (fs.existsSync(document.path)) {
      fs.unlinkSync(document.path);
    }
    
    // Remove from documents array
    documents.splice(documentIndex, 1);
    
    res.json({
      success: true,
      message: 'Document deleted successfully',
    });
  } catch (error) {
    console.error('Error deleting document:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting document',
      error: error.message,
    });
  }
});

module.exports = router;