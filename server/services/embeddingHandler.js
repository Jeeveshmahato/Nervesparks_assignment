const { Chroma } = require('@langchain/community/vectorstores/chroma');
const { OpenAIEmbeddings } = require('@langchain/openai');
const { HuggingFaceTransformersEmbeddings } = require('@langchain/community/embeddings/hf_transformers');
const path = require('path');
const fs = require('fs');

class EmbeddingHandler {
  /**
   * Initialize the embedding handler
   * @param {Object} options - Configuration options
   * @param {boolean} options.useOpenAI - Whether to use OpenAI embeddings
   * @param {string} options.openAIApiKey - OpenAI API key
   * @param {string} options.modelName - Model name for HuggingFace embeddings
   * @param {string} options.dbDirectory - Directory to store vector database
   */
  constructor(options = {}) {
    const {
      useOpenAI = false,
      openAIApiKey = process.env.OPENAI_API_KEY,
      modelName = 'sentence-transformers/all-MiniLM-L6-v2',
      dbDirectory = path.join(process.cwd(), 'chroma_db')
    } = options;

    this.useOpenAI = useOpenAI;
    this.dbDirectory = dbDirectory;
    
    // Ensure the database directory exists
    if (!fs.existsSync(this.dbDirectory)) {
      fs.mkdirSync(this.dbDirectory, { recursive: true });
    }
    
    // Initialize embeddings based on configuration
    if (useOpenAI && openAIApiKey) {
      this.embeddings = new OpenAIEmbeddings({
        openAIApiKey,
        modelName: 'text-embedding-ada-002',
      });
    } else {
      this.embeddings = new HuggingFaceTransformersEmbeddings({
        modelName,
      });
    }
    
    // Track collections for easier management
    this.collections = new Map();
  }

  /**
   * Add documents to the vector store
   * @param {Document[]} documents - Array of documents to add
   * @param {string} collectionName - Name of the collection
   * @returns {Promise<Chroma>} - The Chroma vector store
   */
  async addDocuments(documents, collectionName) {
    try {
      // Initialize or get the vector store
      let vectorStore;
      
      if (this.collections.has(collectionName)) {
        // Get existing collection
        vectorStore = this.collections.get(collectionName);
        // Add documents to existing collection
        await vectorStore.addDocuments(documents);
      } else {
        // Create a new collection
        vectorStore = await Chroma.fromDocuments(documents, this.embeddings, {
          collectionName,
          url: 'http://localhost:8000', // ChromaDB server URL
          collectionMetadata: {
            'hnsw:space': 'cosine',
          },
        });
        
        // Store the collection reference
        this.collections.set(collectionName, vectorStore);
      }
      
      return vectorStore;
    } catch (error) {
      console.error('Error adding documents to vector store:', error);
      throw error;
    }
  }

  /**
   * Perform similarity search on documents
   * @param {string} query - The search query
   * @param {number} k - Number of results to return
   * @param {Object} filterCriteria - Filter criteria for the search
   * @param {string[]} collections - Collections to search in (if null, search all)
   * @returns {Promise<[Document[], number[]]>} - Documents and their scores
   */
  async similaritySearch(query, k = 5, filterCriteria = null, collections = null) {
    try {
      const results = [];
      
      // Determine which collections to search
      const collectionsToSearch = collections || Array.from(this.collections.keys());
      
      // Search each collection
      for (const collectionName of collectionsToSearch) {
        const vectorStore = this.collections.get(collectionName);
        if (!vectorStore) continue;
        
        const collectionResults = await vectorStore.similaritySearchWithScore(query, k, filterCriteria);
        results.push(...collectionResults);
      }
      
      // Sort by score (descending) and take top k
      results.sort((a, b) => b[1] - a[1]);
      return results.slice(0, k);
    } catch (error) {
      console.error('Error performing similarity search:', error);
      throw error;
    }
  }

  /**
   * Perform MMR search for diverse results
   * @param {string} query - The search query
   * @param {number} k - Number of results to return
   * @param {Object} filterCriteria - Filter criteria for the search
   * @param {string[]} collections - Collections to search in (if null, search all)
   * @returns {Promise<Document[]>} - Documents
   */
  async mmrSearch(query, k = 5, filterCriteria = null, collections = null) {
    try {
      const allDocuments = [];
      
      // Determine which collections to search
      const collectionsToSearch = collections || Array.from(this.collections.keys());
      
      // Search each collection
      for (const collectionName of collectionsToSearch) {
        const vectorStore = this.collections.get(collectionName);
        if (!vectorStore) continue;
        
        const collectionResults = await vectorStore.maxMarginalRelevanceSearch(query, {
          k,
          fetchK: k * 2, // Fetch more documents for diversity
          lambda: 0.5, // Balance between relevance and diversity
          filter: filterCriteria,
        });
        
        allDocuments.push(...collectionResults);
      }
      
      // Return top k documents
      return allDocuments.slice(0, k);
    } catch (error) {
      console.error('Error performing MMR search:', error);
      throw error;
    }
  }

  /**
   * Delete a collection from the vector store
   * @param {string} collectionName - Name of the collection to delete
   * @returns {Promise<boolean>} - Success status
   */
  async deleteCollection(collectionName) {
    try {
      if (this.collections.has(collectionName)) {
        const vectorStore = this.collections.get(collectionName);
        await vectorStore.delete();
        this.collections.delete(collectionName);
        return true;
      }
      return false;
    } catch (error) {
      console.error(`Error deleting collection ${collectionName}:`, error);
      throw error;
    }
  }

  /**
   * Get all available collections
   * @returns {string[]} - Array of collection names
   */
  getCollections() {
    return Array.from(this.collections.keys());
  }
}

module.exports = EmbeddingHandler;