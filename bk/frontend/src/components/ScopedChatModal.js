import React, { useEffect, useRef, useState } from 'react';
import {
  Box,
  Dialog,
  IconButton,
  TextField,
  Typography,
  CircularProgress,
  Tooltip,
  Alert,
} from '@mui/material';
import {
  Close as CloseIcon,
  Send as SendIcon,
  ContentCopy as CopyIcon,
  Check as CheckIcon,
  AutoAwesome as ScopeIcon,
} from '@mui/icons-material';
import ReactMarkdown from 'react-markdown';

/** Copy text to clipboard, with a fallback that works inside sandboxed iframes. */
const copyText = async (text) => {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (_) {
    /* fall through to legacy path */
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch (_) {
    return false;
  }
};

const markdownSx = {
  '& > *:first-of-type': { mt: 0 },
  '& > *:last-child': { mb: 0 },
  '& h1, & h2, & h3, & h4': { mt: 1.5, mb: 0.5, fontWeight: 700, lineHeight: 1.25 },
  '& p': { my: 0.75, lineHeight: 1.6 },
  '& ul, & ol': { pl: 2.5, my: 0.75 },
  '& li': { mb: 0.25 },
  '& code': {
    px: 0.5,
    py: 0.1,
    borderRadius: 0.75,
    bgcolor: 'rgba(148,163,184,0.16)',
    fontSize: '0.85em',
  },
  '& pre': {
    p: 1.25,
    borderRadius: 1.5,
    overflow: 'auto',
    bgcolor: 'rgba(2,6,14,0.85)',
    border: '1px solid rgba(56,189,248,0.18)',
  },
  '& pre code': { bgcolor: 'transparent', p: 0 },
  '& table': { borderCollapse: 'collapse', my: 1, width: '100%' },
  '& th, & td': { border: '1px solid rgba(148,163,184,0.25)', px: 1, py: 0.5, textAlign: 'left' },
  '& a': { color: '#83B9FF' },
  '& blockquote': {
    my: 1,
    pl: 1.5,
    borderLeft: '3px solid rgba(101,214,196,0.6)',
    color: 'text.secondary',
  },
};

const CopyButton = ({ text }) => {
  const [copied, setCopied] = useState(false);
  const onCopy = async () => {
    const ok = await copyText(text);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1300);
    }
  };
  return (
    <Tooltip title={copied ? 'Copied' : 'Copy'}>
      <IconButton
        size="small"
        onClick={onCopy}
        aria-label="Copy response"
        sx={{ color: copied ? '#65D6C4' : 'text.secondary', p: 0.5 }}
      >
        {copied ? <CheckIcon sx={{ fontSize: 16 }} /> : <CopyIcon sx={{ fontSize: 16 }} />}
      </IconButton>
    </Tooltip>
  );
};

/**
 * A scoped sub-chat window. The caller supplies `onSend(question) -> Promise<string>`,
 * which runs the question through a specific assistant or RAG collection so answers stay
 * within that scope. Answers render as markdown; each answer has a one-click copy button.
 */
export default function ScopedChatModal({ open, onClose, title, subtitle, placeholder, onSend }) {
  const [messages, setMessages] = useState([]); // { role: 'user' | 'assistant', text, error }
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef(null);

  // Fresh conversation whenever the modal opens or the scope (title) changes.
  useEffect(() => {
    if (open) {
      setMessages([]);
      setInput('');
      setLoading(false);
    }
  }, [open, title]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, loading]);

  const send = async () => {
    const q = input.trim();
    if (!q || loading) return;
    setInput('');
    setMessages((m) => [...m, { role: 'user', text: q }]);
    setLoading(true);
    try {
      const answer = await onSend(q);
      setMessages((m) => [...m, { role: 'assistant', text: (answer && String(answer).trim()) || '_No response._' }]);
    } catch (e) {
      const detail = e?.response?.data?.detail || e?.message || 'Request failed';
      setMessages((m) => [...m, { role: 'assistant', text: '', error: String(detail) }]);
    } finally {
      setLoading(false);
    }
  };

  const onKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      PaperProps={{
        sx: {
          height: '80vh',
          display: 'flex',
          flexDirection: 'column',
          borderRadius: 3,
          border: '1px solid rgba(56,189,248,0.22)',
          backgroundImage: 'linear-gradient(160deg, rgba(10,15,26,0.98), rgba(18,30,52,0.96))',
        },
      }}
    >
      {/* Header */}
      <Box
        sx={{
          px: 2,
          py: 1.5,
          display: 'flex',
          alignItems: 'center',
          gap: 1.25,
          borderBottom: '1px solid rgba(148,163,184,0.14)',
        }}
      >
        <ScopeIcon sx={{ color: '#65D6C4', fontSize: 22, flexShrink: 0 }} />
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 700 }} noWrap title={title}>
            {title}
          </Typography>
          {subtitle ? (
            <Typography variant="caption" color="text.secondary" noWrap title={subtitle}>
              {subtitle}
            </Typography>
          ) : null}
        </Box>
        <IconButton size="small" onClick={onClose} aria-label="Close chat">
          <CloseIcon fontSize="small" />
        </IconButton>
      </Box>

      {/* Messages */}
      <Box ref={scrollRef} sx={{ flex: 1, minHeight: 0, overflowY: 'auto', px: 2, py: 2 }}>
        {messages.length === 0 && !loading ? (
          <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', opacity: 0.75, gap: 1 }}>
            <ScopeIcon sx={{ fontSize: 40, color: '#65D6C4' }} />
            <Typography variant="body2" color="text.secondary">
              Ask anything. Answers come only from{' '}
              <Box component="span" sx={{ color: '#83B9FF' }}>{title}</Box>.
            </Typography>
          </Box>
        ) : null}

        {messages.map((msg, i) =>
          msg.role === 'user' ? (
            <Box key={i} sx={{ display: 'flex', justifyContent: 'flex-end', mb: 1.5 }}>
              <Box
                sx={{
                  maxWidth: '82%',
                  px: 1.5,
                  py: 1,
                  borderRadius: 2,
                  borderTopRightRadius: 4,
                  bgcolor: 'rgba(101,214,196,0.14)',
                  border: '1px solid rgba(101,214,196,0.3)',
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                }}
              >
                <Typography variant="body2">{msg.text}</Typography>
              </Box>
            </Box>
          ) : (
            <Box key={i} sx={{ display: 'flex', justifyContent: 'flex-start', mb: 1.5 }}>
              <Box
                sx={{
                  position: 'relative',
                  maxWidth: '88%',
                  px: 1.5,
                  py: 1,
                  pr: 4.5,
                  borderRadius: 2,
                  borderTopLeftRadius: 4,
                  bgcolor: 'rgba(8,13,24,0.72)',
                  border: '1px solid rgba(56,189,248,0.18)',
                  wordBreak: 'break-word',
                }}
              >
                {msg.error ? (
                  <Alert severity="error" variant="outlined" sx={{ py: 0 }}>
                    {msg.error}
                  </Alert>
                ) : (
                  <>
                    <Box sx={{ position: 'absolute', top: 4, right: 4 }}>
                      <CopyButton text={msg.text} />
                    </Box>
                    <Box sx={markdownSx} className="markdown-body">
                      <ReactMarkdown>{msg.text}</ReactMarkdown>
                    </Box>
                  </>
                )}
              </Box>
            </Box>
          ),
        )}

        {loading ? (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color: 'text.secondary', px: 0.5 }}>
            <CircularProgress size={16} sx={{ color: '#65D6C4' }} />
            <Typography variant="caption">Thinking…</Typography>
          </Box>
        ) : null}
      </Box>

      {/* Composer */}
      <Box
        sx={{
          px: 2,
          py: 1.5,
          display: 'flex',
          alignItems: 'flex-end',
          gap: 1,
          borderTop: '1px solid rgba(148,163,184,0.14)',
        }}
      >
        <TextField
          fullWidth
          size="small"
          multiline
          maxRows={5}
          placeholder={placeholder || 'Type a message…  (Enter to send, Shift+Enter for a new line)'}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onKeyDown}
          inputProps={{ 'aria-label': 'Message' }}
        />
        <Tooltip title="Send">
          <span>
            <IconButton
              color="primary"
              onClick={send}
              disabled={loading || !input.trim()}
              aria-label="Send message"
              sx={{ mb: 0.25 }}
            >
              <SendIcon />
            </IconButton>
          </span>
        </Tooltip>
      </Box>
    </Dialog>
  );
}
