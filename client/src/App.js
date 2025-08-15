import React, { useState, useEffect } from 'react';
import { Container, Box, Typography, Paper, CssBaseline, ThemeProvider, createTheme } from '@mui/material';
import DocumentUpload from './components/DocumentUpload';
import QueryForm from './components/QueryForm';
import ResponseDisplay from './components/ResponseDisplay';
import DocumentList from './components/DocumentList';
import ApiKeyInput from './components/ApiKeyInput';
import Header from './components/Header';
import Footer from './components/Footer';
import { getDocuments, deleteDocument } from './services/documentService';

// Create theme
const theme = createTheme({
  palette: {
    primary: {
      main: '#2c3e50',
    },
    secondary: {
      main: '#3498db',
    },
    background: {
      default: '#f5f5f5',
    },
  },
  typography: {
    fontFamily: '"Roboto", "Helvetica", "Arial", sans-serif',
    h1: {
      fontSize: '2.5rem',
      fontWeight: 500,
    },
    h2: {
      fontSize: '2rem',
      fontWeight: 500,
    },
    h3: {
      fontSize: '1.5rem',
      fontWeight: 500,
    },
  },
  components: {
    MuiPaper: {
      styleOverrides: {
        root: {
          padding: '20px',
          marginBottom: '20px',
        },
      },
    },
  },
});

function App() {
  const [documents, setDocuments] = useState([]);
  const [apiKey, setApiKey] = useState(localStorage.getItem('openai_api_key') || '');
  const [response, setResponse] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Load documents on component mount
  useEffect(() => {
    fetchDocuments();
  }, []);

  // Save API key to localStorage when it changes
  useEffect(() => {
    if (apiKey) {
      localStorage.setItem('openai_api_key', apiKey);
    }
  }, [apiKey]);

  // Fetch documents from the server
  const fetchDocuments = async () => {
    try {
      const data = await getDocuments();
      setDocuments(data.documents);
    } catch (error) {
      setError('Error fetching documents: ' + error.message);
    }
  };

  // Handle document upload success
  const handleUploadSuccess = () => {
    fetchDocuments();
  };

  // Handle document deletion
  const handleDeleteDocument = async (id) => {
    try {
      await deleteDocument(id);
      fetchDocuments();
    } catch (error) {
      setError('Error deleting document: ' + error.message);
    }
  };

  // Handle query submission
  const handleQuerySubmit = (responseData) => {
    setResponse(responseData);
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Header />
      <Container maxWidth="lg">
        <Box sx={{ my: 4 }}>
          <Typography variant="h1" component="h1" gutterBottom align="center">
            Legal Research Assistant
          </Typography>
          
          <Typography variant="subtitle1" paragraph align="center">
            Upload legal documents and ask questions to get insights across all documents.
          </Typography>

          {error && (
            <Paper elevation={3} sx={{ p: 2, mb: 3, bgcolor: '#ffebee' }}>
              <Typography color="error">{error}</Typography>
            </Paper>
          )}

          <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: 2 }}>
            <Box sx={{ flex: 1 }}>
              <Paper elevation={3}>
                <Typography variant="h3" component="h2" gutterBottom>
                  Settings
                </Typography>
                <ApiKeyInput apiKey={apiKey} setApiKey={setApiKey} />
              </Paper>

              <Paper elevation={3}>
                <Typography variant="h3" component="h2" gutterBottom>
                  Documents
                </Typography>
                <DocumentUpload onUploadSuccess={handleUploadSuccess} apiKey={apiKey} />
                <DocumentList 
                  documents={documents} 
                  onDeleteDocument={handleDeleteDocument} 
                />
              </Paper>
            </Box>

            <Box sx={{ flex: 2 }}>
              <Paper elevation={3}>
                <Typography variant="h3" component="h2" gutterBottom>
                  Ask a Question
                </Typography>
                <QueryForm 
                  documents={documents} 
                  apiKey={apiKey} 
                  onQuerySubmit={handleQuerySubmit}
                  setLoading={setLoading}
                  setError={setError}
                />
              </Paper>

              {response && (
                <Paper elevation={3}>
                  <Typography variant="h3" component="h2" gutterBottom>
                    Response
                  </Typography>
                  <ResponseDisplay 
                    response={response} 
                    loading={loading} 
                  />
                </Paper>
              )}
            </Box>
          </Box>
        </Box>
      </Container>
      <Footer />
    </ThemeProvider>
  );
}

export default App;