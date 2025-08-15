const { ChatOpenAI } = require('@langchain/openai');
const { PromptTemplate } = require('@langchain/core/prompts');

class ResponseGenerator {
  /**
   * Initialize the response generator
   * @param {Object} options - Configuration options
   * @param {string} options.apiKey - OpenAI API key
   * @param {string} options.model - Model to use for generation
   * @param {number} options.temperature - Temperature for generation
   */
  constructor(options = {}) {
    const {
      apiKey = process.env.OPENAI_API_KEY,
      model = 'gpt-4',
      temperature = 0.2,
    } = options;
    
    if (!apiKey) {
      throw new Error('OpenAI API key is required for response generation');
    }
    
    this.llm = new ChatOpenAI({
      openAIApiKey: apiKey,
      modelName: model,
      temperature,
    });
  }

  /**
   * Generate a response to a legal query
   * @param {Object} params - Parameters for generation
   * @param {string} params.query - The user's query
   * @param {string} params.context - Context from retrieved documents
   * @param {Object[]} params.sources - Source information
   * @param {Object[]} params.conflicts - Detected conflicts
   * @returns {Promise<Object>} - Generated response with citations
   */
  async generateResponse({ query, context, sources, conflicts = null }) {
    try {
      // Create system prompt
      const systemPrompt = this._createSystemPrompt(conflicts);
      
      // Format query with context
      const formattedQuery = this._formatQuery(query, context, sources);
      
      // Generate response
      const response = await this.llm.invoke([
        { role: 'system', content: systemPrompt },
        { role: 'user', content: formattedQuery },
      ]);
      
      // Extract citations from response
      const { responseWithCitations, citations } = this._extractCitations(response.content);
      
      return {
        response: responseWithCitations,
        citations,
        sources,
        conflicts,
      };
    } catch (error) {
      console.error('Error generating response:', error);
      throw error;
    }
  }

  /**
   * Create system prompt for the LLM
   * @param {Object[]} conflicts - Detected conflicts
   * @returns {string} - System prompt
   */
  _createSystemPrompt(conflicts) {
    let prompt = `You are a legal research assistant specialized in analyzing legal documents and providing accurate information.

Your task is to answer the user's query based ONLY on the provided context from legal documents. Follow these guidelines:

1. Only use information present in the provided context.
2. If the context doesn't contain enough information to answer the query, state this clearly.
3. Cite your sources using [1], [2], etc., corresponding to the source numbers in the context.
4. Be precise and use legal terminology appropriately.
5. Structure your answer logically with clear sections if needed.
6. Provide direct quotes from the documents when relevant, citing the source.
7. Do not make up information or draw from your general knowledge outside the provided context.`;
    
    // Add conflict handling instructions if conflicts are detected
    if (conflicts && conflicts.length > 0) {
      prompt += `

8. IMPORTANT: The provided documents contain potential conflicts in the following sections: ${conflicts.map(c => c.section).join(', ')}.
9. When addressing these conflicting sections, clearly identify the discrepancies between documents.
10. Present the different perspectives from each document without declaring which one is correct.
11. If relevant to the query, explain the implications of these conflicts.`;
    }
    
    return prompt;
  }

  /**
   * Format query with context and source information
   * @param {string} query - The user's query
   * @param {string} context - Context from retrieved documents
   * @param {Object[]} sources - Source information
   * @returns {string} - Formatted query
   */
  _formatQuery(query, context, sources) {
    // Format sources for reference
    const formattedSources = sources.map((source, index) => {
      const fileName = source.file_name || 'Unknown';
      const section = source.section ? `, ${source.section}` : '';
      const docType = source.document_type ? ` (${source.document_type})` : '';
      
      return `[${index + 1}] ${fileName}${section}${docType}`;
    }).join('\n');
    
    // Combine query, context, and sources
    return `Query: ${query}

Context from legal documents:
${context}

Sources:
${formattedSources}

Please answer the query based on the provided context, citing sources as [1], [2], etc.`;
  }

  /**
   * Extract citations from the generated response
   * @param {string} response - Generated response
   * @returns {Object} - Response with formatted citations and citation list
   */
  _extractCitations(response) {
    const citations = [];
    const citationPattern = /\[(\d+)\]/g;
    
    // Find all citations
    let match;
    while ((match = citationPattern.exec(response)) !== null) {
      const citation = parseInt(match[1], 10);
      if (!citations.includes(citation)) {
        citations.push(citation);
      }
    }
    
    return {
      responseWithCitations: response,
      citations: citations.sort((a, b) => a - b),
    };
  }

  /**
   * Format the final response with citations
   * @param {Object} responseData - Response data
   * @returns {string} - Formatted response
   */
  formatResponseWithCitations(responseData) {
    const { response, sources, conflicts } = responseData;
    
    let formattedResponse = response;
    
    // Add sources section
    if (sources && sources.length > 0) {
      formattedResponse += '\n\n**Sources:**\n';
      sources.forEach((source, index) => {
        const fileName = source.file_name || 'Unknown';
        const section = source.section ? `, ${source.section}` : '';
        
        formattedResponse += `[${index + 1}] ${fileName}${section}\n`;
      });
    }
    
    // Add conflicts section if conflicts are detected
    if (conflicts && conflicts.length > 0) {
      formattedResponse += '\n\n**Potential Conflicts:**\n';
      conflicts.forEach((conflict, index) => {
        formattedResponse += `${index + 1}. Conflict in ${conflict.section} between documents: ${conflict.documents.join(', ')}\n`;
      });
    }
    
    return formattedResponse;
  }
}

module.exports = ResponseGenerator;