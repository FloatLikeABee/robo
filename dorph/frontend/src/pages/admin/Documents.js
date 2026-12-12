import React from 'react';
import { Box } from '@mui/material';
import { QueryClient, QueryClientProvider } from 'react-query';
import ScholarForge from './documents/ScholarForge';

const queryClient = new QueryClient();

export default function Documents() {
  return (
    <QueryClientProvider client={queryClient}>
      <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
        <ScholarForge suppressModuleHeader />
      </Box>
    </QueryClientProvider>
  );
}
