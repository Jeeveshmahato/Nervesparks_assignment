import React, { useState } from 'react';
import { TextField, InputAdornment, IconButton, Box, Typography, Alert, Paper } from '@mui/material';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import KeyIcon from '@mui/icons-material/Key';

const ApiKeyInput = ({ apiKey, setApiKey }) => {
  const [showApiKey, setShowApiKey] = useState(false);
  const [error, setError] = useState('');

  const handleApiKeyChange = (e) => {
    const key = e.target.value;
    setApiKey(key);
    
    // Basic validation for OpenAI API key format
    if (key && !key.startsWith('sk-')) {
      setError('OpenAI API keys typically start with "sk-"');
    } else {
      setError('');
    }
  };

  return (
    <Paper variant="outlined" sx={{ p: 2, mb: 3 }}>
      <Box sx={{ mb: 1 }}>
        <Typography variant="h6" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <KeyIcon fontSize="small" />
          OpenAI API Key
        </Typography>
      </Box>
      
      <TextField
        fullWidth
        variant="outlined"
        placeholder="Enter your OpenAI API key"
        value={apiKey}
        onChange={handleApiKeyChange}
        type={showApiKey ? 'text' : 'password'}
        size="small"
        InputProps={{
          endAdornment: (
            <InputAdornment position="end">
              <IconButton
                aria-label="toggle api key visibility"
                onClick={() => setShowApiKey(!showApiKey)}
                edge="end"
              >
                {showApiKey ? <VisibilityOffIcon /> : <VisibilityIcon />}
              </IconButton>
            </InputAdornment>
          ),
        }}
      />
      
      {error && <Alert severity="warning" sx={{ mt: 1 }}>{error}</Alert>}
      
      <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
        Your API key is stored locally in your browser and never sent to our servers.
        You can get an API key from <a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener noreferrer">OpenAI's website</a>.
      </Typography>
    </Paper>
  );
};

export default ApiKeyInput;