import React from 'react';
import { Box, Typography, Link } from '@mui/material';

const Footer = () => {
  return (
    <Box sx={{ mt: 6, mb: 3, textAlign: 'center' }}>
      <Typography variant="body2" color="text.secondary">
        © {new Date().getFullYear()} Legal Research Assistant
      </Typography>
      <Typography variant="caption" color="text.secondary">
        Powered by{' '}
        <Link href="https://js.langchain.com/" target="_blank" rel="noopener noreferrer">
          LangChain.js
        </Link>
        {' '}and{' '}
        <Link href="https://openai.com/" target="_blank" rel="noopener noreferrer">
          OpenAI
        </Link>
      </Typography>
      <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 1 }}>
        This tool is for research purposes only and does not constitute legal advice.
      </Typography>
    </Box>
  );
};

export default Footer;