import { useState, useEffect } from 'react';
import AppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';

import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import Alert from '@mui/material/Alert';
import AnalysisDisplay from './components/AnalysisDisplay';

const WS_URL = 'ws://localhost:8000/ws';

function App() {
  const [nowPlaying, setNowPlaying] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    console.log('useEffect: Setting up WebSocket');
    const ws = new WebSocket(WS_URL);

    ws.onopen = () => {
      console.log('WebSocket connection established');
      setError(null);
    };

    ws.onmessage = (event) => {
      console.log('WebSocket message received:', event.data);
      try {
        const data = JSON.parse(event.data);
        setNowPlaying(data);
        if (data.error) {
          setError(data.error);
        }
      } catch (e) {
        console.error('Error parsing WebSocket message:', e);
        setError('Error processing data from server.');
      } finally {
        setLoading(false);
      }
    };

    ws.onerror = (event) => {
      console.error('WebSocket error:', event);
      setError('WebSocket connection error. Is the backend running?');
      setLoading(false);
    };

    ws.onclose = () => {
      console.log('WebSocket connection closed');
      // Optional: implement reconnection logic here
    };

    return () => {
      console.log('useEffect: Cleaning up WebSocket');
      ws.close();
    };
  }, []);

  const renderContent = () => {
    if (loading && !nowPlaying) {
      return <CircularProgress />;
    }

    if (error) {
      return <Alert severity="error">{error}</Alert>;
    }

    if (nowPlaying && nowPlaying.message) {
      return (
        <Typography variant="h5" component="h2" gutterBottom>
          {nowPlaying.message}
        </Typography>
      );
    }

    if (nowPlaying && !nowPlaying.message) {
      return <AnalysisDisplay media={nowPlaying} />;
    }

    return null;
  };

  return (
    <Box sx={{ flexGrow: 1 }}>
      <AppBar position="static">
        <Toolbar>
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            Plex Analysis Dashboard
          </Typography>
        </Toolbar>
      </AppBar>
      <Box sx={{ p: 2, height: 'calc(100vh - 64px)' }}>
        {renderContent()}
      </Box>
    </Box>
  );
}

export default App;
