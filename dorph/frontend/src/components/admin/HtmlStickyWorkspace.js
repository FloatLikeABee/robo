import { useRef, useState } from 'react';
import { Box, Button, Dialog, IconButton, Stack, Typography } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { AnnotatedHtmlFrame } from './AnnotatedHtmlFrame';
import { PALETTE } from '../../lib/readingAnnotations';

export function HtmlStickyWorkspace({ open, onClose, title, html, surface, recordId }) {
  const [stickyColor, setStickyColor] = useState('amber');
  const [frameApi, setFrameApi] = useState(null);
  const addRef = useRef(null);

  return (
    <Dialog open={open} onClose={onClose} fullScreen>
      <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', bgcolor: '#0b1220' }}>
        <Stack
          direction="row"
          alignItems="center"
          spacing={1}
          sx={{ px: 1.5, py: 1, borderBottom: 1, borderColor: 'divider', flexShrink: 0 }}
        >
          <Typography variant="subtitle2" sx={{ flex: 1, minWidth: 0 }} noWrap>
            {title || 'HTML workspace'}
          </Typography>
          {PALETTE.map((color) => (
            <Button
              key={color.id}
              aria-label={`Sticky color ${color.id}`}
              onClick={() => setStickyColor(color.id)}
              sx={{
                minWidth: 20,
                width: 20,
                height: 20,
                p: 0,
                bgcolor: color.hex,
                border: stickyColor === color.id ? '2px solid #E5EDF5' : '1px solid #34404D',
              }}
            />
          ))}
          <Button
            ref={addRef}
            size="small"
            variant="contained"
            disabled={!frameApi}
            onClick={() => frameApi?.addSticky(stickyColor, addRef.current)}
          >
            Add sticky note
          </Button>
          <Button size="small" variant="outlined" disabled={!frameApi} onClick={() => frameApi?.deleteFocused()}>
            Delete
          </Button>
          <IconButton aria-label="Close workspace" onClick={onClose} sx={{ width: 44, height: 44 }}>
            <CloseIcon />
          </IconButton>
        </Stack>
        <Box sx={{ flex: 1, minHeight: 0 }}>
          <AnnotatedHtmlFrame
            title={title}
            html={html}
            surface={surface}
            recordId={recordId}
            stickyWorkspace
            bindApi={setFrameApi}
          />
        </Box>
      </Box>
    </Dialog>
  );
}