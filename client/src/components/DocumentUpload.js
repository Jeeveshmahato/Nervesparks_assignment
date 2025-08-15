import React, { useState } from 'react';
import { Button, Box, Typography, LinearProgress, Alert } from '@mui/material';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import { uploadDocuments } from '../services/documentService';

const DocumentUpload = ({ onUploadSuccess, apiKey }) => {
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const handleFileChange = (event) => {
    setFiles(Array.from(event.target.files));
    setError(null);
    setSuccess(null);
  };

  const handleUpload = async () => {
    if (!files.length) {
      setError('Please select files to upload');
      return;
    }

    if (!apiKey) {
      setError('Please enter your OpenAI API key first');
      return;
    }

    setUploading(true);
    setUploadProgress(0);
    setError(null);
    setSuccess(null);

    try {
      // Simulate progress
      const progressInterval = setInterval(() => {
        setUploadProgress((prev) => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return 90;
          }
          return prev + 10;
        });
      }, 500);

      // Upload files
      const result = await uploadDocuments(files);
      
      clearInterval(progressInterval);
      setUploadProgress(100);
      
      // Check for errors in individual file uploads
      const failedUploads = result.results.filter(r => !r.success);
      if (failedUploads.length > 0) {
        const errorMessages = failedUploads.map(f => `${f.name}: ${f.error}`).join(', ');
        setError(`Some files failed to upload: ${errorMessages}`);
        
        if (failedUploads.length < files.length) {
          setSuccess(`Successfully uploaded ${files.length - failedUploads.length} out of ${files.length} files`);
        }
      } else {
        setSuccess(`Successfully uploaded ${files.length} file(s)`);
      }
      
      // Clear file input
      setFiles([]);
      document.getElementById('document-upload').value = '';
      
      // Notify parent component
      onUploadSuccess();
    } catch (error) {
      setError(`Error uploading documents: ${error.message}`);
    } finally {
      setUploading(false);
    }
  };

  return (
    <Box sx={{ mb: 3 }}>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <input
          accept=".pdf,.docx,.txt"
          style={{ display: 'none' }}
          id="document-upload"
          type="file"
          multiple
          onChange={handleFileChange}
          disabled={uploading}
        />
        
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <label htmlFor="document-upload">
            <Button
              variant="contained"
              component="span"
              startIcon={<UploadFileIcon />}
              disabled={uploading}
            >
              Select Files
            </Button>
          </label>
          
          <Button
            variant="contained"
            color="primary"
            onClick={handleUpload}
            disabled={!files.length || uploading}
          >
            Upload
          </Button>
        </Box>
        
        {files.length > 0 && (
          <Typography variant="body2">
            {files.length} file(s) selected: {files.map(f => f.name).join(', ')}
          </Typography>
        )}
        
        {uploading && (
          <Box sx={{ width: '100%' }}>
            <LinearProgress variant="determinate" value={uploadProgress} />
            <Typography variant="body2" align="center">
              {uploadProgress}%
            </Typography>
          </Box>
        )}
        
        {error && <Alert severity="error">{error}</Alert>}
        {success && <Alert severity="success">{success}</Alert>}
      </Box>
    </Box>
  );
};

export default DocumentUpload;