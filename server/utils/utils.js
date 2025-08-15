const path = require('path');
const fs = require('fs');
const os = require('os');

/**
 * Format a legal citation based on document type
 * @param {Object} source - Source information
 * @param {string} source.file_name - Name of the file
 * @param {string} source.document_type - Type of document
 * @param {string} source.section - Section of the document
 * @param {string} source.subsection - Subsection of the document
 * @returns {string} - Formatted citation
 */
function formatLegalCitation(source) {
  const fileName = source.file_name || 'Unknown';
  const section = source.section || '';
  const documentType = source.document_type || 'document';
  
  let citation = fileName;
  
  if (section) {
    citation += `, ${section}`;
  }
  
  if (source.page) {
    citation += `, p. ${source.page}`;
  }
  
  // Add document type-specific formatting
  if (documentType === 'case_law') {
    if (source.citations && source.citations.length > 0) {
      citation += ` (${source.citations[0]})`;
    }
  } else if (documentType === 'statute') {
    if (source.subsection) {
      citation += `, § ${source.subsection}`;
    }
  } else if (documentType === 'contract') {
    if (source.subsection) {
      citation += `, clause ${source.subsection}`;
    }
  }
  
  return citation;
}

/**
 * Extract metadata from a file
 * @param {string} filePath - Path to the file
 * @returns {Object} - File metadata
 */
function extractDocumentMetadata(filePath) {
  const stats = fs.statSync(filePath);
  const ext = path.extname(filePath).toLowerCase();
  const fileName = path.basename(filePath);
  
  return {
    file_name: fileName,
    file_path: filePath,
    file_size: stats.size,
    file_type: ext.replace('.', ''),
    created_at: stats.birthtime,
    modified_at: stats.mtime,
  };
}

/**
 * Create a temporary file
 * @param {Buffer} data - File data
 * @param {string} extension - File extension
 * @returns {string} - Path to the temporary file
 */
function createTempFile(data, extension) {
  const tempDir = path.join(os.tmpdir(), 'legal-assistant');
  
  // Ensure temp directory exists
  if (!fs.existsSync(tempDir)) {
    fs.mkdirSync(tempDir, { recursive: true });
  }
  
  const tempFilePath = path.join(tempDir, `${Date.now()}${extension}`);
  fs.writeFileSync(tempFilePath, data);
  
  return tempFilePath;
}

/**
 * Detect document type based on content and filename
 * @param {string} text - Document text
 * @param {string} filePath - Path to the file
 * @returns {string} - Detected document type
 */
function detectDocumentType(text, filePath) {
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
  
  return 'unknown';
}

/**
 * Normalize legal terms for consistency
 * @param {string} text - Text containing legal terms
 * @returns {string} - Text with normalized legal terms
 */
function normalizeLegalTerms(text) {
  // Common legal term variations to normalize
  const normalizations = [
    { pattern: /plaintiff(s)?/gi, replacement: 'Plaintiff$1' },
    { pattern: /defendant(s)?/gi, replacement: 'Defendant$1' },
    { pattern: /court(s)?/gi, replacement: 'Court$1' },
    { pattern: /section(s)?/gi, replacement: 'Section$1' },
    { pattern: /article(s)?/gi, replacement: 'Article$1' },
    { pattern: /clause(s)?/gi, replacement: 'Clause$1' },
    { pattern: /paragraph(s)?/gi, replacement: 'Paragraph$1' },
    { pattern: /exhibit(s)?/gi, replacement: 'Exhibit$1' },
    { pattern: /appendix(es)?/gi, replacement: 'Appendix$1' },
    { pattern: /statute(s)?/gi, replacement: 'Statute$1' },
    { pattern: /regulation(s)?/gi, replacement: 'Regulation$1' },
  ];
  
  let normalizedText = text;
  for (const { pattern, replacement } of normalizations) {
    normalizedText = normalizedText.replace(pattern, replacement);
  }
  
  return normalizedText;
}

/**
 * Extract legal entities from text
 * @param {string} text - Text to extract entities from
 * @returns {Object} - Extracted entities
 */
function extractLegalEntities(text) {
  const entities = {
    parties: [],
    dates: [],
    monetary_values: [],
    citations: [],
  };
  
  // Extract party names (e.g., "Party A", "John Doe")
  const partyPattern = /(?:party|plaintiff|defendant|petitioner|respondent)\s+([A-Z][A-Za-z\s,\.]+?)(?=[,\.\n]|$)/gi;
  let match;
  while ((match = partyPattern.exec(text)) !== null) {
    if (match[1] && !entities.parties.includes(match[1].trim())) {
      entities.parties.push(match[1].trim());
    }
  }
  
  // Extract dates (various formats)
  const datePattern = /(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}|\d{1,2}(?:st|nd|rd|th)?\s+(?:of\s+)?(?:January|February|March|April|May|June|July|August|September|October|November|December)(?:\s+\d{2,4})?)/gi;
  while ((match = datePattern.exec(text)) !== null) {
    if (match[1] && !entities.dates.includes(match[1])) {
      entities.dates.push(match[1]);
    }
  }
  
  // Extract monetary values
  const monetaryPattern = /\$\s*\d+(?:[,\.]\d+)*(?:\s*(?:USD|dollars|million|billion))?/gi;
  while ((match = monetaryPattern.exec(text)) !== null) {
    if (match[0] && !entities.monetary_values.includes(match[0])) {
      entities.monetary_values.push(match[0]);
    }
  }
  
  // Extract legal citations
  const citationPattern = /(?:\d+\s+[A-Za-z\.]+\s+\d+|\d+\s+[A-Z\.]+[A-Za-z\.\s]+§\s+\d+[A-Za-z\d\-]*)/g;
  while ((match = citationPattern.exec(text)) !== null) {
    if (match[0] && !entities.citations.includes(match[0])) {
      entities.citations.push(match[0]);
    }
  }
  
  return entities;
}

module.exports = {
  formatLegalCitation,
  extractDocumentMetadata,
  createTempFile,
  detectDocumentType,
  normalizeLegalTerms,
  extractLegalEntities,
};