import axios from 'axios';

const API_URL = '/api/documents';

/**
 * Upload documents to the server
 * @param {File[]} files - Array of files to upload
 * @returns {Promise<Object>} - Upload result
 */
export const uploadDocuments = async (files) => {
  const formData = new FormData();
  
  files.forEach(file => {
    formData.append('documents', file);
  });
  
  try {
    const response = await axios.post(`${API_URL}/upload`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    
    return response.data;
  } catch (error) {
    if (error.response) {
      throw new Error(error.response.data.message || 'Error uploading documents');
    } else {
      throw new Error('Network error while uploading documents');
    }
  }
};

/**
 * Get all documents
 * @returns {Promise<Object>} - Documents data
 */
export const getDocuments = async () => {
  try {
    const response = await axios.get(API_URL);
    return response.data;
  } catch (error) {
    if (error.response) {
      throw new Error(error.response.data.message || 'Error fetching documents');
    } else {
      throw new Error('Network error while fetching documents');
    }
  }
};

/**
 * Delete a document
 * @param {number} id - Document ID
 * @returns {Promise<Object>} - Delete result
 */
export const deleteDocument = async (id) => {
  try {
    const response = await axios.delete(`${API_URL}/${id}`);
    return response.data;
  } catch (error) {
    if (error.response) {
      throw new Error(error.response.data.message || 'Error deleting document');
    } else {
      throw new Error('Network error while deleting document');
    }
  }
};