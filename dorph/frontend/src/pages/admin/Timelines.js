import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Stack,
  Tab,
  Tabs,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import PublishOutlinedIcon from '@mui/icons-material/PublishOutlined';
import RefreshIcon from '@mui/icons-material/Refresh';
import SaveOutlinedIcon from '@mui/icons-material/SaveOutlined';
import { tranApi, tranEndpoints } from '../../api/tranClient';
import BentoMasterRail from '../../components/admin/BentoMasterRail';
import { useConfirm } from '../../components/ConfirmDialog';
import MarkdownEditor from '../../components/admin/MarkdownEditor';
import { AnnotatedHtmlFrame } from '../../components/admin/AnnotatedHtmlFrame';
import { HtmlStickyWorkspace } from '../../components/admin/HtmlStickyWorkspace';
import { parseTimelinePaste } from '../../lib/timelinePaste';

const MAX_FILE_BYTES = 5 * 1024 * 1024;

function publicTimelineHref(item) {
  const path = String(item?.published_path || '').trim();
  if (path.startsWith('/api/tran/public/timelines/')) {
    return path;
  }
  return item?.published_url || path || '';
}

function formatWhen(v) {
  if (!v) return '';
  try {
    return new Date(v).toLocaleString();
  } catch {
    return String(v);
  }
}

function allowedFile(file) {
  if (!file?.name) return false;
  const lower = file.name.toLowerCase();
  return lower.endsWith('.txt') || lower.endsWith('.pdf') || lower.endsWith('.md') || lower.endsWith('.markdown');
}

export default function Timelines() {
  const { confirm } = useConfirm();
  const title = 'Timelines';

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [selected, setSelected] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [previewTab, setPreviewTab] = useState(0);
  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const [draftMd, setDraftMd] = useState('');
  const [savingMd, setSavingMd] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [createTitle, setCreateTitle] = useState('');
  const [createDescription, setCreateDescription] = useState('');
  const [createEvents, setCreateEvents] = useState([{ time: '', detail: '' }]);
  const [paste, setPaste] = useState('');
  const [url, setUrl] = useState('');
  const [file, setFile] = useState(null);
  const [formWarning, setFormWarning] = useState('');
  const [creating, setCreating] = useState(false);

  const [publishing, setPublishing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadList = useCallback(async () => {
    const res = await tranApi.get(tranEndpoints.timelines);
    const list = Array.isArray(res.data) ? res.data : [];
    setItems(list);
    return list;
  }, []);

  useEffect(() => {
    loadList()
      .then((list) => {
        setSelectedId((cur) => {
          if (cur != null) return cur;
          const ordered = [...list].sort((a, b) =>
            String(b.last_updated || '').localeCompare(String(a.last_updated || ''))
          );
          return ordered[0]?.id ?? null;
        });
      })
      .catch((err) => setError(err.response?.data?.error || err.message || 'Failed to load timelines'))
      .finally(() => setLoading(false));
  }, [loadList]);

  const loadDetail = useCallback(async (id) => {
    if (id == null) {
      setSelected(null);
      return;
    }
    setDetailLoading(true);
    setError('');
    try {
      const res = await tranApi.get(tranEndpoints.timeline(id));
      setSelected(res.data || null);
      setDraftMd(res.data?.markdown_content || '');
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Failed to load timeline');
      setSelected(null);
    } finally {
      setDetailLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDetail(selectedId);
  }, [selectedId, loadDetail]);

  const sorted = useMemo(
    () =>
      [...items].sort((a, b) => String(b.last_updated || '').localeCompare(String(a.last_updated || ''))),
    [items]
  );

  const resetCreateForm = () => {
    setCreateTitle('');
    setCreateDescription('');
    setCreateEvents([{ time: '', detail: '' }]);
    setPaste('');
    setUrl('');
    setFile(null);
    setFormWarning('');
  };

  const applyCreated = (created) => {
    if (!created || created.id == null) return;
    setItems((prev) => {
      const rest = prev.filter((n) => n.id !== created.id);
      return [created, ...rest];
    });
    setSelected(created);
    setSelectedId(created.id);
    setDraftMd(created.markdown_content || '');
    setPreviewTab(0);
  };

  const onSaveEvents = async () => {
    const events = createEvents
      .map((event) => ({ time: event.time.trim() || '—', detail: event.detail.trim() }))
      .filter((event) => event.detail);
    if (!createTitle.trim() || events.length === 0) {
      setFormWarning('Enter a title and at least one detail.');
      return;
    }
    if (creating) return;
    setCreating(true);
    setFormWarning('');
    try {
      const res = await tranApi.post(tranEndpoints.timelines, {
        title: createTitle.trim(),
        description: createDescription.trim(),
        events,
      });
      applyCreated(res.data);
      setCreateOpen(false);
      resetCreateForm();
      setInfo('Timeline saved.');
    } catch (err) {
      setFormWarning(err.response?.data?.error || err.message || 'Could not save the timeline');
    } finally {
      setCreating(false);
    }
  };

  const onCreate = async () => {
    const hasPaste = Boolean(paste.trim());
    const hasURL = Boolean(url.trim());
    const hasFile = Boolean(file);
    if (!hasPaste && !hasURL && !hasFile) {
      setFormWarning('Provide at least one source: upload a file, enter a URL, or paste content.');
      return;
    }
    if (file) {
      if (!allowedFile(file)) {
        setFormWarning('Only .txt, .pdf, and .md files are allowed.');
        return;
      }
      if (file.size > MAX_FILE_BYTES) {
        setFormWarning('File must be 5 MB or smaller.');
        return;
      }
    }
    if (creating) return;
    setCreating(true);
    setFormWarning('');
    setError('');
    setInfo('');
    try {
      const form = new FormData();
      if (createTitle.trim()) form.append('title', createTitle.trim());
      if (hasPaste) form.append('paste', paste.trim());
      if (hasURL) form.append('url', url.trim());
      if (hasFile) form.append('file', file);
      const res = await tranApi.post(tranEndpoints.timelines, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const created = res.data || {};
      if (created.id == null) {
        throw new Error('Create succeeded but no timeline id was returned');
      }
      setCreateOpen(false);
      resetCreateForm();
      setInfo('Timeline generated.');
      applyCreated(created);
      try {
        await loadList();
      } catch {
        /* keep created in local list */
      }
    } catch (err) {
      setFormWarning(err.response?.data?.error || err.message || 'Failed to generate timeline');
    } finally {
      setCreating(false);
    }
  };

  const onPublish = async () => {
    if (!selectedId || publishing) return;
    setPublishing(true);
    setError('');
    setInfo('');
    try {
      const res = await tranApi.post(tranEndpoints.timelinePublish(selectedId));
      setSelected(res.data || null);
      const href = publicTimelineHref(res.data || {});
      setInfo(
        href
          ? `Published: ${href.startsWith('http') ? href : `${window.location.origin}${href}`}`
          : 'Published.'
      );
      await loadList().catch(() => {});
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Publish failed');
    } finally {
      setPublishing(false);
    }
  };

  const onDelete = async () => {
    if (!selectedId || deleting) return;
    const ok = await confirm({
      title: 'Delete timeline',
      message: 'Delete this timeline? This cannot be undone.',
      confirmLabel: 'Delete',
      danger: true,
    });
    if (!ok) return;
    setDeleting(true);
    setError('');
    setInfo('');
    try {
      await tranApi.delete(tranEndpoints.timeline(selectedId));
      setInfo('Timeline deleted.');
      const list = await loadList();
      const ordered = [...list].sort((a, b) =>
        String(b.last_updated || '').localeCompare(String(a.last_updated || ''))
      );
      setSelectedId(ordered[0]?.id ?? null);
      if (!ordered[0]) {
        setSelected(null);
        setDraftMd('');
      }
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Delete failed');
    } finally {
      setDeleting(false);
    }
  };

  const onSaveMarkdown = async () => {
    if (!selectedId || savingMd) return;
    setSavingMd(true);
    setError('');
    setInfo('');
    try {
      const res = await tranApi.patch(tranEndpoints.timeline(selectedId), { markdown_content: draftMd });
      setSelected(res.data || null);
      setDraftMd(res.data?.markdown_content ?? draftMd);
      setInfo('Markdown saved.');
      await loadList().catch(() => {});
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Save failed');
    } finally {
      setSavingMd(false);
    }
  };

  const pubHref = publicTimelineHref(selected || {});

  return (
    <Box sx={{ width: '100%', flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        alignItems={{ xs: 'stretch', sm: 'center' }}
        justifyContent="space-between"
        spacing={1}
      >
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            {title}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ display: { xs: 'none', sm: 'block' } }}>
            Turn a file, URL, or paste into a publishable timeline (markdown + HTML).
          </Typography>
        </Box>
        <Stack direction="row" spacing={1} sx={{ flexShrink: 0 }}>
          <Button startIcon={<RefreshIcon />} onClick={() => loadList().catch(() => {})} disabled={loading}>
            Refresh
          </Button>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => {
              resetCreateForm();
              setCreateOpen(true);
            }}
          >
            New
          </Button>
        </Stack>
      </Stack>

      {error ? (
        <Alert severity="error" onClose={() => setError('')}>
          {error}
        </Alert>
      ) : null}
      {info ? (
        <Alert severity="success" onClose={() => setInfo('')}>
          {info}
        </Alert>
      ) : null}

      <Box
        sx={{
          flex: 1,
          minHeight: 0,
          display: 'flex',
          flexDirection: { xs: 'column', md: 'row' },
          gap: 1.5,
        }}
      >
        <Box
          sx={{
            width: { xs: '100%', md: 300 },
            maxHeight: { xs: selectedId ? 160 : '40%', md: 'none' },
            flexShrink: 0,
            minHeight: 0,
          }}
        >
          <BentoMasterRail
            items={sorted.map((n) => ({
              id: n.id,
              primary: n.title || `Timeline #${n.id}`,
              secondary: `${formatWhen(n.last_updated)}${n.published_path ? ' · published' : ''}`,
            }))}
            selectedId={selectedId}
            onSelect={setSelectedId}
            loading={loading}
            empty={
              <Typography variant="body2" color="text.secondary" sx={{ p: 1 }}>
                No timelines yet. Create one from a document, URL, or paste. Prior Stories are not imported into
                Timelines.
              </Typography>
            }
          />
        </Box>

        <Box
          sx={{
            flex: 1,
            minWidth: 0,
            minHeight: 0,
            border: 1,
            borderColor: 'divider',
            borderRadius: 1,
            display: 'flex',
            flexDirection: 'column',
            bgcolor: 'background.paper',
            overflow: 'hidden',
          }}
        >
          {!selectedId ? (
            <Box sx={{ p: 3 }}>
              <Typography color="text.secondary">Select a timeline or create a new one.</Typography>
            </Box>
          ) : detailLoading ? (
            <Box sx={{ p: 3, display: 'flex', justifyContent: 'center' }}>
              <CircularProgress size={32} />
            </Box>
          ) : !selected ? (
            <Box sx={{ p: 3 }}>
              <Typography color="text.secondary">Timeline not found.</Typography>
            </Box>
          ) : (
            <>
              <Stack
                direction="row"
                alignItems="flex-start"
                justifyContent="space-between"
                spacing={1}
                sx={{ p: 1.5, borderBottom: 1, borderColor: 'divider' }}
              >
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 700 }} noWrap>
                    {selected.title || `Timeline #${selected.id}`}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                    Sources: {selected.source_summary || '—'} · {formatWhen(selected.last_updated)}
                  </Typography>
                </Box>
                <Stack direction="row" spacing={0.5} sx={{ flexShrink: 0 }}>
                  {pubHref ? (
                    <Tooltip title="Open published page">
                      <IconButton
                        size="small"
                        component="a"
                        href={pubHref.startsWith('http') ? pubHref : pubHref}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <OpenInNewIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  ) : null}
                  <Tooltip title="Save markdown">
                    <span>
                      <IconButton
                        size="small"
                        aria-label="Save markdown"
                        onClick={onSaveMarkdown}
                        disabled={savingMd || draftMd === (selected.markdown_content || '')}
                      >
                        {savingMd ? <CircularProgress size={18} /> : <SaveOutlinedIcon fontSize="small" />}
                      </IconButton>
                    </span>
                  </Tooltip>
                  <Tooltip title="Publish">
                    <span>
                      <IconButton size="small" onClick={onPublish} disabled={publishing}>
                        {publishing ? <CircularProgress size={18} /> : <PublishOutlinedIcon fontSize="small" />}
                      </IconButton>
                    </span>
                  </Tooltip>
                  <Tooltip title="Delete">
                    <span>
                      <IconButton size="small" color="error" onClick={onDelete} disabled={deleting}>
                        <DeleteOutlineIcon fontSize="small" />
                      </IconButton>
                    </span>
                  </Tooltip>
                </Stack>
              </Stack>

              <Tabs
                value={previewTab}
                onChange={(_, v) => setPreviewTab(v)}
                sx={{ borderBottom: 1, borderColor: 'divider', minHeight: 40 }}
              >
                <Tab label="Markdown" sx={{ minHeight: 40 }} />
                <Tab label="HTML" sx={{ minHeight: 40 }} />
              </Tabs>

              <Box sx={{ flex: 1, minHeight: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column', p: previewTab === 0 ? 1.5 : 0 }}>
                {previewTab === 0 ? (
                  <MarkdownEditor value={draftMd} onChange={setDraftMd} minRows={14} hint={false} />
                ) : (
                  <Box sx={{ flex: 1, minHeight: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                    <Stack direction="row" spacing={1} sx={{ p: 1, flexShrink: 0, bgcolor: '#0b1220' }}>
                      <Button size="small" variant="outlined" onClick={() => setWorkspaceOpen(true)}>
                        Open workspace
                      </Button>
                    </Stack>
                    <Box sx={{ flex: 1, minHeight: 0, overflow: 'hidden', bgcolor: '#0b1220' }}>
                      <AnnotatedHtmlFrame
                        title="Timeline HTML preview"
                        html={selected.html_content || '<p>No HTML</p>'}
                        surface="timeline"
                        recordId={selected.id}
                      />
                    </Box>
                  </Box>
                )}
              </Box>
            </>
          )}
        </Box>
      </Box>

      <Dialog open={createOpen} onClose={() => !creating && setCreateOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>New timeline</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 0.5 }}>
            <Typography variant="body2" color="text.secondary">
              Provide at least one source. AI will turn it into a chronological timeline.
            </Typography>
            {formWarning ? <Alert severity="warning">{formWarning}</Alert> : null}
            <TextField
              label="Title (optional)"
              value={createTitle}
              onChange={(e) => setCreateTitle(e.target.value)}
              fullWidth
              size="small"
              disabled={creating}
            />
            <Button variant="outlined" component="label" disabled={creating}>
              {file ? `File: ${file.name}` : 'Upload .txt / .pdf / .md (max 5 MB)'}
              <input
                hidden
                type="file"
                accept=".txt,.pdf,.md,.markdown,text/plain,application/pdf,text/markdown"
                onChange={(e) => {
                  const f = e.target.files?.[0] || null;
                  setFile(f);
                  setFormWarning('');
                }}
              />
            </Button>
            <TextField
              label="URL (optional)"
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                setFormWarning('');
              }}
              fullWidth
              size="small"
              placeholder="https://…"
              disabled={creating}
            />
            <TextField
              label="Description"
              value={createDescription}
              onChange={(e) => setCreateDescription(e.target.value)}
              fullWidth
              size="small"
              disabled={creating}
            />
            {createEvents.map((event, index) => (
              <Stack key={index} direction={{ xs: 'column', sm: 'row' }} spacing={1}>
                <TextField
                  label={`Time ${index + 1}`}
                  value={event.time}
                  onChange={(e) => setCreateEvents((prev) => prev.map((row, i) => (i === index ? { ...row, time: e.target.value } : row)))}
                  size="small"
                  disabled={creating}
                />
                <TextField
                  label="Detail"
                  value={event.detail}
                  onChange={(e) => setCreateEvents((prev) => prev.map((row, i) => (i === index ? { ...row, detail: e.target.value } : row)))}
                  size="small"
                  fullWidth
                  disabled={creating}
                />
              </Stack>
            ))}
            <Button
              size="small"
              onClick={() => setCreateEvents((prev) => [...prev, { time: '', detail: '' }])}
              disabled={creating}
            >
              Add event
            </Button>
            <TextField
              label="Paste content (optional)"
              value={paste}
              onChange={(e) => {
                const next = e.target.value;
                setPaste(next);
                const parsed = parseTimelinePaste(next);
                if (parsed) {
                  setCreateTitle(parsed.title);
                  setCreateDescription(parsed.description);
                  setCreateEvents(parsed.events);
                }
                setFormWarning('');
              }}
              fullWidth
              multiline
              minRows={5}
              disabled={creating}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateOpen(false)} disabled={creating}>
            Cancel
          </Button>
          <Button onClick={onSaveEvents} disabled={creating}>
            Save events
          </Button>
          <Button variant="contained" onClick={onCreate} disabled={creating}>
            {creating ? <CircularProgress size={20} /> : 'Generate'}
          </Button>
        </DialogActions>
      </Dialog>
      {selected ? (
        <HtmlStickyWorkspace
          open={workspaceOpen}
          onClose={() => setWorkspaceOpen(false)}
          title={selected.title || 'Timeline'}
          html={selected.html_content || '<p>No HTML</p>'}
          surface="timeline"
          recordId={selected.id}
        />
      ) : null}
    </Box>
  );
}
