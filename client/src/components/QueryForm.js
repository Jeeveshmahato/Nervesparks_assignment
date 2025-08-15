import React, { useState } from 'react';
import { TextField, Button, Box, FormControl, InputLabel, Select, MenuItem, FormControlLabel, Checkbox, Slider, Typography, Alert, CircularProgress } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import { submitQuery } from '../services/queryService';

const QueryForm = ({ documents, apiKey, onQuerySubmit, setLoading, setError }) => {
  const [query, setQuery] = useState('');
  const [k, setK] = useState(5);
  const [useMMR, setUseMMR] = useState(true);
  const [showConflicts, setShowConflicts] = useState(true);
  const [selectedDocuments, setSelectedDocuments] = useState([]);
  const [selectedDocumentTypes, setSelectedDocumentTypes] = useState([]);
  const [localError, setLocalError] = useState(null);
  const [localLoading, setLocalLoading] = useState(false);

  // Get unique document types
  const documentTypes = [...new Set(documents.map(doc => doc.metadata?.document_type || doc.metadata?.type || 'unknown'))];

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!query.trim()) {
      setLocalError('Please enter a query');
      return;
    }
    
    if (!apiKey) {
      setLocalError('Please enter your OpenAI API key first');
      return;
    }
    
    if (documents.length === 0) {
      setLocalError('Please upload at least one document first');
      return;
    }
    
    setLocalLoading(true);
    setLoading(true);
    setLocalError(null);
    setError(null);
    
    try {
      // Prepare filter criteria
      const filterCriteria = {};
      if (selectedDocuments.length > 0) {
        filterCriteria.file_name = { $in: selectedDocuments };
      }
      if (selectedDocumentTypes.length > 0) {
        filterCriteria.document_type = { $in: selectedDocumentTypes };
      }
      
      // Submit query
      const response = await submitQuery({
        query,
        k,
        useMMR,
        filterCriteria: Object.keys(filterCriteria).length > 0 ? filterCriteria : null,
        showConflicts,
      });
      
      // Pass response to parent component
      onQuerySubmit(response);
    } catch (error) {
      setLocalError(error.message);
      setError(error.message);
    } finally {
      setLocalLoading(false);
      setLoading(false);
    }
  };

  return (
    <Box component="form" onSubmit={handleSubmit} sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      {localError && <Alert severity="error">{localError}</Alert>}
      
      <TextField
        label="Enter your legal query"
        variant="outlined"
        fullWidth
        multiline
        rows={3}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        disabled={localLoading}
      />
      
      <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 2 }}>
        <FormControl fullWidth>
          <InputLabel>Filter by Document</InputLabel>
          <Select
            multiple
            value={selectedDocuments}
            onChange={(e) => setSelectedDocuments(e.target.value)}
            label="Filter by Document"
            disabled={localLoading}
          >
            {documents.map((doc) => (
              <MenuItem key={doc.id} value={doc.name}>
                {doc.name}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        
        <FormControl fullWidth>
          <InputLabel>Filter by Type</InputLabel>
          <Select
            multiple
            value={selectedDocumentTypes}
            onChange={(e) => setSelectedDocumentTypes(e.target.value)}
            label="Filter by Type"
            disabled={localLoading}
          >
            {documentTypes.map((type) => (
              <MenuItem key={type} value={type}>
                {type}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </Box>
      
      <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 2, alignItems: 'center' }}>
        <Box sx={{ width: '100%', maxWidth: 300 }}>
          <Typography gutterBottom>Number of chunks to retrieve: {k}</Typography>
          <Slider
            value={k}
            onChange={(e, newValue) => setK(newValue)}
            min={3}
            max={15}
            step={1}
            marks
            valueLabelDisplay="auto"
            disabled={localLoading}
          />
        </Box>
        
        <FormControlLabel
          control={
            <Checkbox
              checked={useMMR}
              onChange={(e) => setUseMMR(e.target.checked)}
              disabled={localLoading}
            />
          }
          label="Use MMR for diverse results"
        />
        
        <FormControlLabel
          control={
            <Checkbox
              checked={showConflicts}
              onChange={(e) => setShowConflicts(e.target.checked)}
              disabled={localLoading}
            />
          }
          label="Detect conflicts"
        />
      </Box>
      
      <Button
        type="submit"
        variant="contained"
        color="primary"
        startIcon={localLoading ? <CircularProgress size={20} color="inherit" /> : <SearchIcon />}
        disabled={localLoading || !query.trim()}
        sx={{ alignSelf: 'flex-start' }}
      >
        {localLoading ? 'Searching...' : 'Search'}
      </Button>
    </Box>
  );
};

export default QueryForm;