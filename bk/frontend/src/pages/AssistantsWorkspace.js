import React from 'react';
import { Box, Divider } from '@mui/material';
import AssistantManager from './AssistantManager';
import RAGManager from './RAGManager';

/** Assistants on the left, RAG collections on the right. */
export default function AssistantsWorkspace() {
  return (
    <Box
      sx={{
        flex: 1,
        minHeight: 0,
        display: 'flex',
        flexDirection: { xs: 'column', md: 'row' },
        gap: 1,
      }}
    >
      <Box sx={{ flex: 1, minWidth: 0, minHeight: 0, display: 'flex', overflow: 'hidden' }}>
        <AssistantManager embedded />
      </Box>
      <Divider
        flexItem
        orientation="vertical"
        sx={{ display: { xs: 'none', md: 'block' }, borderColor: 'divider' }}
      />
      <Divider sx={{ display: { md: 'none' }, borderColor: 'divider' }} />
      <Box sx={{ flex: 1, minWidth: 0, minHeight: 0, display: 'flex', overflow: 'hidden' }}>
        <RAGManager suppressModuleHeader />
      </Box>
    </Box>
  );
}
