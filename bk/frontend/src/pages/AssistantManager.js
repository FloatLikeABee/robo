import React, { useState, useEffect, useRef } from 'react';
import {
  Box,
  Button,
  TextField,
  Typography,
  Paper,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  CircularProgress,
  Chip,
  Tooltip,
  Snackbar,
  Alert,
} from '@mui/material';
import {
  Delete as DeleteIcon,
  Edit as EditIcon,
  Add as AddIcon,
  SmartToy as AssistantIcon,
} from '@mui/icons-material';
import ModuleShell from '../components/ModuleShell';
import ScopedChatModal from '../components/ScopedChatModal';
import api from '../services/api';
import {
  APPLIED_ASSISTANT_MSG,
  parseAppliedAssistantMessage,
  postToDorph,
  subscribeAppliedAssistantChannel,
} from '../lib/appliedAssistantChannel';
import { useConfirm } from '../components/ConfirmDialog';
import { CARD_HEIGHT, CARD_WIDTH, filterRecords, namedRecords, pageSizeForRegion, pageWindow } from '../lib/cardPage';

const EMPTY_FORM = {
  name: '',
  description: '',
  system_prompt: '',
  llm_provider: 'gemini',
  model_name: '',
  rag_collections: [],
};

const providerLabel = (p) => {
  const v = String(p || '').toLowerCase();
  if (!v) return 'Default';
  return v.charAt(0).toUpperCase() + v.slice(1);
};

const AssistantManager = ({ embedded = false }) => {
  const { confirm } = useConfirm();
  const [assistants, setAssistants] = useState([]);
  const [assistantQuery, setAssistantQuery] = useState('');
  const [assistantPage, setAssistantPage] = useState(0);
  const [assistantPageSize, setAssistantPageSize] = useState(8);
  const assistantGridRef = useRef(null);
  const [collections, setCollections] = useState([]);
  const [loading, setLoading] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [appliedAssistant, setAppliedAssistant] = useState(null);
  const [chatAssistant, setChatAssistant] = useState(null);
  const [toast, setToast] = useState('');

  const fetchAssistants = async () => {
    setLoading(true);
    try {
      const data = await api.getAssistants();
      setAssistants(Array.isArray(data) ? data : data?.assistants || []);
    } catch (e) {
      console.error('Failed to load assistants', e);
    } finally {
      setLoading(false);
    }
  };

  const fetchCollections = async () => {
    try {
      const list = await api.getRAGCollections();
      setCollections(Array.isArray(list) ? list : list?.collections || []);
    } catch (e) {
      console.error('Failed to load RAG collections', e);
      setCollections([]);
    }
  };

  useEffect(() => {
    fetchAssistants();
    fetchCollections();
  }, []);

  useEffect(() => {
    const applyState = (assistant) => setAppliedAssistant(assistant);
    const onWindow = (event) => {
      const parsed = parseAppliedAssistantMessage(event.data);
      if (parsed?.type === APPLIED_ASSISTANT_MSG.STATE) applyState(parsed.assistant);
    };
    window.addEventListener('message', onWindow);
    const unsub = subscribeAppliedAssistantChannel((data) => {
      const parsed = parseAppliedAssistantMessage(data);
      if (parsed?.type === APPLIED_ASSISTANT_MSG.STATE) applyState(parsed.assistant);
    });
    postToDorph({ type: APPLIED_ASSISTANT_MSG.REQUEST });
    return () => {
      window.removeEventListener('message', onWindow);
      unsub();
    };
  }, []);

  const handleSave = async () => {
    const selectedRags = Array.isArray(form.rag_collections) ? form.rag_collections : [];
    const payload = {
      name: form.name,
      description: form.description,
      system_prompt: form.system_prompt,
      llm_provider: form.llm_provider,
      model_name: form.model_name || undefined,
      existing_rag_collections: selectedRags,
    };
    try {
      if (editingId) {
        await api.updateAssistant(editingId, payload);
      } else {
        await api.createAssistant(payload);
      }
      setDialogOpen(false);
      setForm(EMPTY_FORM);
      setEditingId(null);
      await fetchAssistants();
    } catch (e) {
      console.error('Failed to save assistant', e);
    }
  };

  const handleEdit = (a) => {
    setEditingId(a.id);
    setForm({
      name: a.name || '',
      description: a.description || '',
      system_prompt: a.system_prompt || '',
      llm_provider: a.llm_provider || 'gemini',
      model_name: a.model_name || '',
      rag_collections: Array.isArray(a.rag_collections) ? a.rag_collections : [],
    });
    setDialogOpen(true);
    void fetchCollections();
  };

  const handleDelete = async (id) => {
    if (!(await confirm({ message: 'Delete this assistant?', danger: true, confirmLabel: 'Delete' }))) return;
    try {
      await api.deleteAssistant(id);
      await fetchAssistants();
    } catch (e) {
      console.error('Failed to delete assistant', e);
    }
  };

  useEffect(() => {
    const el = assistantGridRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      setAssistantPageSize(pageSizeForRegion(rect.width, Math.max(rect.height, CARD_HEIGHT), CARD_WIDTH, CARD_HEIGHT));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [loading, assistants.length]);

  const visibleAssistants = filterRecords(
    namedRecords(assistants, (row) => row.name),
    assistantQuery,
    (row) => row.name,
  );
  const assistantWindow = pageWindow(visibleAssistants, assistantPage, assistantPageSize);

  return (
    <ModuleShell title={embedded ? '' : 'Assistants'} helpText="">
      <Box sx={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', gap: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexShrink: 0 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 700, flexShrink: 0 }}>Assistants</Typography>
          <TextField
            size="small"
            fullWidth
            placeholder="Search assistants"
            value={assistantQuery}
            onChange={(e) => {
              setAssistantQuery(e.target.value);
              setAssistantPage(0);
            }}
            inputProps={{ 'aria-label': 'Search assistants' }}
          />
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => {
              setEditingId(null);
              setForm(EMPTY_FORM);
              setDialogOpen(true);
              void fetchCollections();
            }}
            sx={{ height: 36, px: 2, flexShrink: 0, whiteSpace: 'nowrap' }}
          >
            New Assistant
          </Button>
        </Box>

        <Box ref={assistantGridRef} sx={{ flex: 1, minHeight: 160, overflow: 'auto', pr: 0.5 }}>
          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
              <CircularProgress size={32} />
            </Box>
          ) : visibleAssistants.length === 0 ? (
            <Typography variant="body2" color="text.secondary" sx={{ py: 2 }}>
              {assistantQuery.trim() ? 'No assistants match.' : 'No assistants yet.'}
            </Typography>
          ) : (
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: `repeat(auto-fill, ${CARD_WIDTH}px)`,
                gap: 1,
                pb: 1,
                justifyContent: 'start',
              }}
            >
              {assistantWindow.items.map((a) => {
                const rags = Array.isArray(a.rag_collections) ? a.rag_collections : [];
                const isApplied = appliedAssistant && String(appliedAssistant.id) === String(a.id);
                return (
                  <Paper
                    key={a.id}
                    elevation={0}
                    role="button"
                    tabIndex={0}
                    onClick={() => setChatAssistant(a)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setChatAssistant(a);
                      }
                    }}
                    aria-label={`Chat with ${a.name}`}
                    sx={{
                      position: 'relative',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 0.5,
                      p: 1.25,
                      pb: 4.75,
                      width: CARD_WIDTH,
                      height: CARD_HEIGHT,
                      flexShrink: 0,
                      borderRadius: 2.5,
                      overflow: 'hidden',
                      border: '1px solid',
                      borderColor: isApplied ? 'rgba(52, 211, 153, 0.55)' : 'rgba(56, 189, 248, 0.18)',
                      background:
                        'linear-gradient(155deg, rgba(6,10,18,0.98) 0%, rgba(26,45,74,0.42) 55%, rgba(10,15,26,0.95) 100%)',
                      transition: 'transform 0.18s ease, border-color 0.18s ease, box-shadow 0.18s ease',
                      '&:hover': {
                        transform: 'translateY(-3px)',
                        borderColor: 'rgba(56, 189, 248, 0.45)',
                        boxShadow: '0 12px 32px rgba(14, 165, 233, 0.12)',
                      },
                      '&::before': {
                        content: '""',
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        right: 0,
                        height: 3,
                        background: '#65D6C4',
                      },
                    }}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, minWidth: 0 }}>
                      <AssistantIcon sx={{ fontSize: 18, color: '#65D6C4', flexShrink: 0 }} />
                      <Typography
                        variant="body2"
                        sx={{ fontWeight: 700, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                        title={a.name}
                      >
                        {a.name}
                      </Typography>
                    </Box>
                    <Typography
                      variant="caption"
                      sx={{ color: '#93c5fd', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                      title={[providerLabel(a.llm_provider), a.model_name].filter(Boolean).join(' · ')}
                    >
                      {[providerLabel(a.llm_provider), a.model_name].filter(Boolean).join(' · ')}
                    </Typography>
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                        lineHeight: 1.4,
                      }}
                    >
                      {a.description?.trim() || 'No description'}
                    </Typography>
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{ mt: 'auto', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', opacity: 0.8 }}
                      title={rags.join(', ')}
                    >
                      {rags.length === 0 ? 'No RAG' : `RAG: ${rags.join(', ')}`}
                    </Typography>

                    <Box
                      onClick={(e) => e.stopPropagation()}
                      sx={{
                        position: 'absolute',
                        left: 0,
                        right: 0,
                        bottom: 0,
                        display: 'flex',
                        justifyContent: 'flex-end',
                        gap: 0.5,
                        px: 0.5,
                        py: 0.25,
                        borderTop: '1px solid rgba(148, 163, 184, 0.12)',
                        bgcolor: 'rgba(6,10,18,0.92)',
                      }}
                    >
                      <Tooltip title="Edit">
                        <IconButton size="small" onClick={() => handleEdit(a)} aria-label={`Edit ${a.name}`}>
                          <EditIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Delete">
                        <IconButton size="small" onClick={() => handleDelete(a.id)} aria-label={`Delete ${a.name}`}>
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </Box>
                  </Paper>
                );
              })}
            </Box>
          )}
        </Box>
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 1, flexShrink: 0 }}>
          <Button size="small" disabled={assistantWindow.page === 0} onClick={() => setAssistantPage(assistantWindow.page - 1)}>Previous</Button>
          <Typography variant="body2" sx={{ fontVariantNumeric: 'tabular-nums' }}>{assistantWindow.page + 1} / {assistantWindow.pages}</Typography>
          <Button size="small" disabled={assistantWindow.page >= assistantWindow.pages - 1} onClick={() => setAssistantPage(assistantWindow.page + 1)}>Next</Button>
        </Box>
      </Box>

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>{editingId ? 'Edit Assistant' : 'New Assistant'}</DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}>
            <TextField
              label="Name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              fullWidth
            />
            <TextField
              label="Description"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              fullWidth
            />
            <TextField
              label="System Prompt"
              value={form.system_prompt}
              onChange={(e) => setForm({ ...form, system_prompt: e.target.value })}
              multiline
              rows={6}
              fullWidth
            />
            <FormControl fullWidth>
              <InputLabel>RAG collections</InputLabel>
              <Select
                multiple
                label="RAG collections"
                value={form.rag_collections}
                onChange={(e) => setForm({ ...form, rag_collections: e.target.value })}
                renderValue={(selected) => (
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                    {selected.map((value) => (
                      <Chip key={value} label={value} size="small" />
                    ))}
                  </Box>
                )}
              >
                {collections.map((collection) => {
                  const name = collection.name || collection;
                  const count = collection.count ?? collection.document_count;
                  return (
                    <MenuItem key={name} value={name}>
                      {name}
                      {count != null ? ` (${count} documents)` : ''}
                    </MenuItem>
                  );
                })}
              </Select>
            </FormControl>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleSave} variant="contained" disabled={!form.name || !form.system_prompt.trim()}>
            Save
          </Button>
        </DialogActions>
      </Dialog>

      <ScopedChatModal
        open={Boolean(chatAssistant)}
        onClose={() => setChatAssistant(null)}
        title={chatAssistant?.name || ''}
        subtitle={chatAssistant ? [
          [providerLabel(chatAssistant.llm_provider), chatAssistant.model_name].filter(Boolean).join(' · '),
          (chatAssistant.rag_collections || []).length ? `RAG: ${chatAssistant.rag_collections.join(', ')}` : null,
        ].filter(Boolean).join('   ·   ') : ''}
        placeholder="Ask this assistant…"
        onSend={async (q) => {
          const res = await api.runAssistant(chatAssistant.id, q);
          return res?.response || '';
        }}
      />

      <Snackbar
        open={Boolean(toast)}
        autoHideDuration={5000}
        onClose={() => setToast('')}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert severity="info" variant="filled" onClose={() => setToast('')}>
          {toast}
        </Alert>
      </Snackbar>
    </ModuleShell>
  );
};

export default AssistantManager;
