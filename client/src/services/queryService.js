import axios from 'axios';

const API_URL = '/api/query';

/**
 * Submit a query to the server
 * @param {Object} queryData - Query data
 * @param {string} queryData.query - The query text
 * @param {number} queryData.k - Number of results to retrieve
 * @param {boolean} queryData.useMMR - Whether to use MMR for diverse results
 * @param {Object} queryData.filterCriteria - Filter criteria
 * @param {boolean} queryData.showConflicts - Whether to detect conflicts
 * @returns {Promise<Object>} - Query result
 */
export const submitQuery = async (queryData) => {
  try {
    const response = await axios.post(API_URL, queryData);
    return response.data;
  } catch (error) {
    if (error.response) {
      throw new Error(error.response.data.message || 'Error processing query');
    } else {
      throw new Error('Network error while processing query');
    }
  }
};

/**
 * Retrieve relevant documents without generating a response
 * @param {Object} queryData - Query data
 * @param {string} queryData.query - The query text
 * @param {number} queryData.k - Number of results to retrieve
 * @param {boolean} queryData.useMMR - Whether to use MMR for diverse results
 * @param {Object} queryData.filterCriteria - Filter criteria
 * @returns {Promise<Object>} - Retrieved documents
 */
export const retrieveDocuments = async (queryData) => {
  try {
    const response = await axios.post(`${API_URL}/retrieve`, queryData);
    return response.data;
  } catch (error) {
    if (error.response) {
      throw new Error(error.response.data.message || 'Error retrieving documents');
    } else {
      throw new Error('Network error while retrieving documents');
    }
  }
};

/**
 * Detect conflicts between documents for a query
 * @param {Object} queryData - Query data
 * @param {string} queryData.query - The query text
 * @param {number} queryData.k - Number of results to retrieve
 * @param {Object} queryData.filterCriteria - Filter criteria
 * @returns {Promise<Object>} - Detected conflicts
 */
export const detectConflicts = async (queryData) => {
  try {
    const response = await axios.post(`${API_URL}/conflicts`, queryData);
    return response.data;
  } catch (error) {
    if (error.response) {
      throw new Error(error.response.data.message || 'Error detecting conflicts');
    } else {
      throw new Error('Network error while detecting conflicts');
    }
  }
};