import React from 'react';
import { Box, Typography, Divider, Chip, CircularProgress, Paper } from '@mui/material';
import ReactMarkdown from 'react-markdown';

const ResponseDisplay = ({ response, loading }) => {
  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!response) {
    return null;
  }

  return (
    <Box>
      <Box sx={{ mb: 3 }}>
        <ReactMarkdown>{response.response}</ReactMarkdown>
      </Box>

      {response.sources && response.sources.length > 0 && (
        <Box sx={{ mb: 3 }}>
          <Divider sx={{ mb: 2 }}>
            <Chip label="Sources" />
          </Divider>
          
          <Box component="ol" sx={{ pl: 2 }}>
            {response.sources.map((source, index) => {
              const fileName = source.file_name || 'Unknown';
              const section = source.section ? `, ${source.section}` : '';
              const docType = source.document_type ? ` (${source.document_type})` : '';
              
              return (
                <Box component="li" key={index} sx={{ mb: 1 }}>
                  <Typography variant="body2">
                    {fileName}{section}{docType}
                  </Typography>
                </Box>
              );
            })}
          </Box>
        </Box>
      )}

      {response.conflicts && response.conflicts.length > 0 && (
        <Box sx={{ mb: 3 }}>
          <Divider sx={{ mb: 2 }}>
            <Chip label="Potential Conflicts" color="warning" />
          </Divider>
          
          <Box component="ol" sx={{ pl: 2 }}>
            {response.conflicts.map((conflict, index) => (
              <Box component="li" key={index} sx={{ mb: 1 }}>
                <Typography variant="body2">
                  Conflict in <strong>{conflict.section}</strong> between documents: {conflict.documents.join(', ')}
                </Typography>
              </Box>
            ))}
          </Box>
        </Box>
      )}

      <Box sx={{ mt: 2, display: 'flex', justifyContent: 'flex-end' }}>
        <Typography variant="caption" color="text.secondary">
          Response generated using LangChain and OpenAI
        </Typography>
      </Box>
    </Box>
  );
};

export default ResponseDisplay;