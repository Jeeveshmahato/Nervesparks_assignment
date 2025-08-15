const fs = require('fs');
const path = require('path');
const pdfjsLib = require('pdfjs-dist');
const mammoth = require('mammoth');
const { RecursiveCharacterTextSplitter } = require('langchain/text_splitter');
const { Document } = require('langchain/document');

class LegalDocumentProcessor {
  /**
   * Initialize the document processor
   * @param {number} chunkSize - The size of each text chunk
   * @param {number} chunkOverlap - The overlap between chunks
   */
  constructor(chunkSize = 1000, chunkOverlap = 200) {
    this.chunkSize = chunkSize;
    this.chunkOverlap = chunkOverlap;
    this.textSplitter = new RecursiveCharacterTextSplitter({
      chunkSize,
      chunkOverlap,
    });
  }

  /**
   * Process a legal document and return chunks with metadata
   * @param {string} filePath - Path to the document file
   * @returns {Promise<{chunks: Document[], metadata: Object}>} - Document chunks and metadata
   */
  async processDocument(filePath) {
    const fileExt = path.extname(filePath).toLowerCase();
    const fileName = path.basename(filePath);
    
    let text, metadata;
    
    if (fileExt === '.pdf') {
      [text, metadata] = await this._processPdf(filePath);
    } else if (fileExt === '.docx') {
      [text, metadata] = await this._processDocx(filePath);
    } else if (fileExt === '.txt') {
      [text, metadata] = await this._processTxt(filePath);
    } else {
      throw new Error(`Unsupported file format: ${fileExt}`);
    }
    
    // Extract document structure (sections, subsections)
    const structuredText = this._extractDocumentStructure(text);
    
    // Create chunks with enhanced metadata
    const chunks = await this._createChunksWithCitations(structuredText, fileName, metadata);
    
    return { chunks, metadata };
  }

  /**
   * Extract text and metadata from PDF file
   * @param {string} filePath - Path to the PDF file
   * @returns {Promise<[string, Object]>} - Text content and metadata
   */
  async _processPdf(filePath) {
    const data = new Uint8Array(fs.readFileSync(filePath));
    const loadingTask = pdfjsLib.getDocument({ data });
    const pdfDocument = await loadingTask.promise;
    
    const metadata = {
      source: filePath,
      type: 'pdf',
      pages: pdfDocument.numPages,
    };
    
    // Extract document info
    const info = await pdfDocument.getMetadata();
    if (info && info.info) {
      Object.entries(info.info).forEach(([key, value]) => {
        if (value) metadata[key.toLowerCase()] = value;
      });
    }
    
    // Extract text from each page
    let text = '';
    for (let pageNum = 1; pageNum <= pdfDocument.numPages; pageNum++) {
      const page = await pdfDocument.getPage(pageNum);
      const content = await page.getTextContent();
      const pageText = content.items.map(item => item.str).join(' ');
      text += `Page ${pageNum}:\n${pageText}\n\n`;
    }
    
    return [text, metadata];
  }

  /**
   * Extract text and metadata from DOCX file
   * @param {string} filePath - Path to the DOCX file
   * @returns {Promise<[string, Object]>} - Text content and metadata
   */
  async _processDocx(filePath) {
    const result = await mammoth.extractRawText({ path: filePath });
    const text = result.value;
    
    const metadata = {
      source: filePath,
      type: 'docx',
    };
    
    // Extract document structure and headings
    const structuredText = this._extractDocumentStructure(text);
    
    return [text, metadata];
  }

  /**
   * Extract text and metadata from TXT file
   * @param {string} filePath - Path to the TXT file
   * @returns {Promise<[string, Object]>} - Text content and metadata
   */
  async _processTxt(filePath) {
    const text = fs.readFileSync(filePath, 'utf8');
    
    const metadata = {
      source: filePath,
      type: 'txt',
    };
    
    // Try to detect document type based on content
    const documentType = this._detectDocumentType(text, filePath);
    if (documentType) {
      metadata.document_type = documentType;
    }
    
    return [text, metadata];
  }

  /**
   * Extract document structure (sections, subsections)
   * @param {string} text - Document text
   * @returns {Object} - Structured text with sections and subsections
   */
  _extractDocumentStructure(text) {
    // Initialize structure
    const structure = {
      full_text: text,
      sections: [],
    };
    
    // Regular expressions for common section patterns
    const sectionPatterns = [
      // Pattern for numbered sections (e.g., "1. Introduction")
      /^\s*(\d+\.\s*[A-Z][^\n]+)$/gm,
      // Pattern for capitalized sections (e.g., "INTRODUCTION")
      /^\s*([A-Z][A-Z\s]+)$/gm,
      // Pattern for titled sections (e.g., "Article I: Definitions")
      /^\s*(Article|Section)\s+[IVX\d]+[\s:\-]+([^\n]+)$/gim,
    ];
    
    // Find all potential sections
    let sections = [];
    for (const pattern of sectionPatterns) {
      let match;
      while ((match = pattern.exec(text)) !== null) {
        sections.push({
          title: match[1],
          start: match.index,
          text: match[0],
        });
      }
    }
    
    // Sort sections by their position in the text
    sections.sort((a, b) => a.start - b.start);
    
    // Extract content for each section
    for (let i = 0; i < sections.length; i++) {
      const section = sections[i];
      const nextSection = sections[i + 1];
      
      const sectionStart = section.start + section.text.length;
      const sectionEnd = nextSection ? nextSection.start : text.length;
      const sectionContent = text.substring(sectionStart, sectionEnd).trim();
      
      structure.sections.push({
        title: section.title,
        content: sectionContent,
        start_pos: section.start,
        end_pos: sectionEnd,
      });
    }
    
    return structure;
  }

  /**
   * Create chunks with citation information
   * @param {Object} structuredText - Document with structure information
   * @param {string} fileName - Name of the file
   * @param {Object} metadata - Document metadata
   * @returns {Promise<Document[]>} - Array of document chunks with metadata
   */
  async _createChunksWithCitations(structuredText, fileName, metadata) {
    const chunks = [];
    
    // If we have structured sections, create chunks for each section
    if (structuredText.sections && structuredText.sections.length > 0) {
      for (const section of structuredText.sections) {
        const sectionChunks = await this.textSplitter.createDocuments(
          [section.content],
          [
            {
              file_name: fileName,
              document_type: metadata.document_type || metadata.type,
              section: section.title,
              source: metadata.source,
              ...metadata,
            },
          ]
        );
        
        chunks.push(...sectionChunks);
      }
    } else {
      // If no sections were identified, chunk the entire document
      const docChunks = await this.textSplitter.createDocuments(
        [structuredText.full_text],
        [
          {
            file_name: fileName,
            document_type: metadata.document_type || metadata.type,
            source: metadata.source,
            ...metadata,
          },
        ]
      );
      
      chunks.push(...docChunks);
    }
    
    // Extract and add legal citations to metadata
    for (const chunk of chunks) {
      const citations = this._extractLegalCitations(chunk.pageContent);
      if (citations.length > 0) {
        chunk.metadata.citations = citations;
      }
    }
    
    return chunks;
  }

  /**
   * Extract legal citations from text using regex patterns
   * @param {string} text - Text to extract citations from
   * @returns {string[]} - Array of extracted citations
   */
  _extractLegalCitations(text) {
    const citations = [];
    
    // Common legal citation patterns
    const patterns = [
      // Case citations (e.g., "Smith v. Jones, 123 F.3d 456 (9th Cir. 1999)")
      /([A-Z][A-Za-z\s&'\.]+)\sv\.\s([A-Z][A-Za-z\s&'\.]+),\s\d+\s[A-Za-z\.\d]+\s\d+\s\([A-Za-z\.\s\d]+\s\d{4}\)/g,
      // Statute citations (e.g., "42 U.S.C. § 1983")
      /(\d+\s[A-Z\.]+[A-Za-z\.\s]+§\s\d+[A-Za-z\d\-]*)/g,
      // Regulation citations (e.g., "17 C.F.R. § 240.10b-5")
      /(\d+\s[A-Z\.]+[A-Za-z\.\s]+§\s\d+\.\d+[A-Za-z\d\-]*)/g,
    ];
    
    for (const pattern of patterns) {
      let match;
      while ((match = pattern.exec(text)) !== null) {
        citations.push(match[0]);
      }
    }
    
    return citations;
  }

  /**
   * Detect document type based on content and filename
   * @param {string} text - Document text
   * @param {string} filePath - Path to the file
   * @returns {string|null} - Detected document type or null
   */
  _detectDocumentType(text, filePath) {
    const fileName = path.basename(filePath).toLowerCase();
    
    // Check filename for clues
    if (fileName.includes('contract') || fileName.includes('agreement')) {
      return 'contract';
    } else if (fileName.includes('statute') || fileName.includes('code') || fileName.includes('act')) {
      return 'statute';
    } else if (fileName.includes('case') || fileName.includes('opinion') || fileName.includes('decision')) {
      return 'case_law';
    }
    
    // Check content for clues
    const firstFewLines = text.slice(0, 1000).toLowerCase();
    
    if (firstFewLines.includes('agreement') || firstFewLines.includes('contract') || 
        firstFewLines.includes('between the parties') || firstFewLines.includes('terms and conditions')) {
      return 'contract';
    } else if (firstFewLines.includes('statute') || firstFewLines.includes('public law') || 
              firstFewLines.includes('act') || firstFewLines.includes('section')) {
      return 'statute';
    } else if (firstFewLines.includes('court') || firstFewLines.includes('plaintiff') || 
              firstFewLines.includes('defendant') || firstFewLines.includes('v.')) {
      return 'case_law';
    }
    
    return null;
  }
}

module.exports = LegalDocumentProcessor;