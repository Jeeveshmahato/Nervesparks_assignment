const express = require('express');
const router = express.Router();

// Import services
const RetrievalEngine = require('../services/retrievalEngine');
const ResponseGenerator = require('../services/responseGenerator');
const EmbeddingHandler = require('../services/embeddingHandler');

// Initialize services
let embeddingHandler;
let retrievalEngine;
let responseGenerator;

// Initialize embedding handler based on environment
if (process.env.OPENAI_API_KEY) {
  embeddingHandler = new EmbeddingHandler({
    useOpenAI: true,
    openAIApiKey: process.env.OPENAI_API_KEY,
  });
  
  retrievalEngine = new RetrievalEngine(embeddingHandler);
  
  responseGenerator = new ResponseGenerator({
    apiKey: process.env.OPENAI_API_KEY,
  });
} else {
  embeddingHandler = new EmbeddingHandler({
    useOpenAI: false,
  });
  
  retrievalEngine = new RetrievalEngine(embeddingHandler);
}

/**
 * @route POST /api/query
 * @desc Process a legal query and generate a response
 * @access Public
 */
router.post('/', async (req, res) => {
  try {
    const { query, k = 5, useMMR = true, filterCriteria = null, showConflicts = true } = req.body;
    
    if (!query) {
      return res.status(400).json({
        success: false,
        message: 'Query is required',
      });
    }
    
    if (!responseGenerator) {
      return res.status(400).json({
        success: false,
        message: 'OpenAI API key is required for response generation',
      });
    }
    
    // Retrieve relevant chunks
    const { context, sources } = await retrievalEngine.retrieveWithSources(
      query,
      k,
      filterCriteria,
      useMMR
    );
    
    // Detect conflicts if enabled
    let conflicts = null;
    if (showConflicts && sources.length > 1) {
      const results = await retrievalEngine.retrieveRelevantChunks(
        query,
        k,
        filterCriteria,
        useMMR
      );
      conflicts = retrievalEngine.detectConflicts(results);
    }
    
    // Generate response
    const responseData = await responseGenerator.generateResponse({
      query,
      context,
      sources,
      conflicts,
    });
    
    // Format response with citations
    const formattedResponse = responseGenerator.formatResponseWithCitations(responseData);
    
    res.json({
      success: true,
      response: responseData.response,
      sources: sources,
      conflicts: conflicts,
      formatted_response: formattedResponse,
    });
  } catch (error) {
    console.error('Error processing query:', error);
    res.status(500).json({
      success: false,
      message: 'Error processing query',
      error: error.message,
    });
  }
});

/**
 * @route POST /api/query/retrieve
 * @desc Retrieve relevant chunks without generating a response
 * @access Public
 */
router.post('/retrieve', async (req, res) => {
  try {
    const { query, k = 5, useMMR = true, filterCriteria = null } = req.body;
    
    if (!query) {
      return res.status(400).json({
        success: false,
        message: 'Query is required',
      });
    }
    
    // Retrieve relevant chunks
    const { context, sources } = await retrievalEngine.retrieveWithSources(
      query,
      k,
      filterCriteria,
      useMMR
    );
    
    res.json({
      success: true,
      context,
      sources,
    });
  } catch (error) {
    console.error('Error retrieving documents:', error);
    res.status(500).json({
      success: false,
      message: 'Error retrieving documents',
      error: error.message,
    });
  }
});

/**
 * @route POST /api/query/conflicts
 * @desc Detect conflicts between documents for a query
 * @access Public
 */
router.post('/conflicts', async (req, res) => {
  try {
    const { query, k = 5, filterCriteria = null } = req.body;
    
    if (!query) {
      return res.status(400).json({
        success: false,
        message: 'Query is required',
      });
    }
    
    // Retrieve relevant chunks
    const results = await retrievalEngine.retrieveRelevantChunks(
      query,
      k,
      filterCriteria,
      true // Always use MMR for conflict detection
    );
    
    // Detect conflicts
    const conflicts = retrievalEngine.detectConflicts(results);
    
    res.json({
      success: true,
      conflicts,
    });
  } catch (error) {
    console.error('Error detecting conflicts:', error);
    res.status(500).json({
      success: false,
      message: 'Error detecting conflicts',
      error: error.message,
    });
  }
});

module.exports = router;