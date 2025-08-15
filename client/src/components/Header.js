import React from 'react';
import { Box, Typography, Paper } from '@mui/material';
import GavelIcon from '@mui/icons-material/Gavel';

const Header = () => {
  return (
    <Paper elevation={0} sx={{ p: 3, mb: 4, bgcolor: 'primary.main', color: 'primary.contrastText', borderRadius: 0 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        <GavelIcon sx={{ fontSize: 40 }} />
        <Box>
          <Typography variant="h4" component="h1" gutterBottom={false} sx={{ fontWeight: 'bold' }}>
            Legal Research Assistant
          </Typography>
          <Typography variant="subtitle1">
            AI-powered legal document analysis with citation tracking and conflict detection
          </Typography>
        </Box>
      </Box>
    </Paper>
  );
};

export default Header;