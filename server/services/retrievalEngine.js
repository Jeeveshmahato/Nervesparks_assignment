const EmbeddingHandler = require('./embeddingHandler');

class RetrievalEngine {
  /**
   * Initialize the retrieval engine
   * @param {EmbeddingHandler} embeddingHandler - The embedding handler instance
   */
  constructor(embeddingHandler) {
    this.embeddingHandler = embeddingHandler;
  }

  /**
   * Retrieve relevant chunks for a query
   * @param {string} query - The search query
   * @param {number} k - Number of results to return
   * @param {Object} filterCriteria - Filter criteria for the search
   * @param {boolean} useMMR - Whether to use MMR for diverse results
   * @returns {Promise<Document[]>} - Relevant document chunks
   */
  async retrieveRelevantChunks(query, k = 5, filterCriteria = null, useMMR = true) {
    try {
      if (useMMR) {
        return await this.embeddingHandler.mmrSearch(query, k, filterCriteria);
      } else {
        const results = await this.embeddingHandler.similaritySearch(query, k, filterCriteria);
        return results.map(result => result[0]); // Extract documents from [doc, score] pairs
      }
    } catch (error) {
      console.error('Error retrieving relevant chunks:', error);
      throw error;
    }
  }

  /**
   * Retrieve relevant chunks with source information
   * @param {string} query - The search query
   * @param {number} k - Number of results to return
   * @param {Object} filterCriteria - Filter criteria for the search
   * @param {boolean} useMMR - Whether to use MMR for diverse results
   * @returns {Promise<{context: string, sources: Object[]}>} - Context and sources
   */
  async retrieveWithSources(query, k = 5, filterCriteria = null, useMMR = true) {
    try {
      const chunks = await this.retrieveRelevantChunks(query, k, filterCriteria, useMMR);
      
      // Format context string
      const context = chunks.map(chunk => chunk.pageContent).join('\n\n');
      
      // Extract source information
      const sources = chunks.map(chunk => {
        return {
          file_name: chunk.metadata.file_name,
          document_type: chunk.metadata.document_type,
          section: chunk.metadata.section,
          subsection: chunk.metadata.subsection,
          citations: chunk.metadata.citations || [],
          page: chunk.metadata.page,
        };
      });
      
      return { context, sources };
    } catch (error) {
      console.error('Error retrieving with sources:', error);
      throw error;
    }
  }

  /**
   * Detect potential conflicts between documents
   * @param {Document[]} chunks - Document chunks to analyze
   * @returns {Object[]} - Array of detected conflicts
   */
  detectConflicts(chunks) {
    const conflicts = [];
    const sectionMap = new Map();
    
    // Group chunks by section
    for (const chunk of chunks) {
      const section = chunk.metadata.section || 'Unknown section';
      if (!sectionMap.has(section)) {
        sectionMap.set(section, []);
      }
      sectionMap.get(section).push(chunk);
    }
    
    // Check for conflicts within each section
    for (const [section, sectionChunks] of sectionMap.entries()) {
      // Skip if only one document in this section
      if (sectionChunks.length <= 1) continue;
      
      // Check if chunks are from different documents
      const documents = new Set(sectionChunks.map(chunk => chunk.metadata.file_name));
      if (documents.size > 1) {
        // Potential conflict detected
        conflicts.push({
          section,
          documents: Array.from(documents),
          chunks: sectionChunks.map(chunk => chunk.pageContent),
        });
      }
    }
    
    return conflicts;
  }

  /**
   * Format legal citations from retrieved documents
   * @param {Object[]} sources - Source information
   * @returns {string[]} - Formatted citations
   */
  formatLegalCitations(sources) {
    const citations = [];
    
    for (let i = 0; i < sources.length; i++) {
      const source = sources[i];
      const fileName = source.file_name || 'Unknown';
      const section = source.section || '';
      const documentType = source.document_type || 'document';
      
      let citation = `[${i + 1}] ${fileName}`;
      
      if (section) {
        citation += `, ${section}`;
      }
      
      if (source.page) {
        citation += `, p. ${source.page}`;
      }
      
      // Add document type-specific formatting
      if (documentType === 'case_law') {
        citation = this._formatCaseCitation(source, citation);
      } else if (documentType === 'statute') {
        citation = this._formatStatuteCitation(source, citation);
      } else if (documentType === 'contract') {
        citation = this._formatContractCitation(source, citation);
      }
      
      citations.push(citation);
    }
    
    return citations;
  }

  /**
   * Format case law citation
   * @param {Object} source - Source information
   * @param {string} baseCitation - Base citation string
   * @returns {string} - Formatted citation
   */
  _formatCaseCitation(source, baseCitation) {
    // Add case-specific formatting
    if (source.citations && source.citations.length > 0) {
      return `${baseCitation} (${source.citations[0]})`;
    }
    return baseCitation;
  }

  /**
   * Format statute citation
   * @param {Object} source - Source information
   * @param {string} baseCitation - Base citation string
   * @returns {string} - Formatted citation
   */
  _formatStatuteCitation(source, baseCitation) {
    // Add statute-specific formatting
    if (source.subsection) {
      return `${baseCitation}, § ${source.subsection}`;
    }
    return baseCitation;
  }

  /**
   * Format contract citation
   * @param {Object} source - Source information
   * @param {string} baseCitation - Base citation string
   * @returns {string} - Formatted citation
   */
  _formatContractCitation(source, baseCitation) {
    // Add contract-specific formatting
    if (source.subsection) {
      return `${baseCitation}, clause ${source.subsection}`;
    }
    return baseCitation;
  }
}

module.exports = RetrievalEngine;