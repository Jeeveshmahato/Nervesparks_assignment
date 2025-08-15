import React from 'react';
import { List, ListItem, ListItemText, ListItemSecondaryAction, IconButton, Typography, Box, Chip, Divider, Paper } from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import DescriptionIcon from '@mui/icons-material/Description';
import GavelIcon from '@mui/icons-material/Gavel';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import ArticleIcon from '@mui/icons-material/Article';

const DocumentList = ({ documents, onDeleteDocument }) => {
  if (!documents || documents.length === 0) {
    return (
      <Box sx={{ p: 2, textAlign: 'center' }}>
        <Typography variant="body2" color="text.secondary">
          No documents uploaded yet. Upload legal documents to begin your research.
        </Typography>
      </Box>
    );
  }

  // Get document type icon
  const getDocumentIcon = (docType) => {
    switch (docType?.toLowerCase()) {
      case 'case':
      case 'case law':
        return <GavelIcon />;
      case 'statute':
      case 'regulation':
        return <MenuBookIcon />;
      case 'contract':
      case 'agreement':
        return <ArticleIcon />;
      default:
        return <DescriptionIcon />;
    }
  };

  // Get document type color
  const getDocumentTypeColor = (docType) => {
    switch (docType?.toLowerCase()) {
      case 'case':
      case 'case law':
        return 'primary';
      case 'statute':
      case 'regulation':
        return 'secondary';
      case 'contract':
      case 'agreement':
        return 'success';
      default:
        return 'default';
    }
  };

  return (
    <Paper variant="outlined" sx={{ mb: 3 }}>
      <Box sx={{ p: 2, borderBottom: '1px solid rgba(0, 0, 0, 0.12)' }}>
        <Typography variant="h6">Uploaded Documents</Typography>
      </Box>
      <List dense>
        {documents.map((doc) => {
          const docType = doc.metadata?.document_type || doc.metadata?.type || 'Unknown';
          
          return (
            <ListItem key={doc.id}>
              <Box sx={{ mr: 1 }}>
                {getDocumentIcon(docType)}
              </Box>
              <ListItemText
                primary={doc.name}
                secondary={
                  <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1, mt: 0.5 }}>
                    <Chip 
                      label={docType} 
                      size="small" 
                      color={getDocumentTypeColor(docType)}
                      variant="outlined"
                    />
                    {doc.metadata?.parties && (
                      <Typography variant="caption" component="span">
                        {doc.metadata.parties}
                      </Typography>
                    )}
                  </Box>
                }
              />
              <ListItemSecondaryAction>
                <IconButton edge="end" aria-label="delete" onClick={() => onDeleteDocument(doc.id)}>
                  <DeleteIcon />
                </IconButton>
              </ListItemSecondaryAction>
            </ListItem>
          );
        })}
      </List>
    </Paper>
  );
};

export default DocumentList;