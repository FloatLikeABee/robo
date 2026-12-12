import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import axios from 'axios';
import ChatMarkdown from './ChatMarkdown';
import HybridContextDrawer from './HybridContextDrawer';
import ChatNotesTodosDrawer from './components/chat/ChatNotesTodosDrawer';
import AiToolsWorkspaceDrawer from './components/chat/AiToolsWorkspaceDrawer';
import AgentNotesModal from './components/chat/AgentNotesModal';
import ChatProviderSettings from './components/chat/ChatProviderSettings';
import AppearanceDialog from './components/chat/AppearanceDialog';
import SkillsModal from './components/SkillsModal';
import { tranApi } from './api/tranClient';
import { applyTheme, resolveChatTheme } from './lib/chatTheme';
import { getTheme } from './lib/themes/registry';
import { assistantHasBody } from './lib/assistantHasBody';
import { sessionColorsFor } from './lib/sessionSwatch';
import { postChatStream } from './lib/chatStreamClient';
import {
  cancelHeld,
  draftReady,
  dropEmptyAssistant,
  holdDraft,
  isRequestCancelled,
  joinInterrupt,
} from './lib/chatWait';
import { runAiProgress } from './lib/aiProgress';
import ActivityOrb from './components/chat/ActivityOrb';
import { contextFingerprint, inferSubAgents } from './lib/agentContext';
import AgentWorkspace, {
  readLastSessionId,
  readWorkspaceTab,
  resolveRestoredSessionId,
  writeLastSessionId,
} from './components/chat/AgentWorkspace';
import AssistantReply from './components/chat/AssistantReply';
import {
  APPLIED_ASSISTANT_MSG,
  isAllowedBkOrigin,
  isUnknownAiToolsAssistantError,
  dorphAgentId,
  normalizeAssistant,
  parseAppliedAssistantMessage,
  postAppliedAssistantChannel,
  postStateToIframe,
  readStoredAppliedAssistant,
  subscribeAppliedAssistantChannel,
  writeStoredAppliedAssistant,
} from './lib/appliedAssistantChannel';
import { clearDorphSession } from './auth/dorphSession';
import DorphNotesModal from './components/chat/DorphNotesModal';
import PewdysseusModal from './components/chat/PewdysseusModal';
import NotableModal from './components/chat/NotableModal';
import { HEADER_APP_ICONS } from './lib/headerAppLinks';
import { onSheetKeyDown } from './lib/phoneSheet';
import { bindKeyboardInset } from './lib/keyboardInset';
import HeaderMoreMenu from './components/chat/HeaderMoreMenu';
import { getLocale } from './lib/locale';
import { useT } from './lib/localeReact';
import { useConfirm } from './components/ConfirmDialog';
import { EnlargeImg, VisualLightboxProvider } from './lib/visualLightbox';
import './App.css';
const PROMPT_HISTORY_KEY = 'skool-ai-chat-prompt-history';
const MAX_PROMPTS = 10;
function loadPromptHistory() {
  try {
    const raw = localStorage.getItem(PROMPT_HISTORY_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr.filter((x) => typeof x === 'string').slice(0, MAX_PROMPTS) : [];
  } catch {
    return [];
  }
}

function savePromptHistory(arr) {
  try {
    localStorage.setItem(PROMPT_HISTORY_KEY, JSON.stringify(arr.slice(0, MAX_PROMPTS)));
  } catch {}
}

function isHybridConversationUserMessage(content) {
  return typeof content === 'string' && content.startsWith('# HybridContext (in this conversation)');
}

function formatResponseTime(ms) {
  if (ms == null) return '';
  if (ms < 1000) return `${ms} ms`;
  return `${(ms / 1000).toFixed(ms < 10000 ? 1 : 0)} s`;
}

function pickRestoredSession(list, lastId) {
  const sessionIds = (Array.isArray(list) ? list : []).map((s) => s.id).filter(Boolean);
  return resolveRestoredSessionId({ lastId, sessionIds });
}

/**
 * Skool AI chat — full page or embedded (e.g. admin drawer).
 * @param {{ variant?: 'page' | 'embedded', enableFileUpload?: boolean, singleSession?: boolean }} props
 * When singleSession is true, only the `default` session is used and the session sidebar is hidden.
 */
export default function SkoolAiChat({ variant = 'page', enableFileUpload = true, singleSession = false }) {
  const { confirm } = useConfirm();
  const t = useT();
  const embedded = variant === 'embedded';
  const isAgentShell = !singleSession;
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingStatus, setLoadingStatus] = useState('');
  const [responseTimeMs, setResponseTimeMs] = useState(null);
  const [attachedFile, setAttachedFile] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [currentSessionId, setCurrentSessionId] = useState(
    () => (singleSession ? 'default' : readLastSessionId() || 'default')
  );
  const theme = resolveChatTheme(); // restored on boot; gallery calls applyTheme
  const [sidebarNavOpen, setSidebarNavOpen] = useState(false);
  const sessionsSheetRef = useRef(null);
  const sessionsCloseRef = useRef(null);
  const sessionsToggleRef = useRef(null);
  const [workspaceTab, setWorkspaceTab] = useState('knowledge');
  const [includeNotes, setIncludeNotes] = useState(true);
  const [includeKnowledge, setIncludeKnowledge] = useState(true);
  const [hybridDrawerOpen, setHybridDrawerOpen] = useState(false);
  const [hybridAttachment, setHybridAttachment] = useState({ attached: false, title: '', sources: [] });
  const [notesDrawerOpen, setNotesDrawerOpen] = useState(false);
  const [aiToolsOpen, setAiToolsOpen] = useState(false);
  const [dorphNotesOpen, setDorphNotesOpen] = useState(false);
  const [pewdysseusOpen, setPewdysseusOpen] = useState(false);
  const [notableOpen, setNotableOpen] = useState(false);
  const [skillsOpen, setSkillsOpen] = useState(false);
  const [providerSettingsOpen, setProviderSettingsOpen] = useState(false);
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const [agentNotesOpen, setAgentNotesOpen] = useState(() => searchParams.get('agent-notes') === '1');
  const agentNotesRestoreRef = useRef(null);
  const closeAgentNotes = useCallback(() => setAgentNotesOpen(false), []);
  const [skills, setSkills] = useState([]);
  const [skillsPickerOpen, setSkillsPickerOpen] = useState(false);
  const [assistantPickerOpen, setAssistantPickerOpen] = useState(false);
  const [ragPickerOpen, setRagPickerOpen] = useState(false);
  const [selectedSkillIds, setSelectedSkillIds] = useState([]);
  const [agents, setAgents] = useState([]);
  const [ragCollections, setRagCollections] = useState([]);
  const [selectedRAG, setSelectedRAG] = useState([]);
  const [appliedAssistant, setAppliedAssistant] = useState(readStoredAppliedAssistant);
  const sessionId = singleSession ? 'default' : currentSessionId || 'default';
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const fileInputRef = useRef(null);
  const skillsPickerRef = useRef(null);
  const assistantPickerRef = useRef(null);
  const ragPickerRef = useRef(null);
  const aiToolsFrameRef = useRef(null);
  const appliedAssistantRef = useRef(appliedAssistant);
  const promptHistoryRef = useRef(loadPromptHistory());
  const historyNavIndexRef = useRef(-1);
  const draftBeforeNavRef = useRef('');
  const wasLoadingRef = useRef(false);
  const abortControllerRef = useRef(null);
  const busyRef = useRef(false);
  const flightRef = useRef(0);
  const heldRef = useRef(null);
  const pendingSendRef = useRef(null);
  const finishKindRef = useRef('natural');
  const inflightPromptRef = useRef('');
  const [held, setHeld] = useState(null);
  const lastContextFpRef = useRef('');
  const didRestoreSessionRef = useRef(!isAgentShell);

  useEffect(() => bindKeyboardInset(), []);

  useEffect(() => {
    if (searchParams.get('agent-notes') !== '1') return;
    setAgentNotesOpen(true);
    const next = new URLSearchParams(searchParams);
    next.delete('agent-notes');
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await tranApi.get('/api/skills');
        const list = Array.isArray(res.data?.skills)
          ? res.data.skills
          : Array.isArray(res.data)
          ? res.data
          : [];
        if (!cancelled) setSkills(list);
      } catch {
        if (!cancelled) setSkills([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const loadAgents = useCallback(async () => {
    try {
      const res = await tranApi.get('/api/ai-agents', { headers: { 'Cache-Control': 'no-cache' } });
      const list = Array.isArray(res.data?.agents) ? res.data.agents : [];
      setAgents(list.filter((agent) => agent && (agent.id || agent.name)));
    } catch {
      setAgents([]);
    }
  }, []);

  const loadRAG = useCallback(async () => {
    try {
      const res = await tranApi.get('/api/rag-collections', { headers: { 'Cache-Control': 'no-cache' } });
      const raw = res.data?.collections ?? res.data;
      const list = Array.isArray(raw)
        ? raw.map((item) => (typeof item === 'string' ? item : item?.name)).filter(Boolean)
        : [];
      setRagCollections(list);
    } catch {
      setRagCollections([]);
    }
  }, []);

  useEffect(() => {
    loadAgents();
    loadRAG();
  }, [loadAgents, loadRAG]);

  useEffect(() => {
    if (!skillsPickerOpen && !assistantPickerOpen && !ragPickerOpen) return undefined;
    const onDocMouseDown = (e) => {
      if (skillsPickerRef.current && !skillsPickerRef.current.contains(e.target)) setSkillsPickerOpen(false);
      if (assistantPickerRef.current && !assistantPickerRef.current.contains(e.target)) setAssistantPickerOpen(false);
      if (ragPickerRef.current && !ragPickerRef.current.contains(e.target)) setRagPickerOpen(false);
    };
    document.addEventListener('mousedown', onDocMouseDown);
    return () => document.removeEventListener('mousedown', onDocMouseDown);
  }, [skillsPickerOpen, assistantPickerOpen, ragPickerOpen]);

  useEffect(() => {
    appliedAssistantRef.current = appliedAssistant;
  }, [appliedAssistant]);

  const publishAppliedState = useCallback((assistant) => {
    const next = normalizeAssistant(assistant);
    postAppliedAssistantChannel({ type: APPLIED_ASSISTANT_MSG.STATE, assistant: next });
    postStateToIframe(aiToolsFrameRef.current, next);
  }, []);

  const applyAssistant = useCallback(
    (assistant) => {
      const next = normalizeAssistant(assistant);
      if (!next) return;
      setAppliedAssistant(next);
      writeStoredAppliedAssistant(next);
      appliedAssistantRef.current = next;
      publishAppliedState(next);
    },
    [publishAppliedState]
  );

  const dismissAssistant = useCallback(() => {
    setAppliedAssistant(null);
    writeStoredAppliedAssistant(null);
    appliedAssistantRef.current = null;
    publishAppliedState(null);
  }, [publishAppliedState]);

  useEffect(() => {
    const onWindow = (event) => {
      if (!isAllowedBkOrigin(event.origin)) return;
      const parsed = parseAppliedAssistantMessage(event.data);
      if (!parsed) return;
      if (parsed.type === APPLIED_ASSISTANT_MSG.APPLY) {
        applyAssistant(parsed.assistant);
      } else if (parsed.type === APPLIED_ASSISTANT_MSG.DISMISS) {
        dismissAssistant();
      } else if (parsed.type === APPLIED_ASSISTANT_MSG.REQUEST) {
        const current = appliedAssistantRef.current;
        try {
          event.source?.postMessage(
            { type: APPLIED_ASSISTANT_MSG.STATE, assistant: current },
            event.origin
          );
        } catch {
          /* iframe gone */
        }
        postAppliedAssistantChannel({ type: APPLIED_ASSISTANT_MSG.STATE, assistant: current });
      }
    };
    window.addEventListener('message', onWindow);
    const unsub = subscribeAppliedAssistantChannel((data) => {
      const parsed = parseAppliedAssistantMessage(data);
      if (!parsed) return;
      if (parsed.type === APPLIED_ASSISTANT_MSG.APPLY) applyAssistant(parsed.assistant);
      else if (parsed.type === APPLIED_ASSISTANT_MSG.DISMISS) dismissAssistant();
      else if (parsed.type === APPLIED_ASSISTANT_MSG.REQUEST) {
        publishAppliedState(appliedAssistantRef.current);
      }
    });
    return () => {
      window.removeEventListener('message', onWindow);
      unsub();
    };
  }, [applyAssistant, dismissAssistant, publishAppliedState]);

  const toggleSkill = useCallback((id) => {
    setSelectedSkillIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }, []);

  const storedToMessage = (m) => {
    const type = m.role === 'user' ? 'user' : m.role === 'error' ? 'error' : 'assistant';
    const base = { type, content: m.content || '' };
    if (type === 'assistant') {
      if (m.sql) base.sql = m.sql;
      if (m.confirmation_card) base.confirmationCard = m.confirmation_card;
      if (m.proposed_form) base.proposedForm = m.proposed_form;
      if (m.research_content) base.researchContent = m.research_content;
      if (Array.isArray(m.images) && m.images.length) base.images = m.images;
    }
    return base;
  };


  const loadSessions = useCallback(async () => {
    try {
      const res = await tranApi.get('/api/chat/sessions');
      const list = Array.isArray(res.data) ? res.data : [];
      setSessions(list);
      if (isAgentShell && !didRestoreSessionRef.current) {
        didRestoreSessionRef.current = true;
        const next = pickRestoredSession(list, readLastSessionId());
        setCurrentSessionId((prev) => (prev === next ? prev : next));
        writeLastSessionId(next);
      }
      return list;
    } catch (e) {
      console.error('Load sessions error:', e);
      setSessions([]);
      return [];
    }
  }, [isAgentShell]);

  const loadSessionMessages = async (sessionId) => {
    try {
      const res = await tranApi.get(`/api/chat/sessions/${sessionId}`);
      const raw = res.data?.messages;
      const list = Array.isArray(raw) ? raw : [];
      setMessages(list.map(storedToMessage));
    } catch (e) {
      console.error('Load session messages error:', e);
      setMessages([]);
    }
  };

  const loadHybridAttachment = useCallback(async () => {
    try {
      const { data } = await tranApi.get('/api/chat/hybrid-context', { params: { session_id: sessionId } });
      setHybridAttachment({
        attached: !!data.attached,
        title: typeof data.attachment_title === 'string' ? data.attachment_title : '',
        sources: Array.isArray(data.sources) ? data.sources : [],
      });
    } catch {
      setHybridAttachment({ attached: false, title: '', sources: [] });
    }
  }, [sessionId]);

  const bringHybridToConversation = useCallback(async () => {
    const { data } = await tranApi.post('/api/chat/hybrid-context/bring-to-conversation', {
      session_id: sessionId,
    });
    setHybridAttachment({
      attached: !!data.attached,
      title: typeof data.attachment_title === 'string' ? data.attachment_title : '',
      sources: Array.isArray(data.sources) ? data.sources : [],
    });
    requestAnimationFrame(() => inputRef.current?.focus());
  }, [sessionId]);

  const detachHybridFromConversation = useCallback(async () => {
    try {
      await tranApi.post('/api/chat/hybrid-context/detach', { session_id: sessionId });
    } catch (e) {
      console.warn('HybridContext detach', e);
    }
    setHybridAttachment((prev) => ({ ...prev, attached: false }));
  }, [sessionId]);

  useEffect(() => {
    if (!singleSession) loadSessions();
  }, [singleSession, loadSessions]);

  const headerAppLinks = useMemo(
    () => [
      {
        id: 'dorphdata',
        label: t('dorphNotes'),
        color: 'var(--chat-accent)',
        icon: HEADER_APP_ICONS.dorphdata,
        hasPopup: 'dialog',
        expanded: dorphNotesOpen,
        onClick: () => setDorphNotesOpen(true),
      },
    ],
    [dorphNotesOpen, t]
  );

  useEffect(() => {
    if (!sessionId) return;
    loadSessionMessages(sessionId);
    loadHybridAttachment();
    const savedTab = readWorkspaceTab(sessionId);
    if (savedTab) setWorkspaceTab(savedTab);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load on session id change only
  }, [sessionId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (wasLoadingRef.current && !loading) {
      requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
    }
    wasLoadingRef.current = loading;
  }, [loading]);

  const sendMessage = async (messageText, file = null, options = {}) => {
    const trimmed = (messageText || '').trim();
    const effectiveFile = enableFileUpload ? file : null;
    const analyzeFile = options?.analyzeFile === true;
    if (!trimmed && !effectiveFile) return;
    if (busyRef.current && !options?.force) return;

    const flight = ++flightRef.current;
    busyRef.current = true;
    finishKindRef.current = 'natural';
    abortControllerRef.current?.abort();
    abortControllerRef.current = new AbortController();
    const signal = abortControllerRef.current.signal;

    const userMessage = trimmed || (effectiveFile ? `Uploaded ${effectiveFile.name}` : '');
    inflightPromptRef.current = effectiveFile
      ? `📎 ${effectiveFile.name}${trimmed ? ': ' + trimmed : ''}`
      : userMessage;
    setInput('');
    setAttachedFile(null);
    setMessages((prev) => [
      ...prev,
      {
        type: 'user',
        content: effectiveFile ? `📎 ${effectiveFile.name}${trimmed ? ': ' + trimmed : ''}` : userMessage,
      },
    ]);
    setLoading(true);
    setResponseTimeMs(null);
    setLoadingStatus('Reading your question…');
    const startedAt = performance.now();

    const fp = contextFingerprint({
      includeNotes: isAgentShell && includeNotes,
      includeKnowledge: isAgentShell && includeKnowledge,
    });
    if (isAgentShell) lastContextFpRef.current = fp;
    const subAgents = isAgentShell
      ? inferSubAgents(trimmed || userMessage, {
          hasNotes: includeNotes,
          hasKnowledge: includeKnowledge,
        })
      : [];
    const agentFields = isAgentShell
      ? {
          include_files: false,
          include_notes: includeNotes,
          include_knowledge: includeKnowledge,
          context_cache_key: fp,
          pinned_files: [],
        }
      : {};

    const liveStatus = { current: false };
    const stopProgress = runAiProgress(
      {
        userText: trimmed || userMessage,
        hasFile: Boolean(effectiveFile),
        analyzeFile,
        hasHybridContext: hybridAttachment.attached && (!isAgentShell || includeKnowledge),
        subAgents,
      },
      (line) => {
        if (!liveStatus.current) setLoadingStatus(line);
      },
      signal,
    );

    try {
      let response;
      let streamedAssistant = false;
      const skillIds = selectedSkillIds.slice();
      const agentId = dorphAgentId(appliedAssistantRef.current);
      if (effectiveFile) {
        const formData = new FormData();
        formData.append('message', trimmed);
        formData.append('file', effectiveFile);
        formData.append('session_id', sessionId);
        if (analyzeFile) {
          formData.append('action', 'analyze_report');
        }
        if (agentId) formData.append('agent_id', agentId);
        skillIds.forEach((id) => formData.append('skill_ids', id));
        selectedRAG.forEach((name) => formData.append('rag_collections', name));
        formData.append('locale', getLocale());
        if (isAgentShell) {
          formData.append('include_files', agentFields.include_files ? 'true' : 'false');
          formData.append('include_notes', agentFields.include_notes ? 'true' : 'false');
          formData.append('include_knowledge', agentFields.include_knowledge ? 'true' : 'false');
          formData.append('context_cache_key', agentFields.context_cache_key || '');
          formData.append('pinned_files', JSON.stringify(agentFields.pinned_files || []));
        }
        response = await tranApi.post('/api/chat', formData, {
          signal,
        });
      } else {
        const payload = {
          message: userMessage,
          session_id: sessionId,
          ...(agentId ? { agent_id: agentId } : {}),
          ...(skillIds.length > 0 ? { skill_ids: skillIds } : {}),
          ...(selectedRAG.length > 0 ? { rag_collections: selectedRAG } : {}),
          locale: getLocale(),
          ...agentFields,
        };

        const streamIdxRef = { current: -1 };
        setMessages((prev) => {
          streamIdxRef.current = prev.length;
          return [...prev, { type: 'assistant', content: '', reasoning: '' }];
        });
        streamedAssistant = true;

        const patchStreamMsg = (update) => {
          setMessages((prev) => {
            const idx = streamIdxRef.current;
            if (idx < 0 || idx >= prev.length) {
              return prev;
            }
            const next = prev.slice();
            next[idx] = update(next[idx]);
            return next;
          });
        };

        const data = await postChatStream(payload, {
          signal,
          onStatus: (line) => {
            if (!line) return;
            liveStatus.current = true;
            stopProgress();
            setLoadingStatus(line);
          },
          onReasoning: (delta) => {
            patchStreamMsg((m) => ({ ...m, reasoning: (m.reasoning || '') + delta }));
          },
          onContent: (delta) => {
            patchStreamMsg((m) => ({ ...m, content: (m.content || '') + delta }));
          },
        });

        patchStreamMsg((m) => ({
          ...m,
          content: data.response || m.content || '',
          reasoning: data.reasoning || m.reasoning || '',
          sql: data.sql,
          confirmationCard: data.confirmation_card || null,
          proposedForm: data.proposed_form || null,
          researchContent: data.research_content || null,
          images: Array.isArray(data.images) ? data.images : null,
        }));

        response = { data };
      }

      setResponseTimeMs(Math.round(performance.now() - startedAt));
      if (!streamedAssistant) {
        const aiResponse = response.data.response;
        const sql = response.data.sql;
        const confirmationCard = response.data.confirmation_card || null;
        const proposedForm = response.data.proposed_form || null;
        const researchContent = response.data.research_content || null;
        const images = Array.isArray(response.data.images) ? response.data.images : null;

        setMessages((prev) => [
          ...prev,
          {
            type: 'assistant',
            content: aiResponse,
            sql,
            confirmationCard,
            proposedForm,
            researchContent,
            images,
          },
        ]);
      }
      if (!singleSession) loadSessions();
      historyNavIndexRef.current = -1;
      if (trimmed) {
        const h = [...promptHistoryRef.current];
        if (h[0] !== trimmed) {
          h.unshift(trimmed);
          promptHistoryRef.current = h.slice(0, MAX_PROMPTS);
          savePromptHistory(promptHistoryRef.current);
        }
      }
    } catch (error) {
      if (isRequestCancelled(error, finishKindRef.current) || axios.isCancel?.(error)) {
        setMessages((prev) => dropEmptyAssistant(prev));
        return;
      }
      console.error('Error:', error);
      const timedOut = error.code === 'ECONNABORTED';
      const errText =
        (timedOut && 'Request timed out. Try again or use a shorter message.') ||
        error.response?.data?.error ||
        'Failed to get response. Please try again.';
      if (isUnknownAiToolsAssistantError(errText)) {
        dismissAssistant();
      }
      setResponseTimeMs(Math.round(performance.now() - startedAt));
      setMessages((prev) => [
        ...prev,
        {
          type: 'error',
          content: errText,
        },
      ]);
    } finally {
      stopProgress();
      if (flightRef.current !== flight) return;
      setLoadingStatus('');
      const pending = pendingSendRef.current;
      pendingSendRef.current = null;
      const kind = finishKindRef.current;
      const queued = heldRef.current;
      busyRef.current = false;
      setLoading(false);
      if (pending) {
        await sendMessage(pending.text, pending.file, { force: true });
        return;
      }
      if (kind === 'natural' && queued) {
        heldRef.current = null;
        setHeld(null);
        await sendMessage(queued.text, queued.file, { force: true });
      }
    }
  };

  const handleInputKeyDown = (e) => {
    if (e.key === 'Escape' && (loading || busyRef.current)) {
      e.preventDefault();
      e.stopPropagation();
      handleCancelRequest();
      return;
    }
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      e.currentTarget.form?.requestSubmit();
      return;
    }
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    const h = promptHistoryRef.current;
    if (h.length === 0) return;
    e.preventDefault();
    if (e.key === 'ArrowUp') {
      if (historyNavIndexRef.current === -1) {
        draftBeforeNavRef.current = input;
        historyNavIndexRef.current = 0;
        setInput(h[0]);
      } else {
        historyNavIndexRef.current = Math.min(historyNavIndexRef.current + 1, h.length - 1);
        setInput(h[historyNavIndexRef.current]);
      }
    } else {
      if (historyNavIndexRef.current === -1) return;
      if (historyNavIndexRef.current === 0) {
        historyNavIndexRef.current = -1;
        setInput(draftBeforeNavRef.current);
      } else {
        historyNavIndexRef.current -= 1;
        setInput(h[historyNavIndexRef.current]);
      }
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (loading) return;
    if (enableFileUpload && attachedFile && !input.trim()) {
      await sendMessage('', attachedFile);
      return;
    }
    if (!input.trim() && !(enableFileUpload && attachedFile)) return;
    await sendMessage(input, enableFileUpload ? attachedFile || null : null);
  };

  const handleAnalyzeAttachment = async () => {
    if (!enableFileUpload || !attachedFile || loading) return;
    await sendMessage(
      'Generate a markdown analysis report for this file.',
      attachedFile,
      { analyzeFile: true }
    );
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
  };

  const handleNewChat = async () => {
    try {
      const res = await tranApi.post('/api/chat/sessions', { title: 'New chat' });
      const id = res.data?.id;
      if (id) {
        if (isAgentShell) writeLastSessionId(id);
        setCurrentSessionId(id);
        setMessages([]);
        loadSessions();
      }
    } catch (e) {
      console.error('Create session error:', e);
    }
  };

  const handleSelectSession = (selectedId) => {
    if (selectedId === currentSessionId) return;
    if (isAgentShell) writeLastSessionId(selectedId);
    setCurrentSessionId(selectedId);
  };

  const handleDeleteSession = async (idToRemove) => {
    const ok = await confirm({
      title: 'Remove chat session',
      message: 'Remove this chat session?',
      confirmLabel: 'Remove',
      danger: true,
    });
    if (!ok) return;
    try {
      await tranApi.delete(`/api/chat/sessions/${idToRemove}`);
      const list = await loadSessions();
      if (idToRemove === currentSessionId) {
        const next = isAgentShell
          ? await pickRestoredSession(list, idToRemove)
          : 'default';
        if (isAgentShell) writeLastSessionId(next);
        setCurrentSessionId(next);
        setMessages([]);
        await loadSessionMessages(next);
      }
    } catch (e) {
      console.error('Delete session error:', e);
    }
  };

  const handleClearConversation = async () => {
    const ok = await confirm({
      title: 'Clear conversation',
      message: 'Clear all messages in this chat? This cannot be undone.',
      confirmLabel: 'Clear',
      danger: true,
    });
    if (!ok) return;
    try {
      await tranApi.post(`/api/chat/sessions/${sessionId}/clear`, {});
      setMessages([]);
    } catch (e) {
      console.error('Clear conversation error:', e);
    }
  };

  const handleCancelRequest = () => {
    if (!busyRef.current && !loading) return;
    finishKindRef.current = 'cancel';
    pendingSendRef.current = null;
    const restored = cancelHeld(heldRef.current, input, attachedFile);
    heldRef.current = null;
    setHeld(null);
    setInput(restored.text || '');
    if (enableFileUpload) setAttachedFile(restored.file);
    setMessages((prev) => dropEmptyAssistant(prev));
    flightRef.current += 1;
    busyRef.current = false;
    abortControllerRef.current?.abort();
    setLoading(false);
  };

  const handleQueue = () => {
    const next = holdDraft(input, attachedFile);
    if (!next) return;
    heldRef.current = next;
    setHeld(next);
    setInput('');
    setAttachedFile(null);
  };

  const handleInterrupt = () => {
    if (!draftReady(input, attachedFile)) return;
    const text = joinInterrupt(inflightPromptRef.current, input);
    const file = attachedFile;
    finishKindRef.current = 'interrupt';
    heldRef.current = null;
    setHeld(null);
    pendingSendRef.current = { text, file };
    setInput('');
    setAttachedFile(null);
    setMessages((prev) => dropEmptyAssistant(prev));
    abortControllerRef.current?.abort();
  };

  const handleSignOut = () => {
    clearDorphSession();
    window.location.assign('/login');
  };

  const closeSessions = useCallback(() => {
    setSidebarNavOpen(false);
    sessionsToggleRef.current?.focus();
  }, []);

  const toggleSessionsNav = () => {
    setSidebarNavOpen((v) => !v);
  };

  useEffect(() => {
    if (!sidebarNavOpen) return undefined;
    const phone = window.matchMedia('(max-width: 768px)');
    if (!phone.matches) {
      setSidebarNavOpen(false);
      return undefined;
    }
    sessionsCloseRef.current?.focus();
    const onKey = (event) => onSheetKeyDown(event, sessionsSheetRef.current, closeSessions);
    const onChange = () => {
      if (!phone.matches) setSidebarNavOpen(false);
    };
    document.addEventListener('keydown', onKey);
    phone.addEventListener('change', onChange);
    return () => {
      document.removeEventListener('keydown', onKey);
      phone.removeEventListener('change', onChange);
    };
  }, [sidebarNavOpen, closeSessions]);

  const sessionColorById = useMemo(() => {
    const list = sessions || [];
    const colors = sessionColorsFor(list.map((s) => s.id), getTheme(theme).tokens);
    const map = {};
    list.forEach((s, i) => {
      map[s.id] = colors[i];
    });
    return map;
  }, [sessions, theme]);

  const chatInner = (
    <div className={`app${embedded ? ' app--embedded' : ''}${singleSession ? ' app--single-session' : ''}${isAgentShell ? ' app--agent app--sessions-collapsed' : ''}${sidebarNavOpen ? ' app--sidebar-open' : ''}`}>
      {!singleSession && sidebarNavOpen && (
        <button
          type="button"
          className="chat-sidebar-backdrop"
          aria-label="Close sessions menu"
          onClick={() => setSidebarNavOpen(false)}
        />
      )}
      {!singleSession && (
        <aside
          ref={sessionsSheetRef}
          className={`chat-sidebar${sidebarNavOpen ? ' is-open' : ''}`}
          role={sidebarNavOpen ? 'dialog' : undefined}
          aria-modal={sidebarNavOpen ? 'true' : undefined}
          aria-label="Sessions"
        >
          <button
            type="button"
            className="sidebar-sheet-close"
            ref={sessionsCloseRef}
            aria-label="Close sessions menu"
            onClick={closeSessions}
          >
            <span aria-hidden="true">×</span>
          </button>
          <div className="sidebar-split-top">
            <button
              type="button"
              className="sidebar-new-chat"
              title={t('newChat')}
              aria-label={t('newChat')}
              onClick={() => {
                handleNewChat();
                setSidebarNavOpen(false);
              }}
            >
              +
            </button>
            <div className="sidebar-sessions">
              {(sessions || []).map((s) => {
                const title = s.title || 'Chat';
                return (
                <div key={s.id} className={`sidebar-session-row ${s.id === currentSessionId ? 'active' : ''}`}>
                  <button
                    type="button"
                    className="sidebar-session-main"
                    title={title}
                    aria-label={title}
                    aria-current={s.id === currentSessionId ? 'true' : undefined}
                    style={{ background: sessionColorById[s.id] }}
                    onClick={() => {
                      handleSelectSession(s.id);
                      setSidebarNavOpen(false);
                    }}
                  />
                  {s.id !== 'default' && (
                    <button
                      type="button"
                      className="sidebar-session-remove"
                      title="Remove session"
                      aria-label={`Remove ${title}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteSession(s.id);
                      }}
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="12"
                        height="12"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden
                      >
                        <path d="M3 6h18" />
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                        <line x1="10" y1="11" x2="10" y2="17" />
                        <line x1="14" y1="11" x2="14" y2="17" />
                      </svg>
                    </button>
                  )}
                </div>
                );
              })}
            </div>
          </div>
          <div className="sidebar-settings-cluster">
          <button
            type="button"
            className="sidebar-provider-settings"
            title="Appearance"
            aria-label="Appearance"
            onClick={() => setAppearanceOpen(true)}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
            </svg>
          </button>
          <button
            type="button"
            className="sidebar-provider-settings"
            title="AI settings"
            aria-label="AI settings"
            onClick={() => setProviderSettingsOpen(true)}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
            </svg>
          </button>
          </div>
        </aside>
      )}
      <div className="chat-container">
        <div className="chat-header">
          {!singleSession && (
            <button
              type="button"
              ref={sessionsToggleRef}
              className="chat-nav-toggle"
              aria-label={sidebarNavOpen ? t('closeSessions') : t('openSessions')}
              aria-expanded={sidebarNavOpen}
              onClick={toggleSessionsNav}
            >
              <span aria-hidden>☰</span>
            </button>
          )}
          <div className="chat-header-title-stack">
            <h1 className="app-title">DORPH AI</h1>
            {embedded && singleSession ? (
              <div className="header-embedded-controls">
                <span className="header-embedded-brand">DORPH AI</span>
              </div>
            ) : null}
          </div>
          <div className="header-actions">
            <HeaderMoreMenu
              items={[
                {
                  id: 'agent-notes',
                  label: 'Agent notes',
                  color: 'var(--chat-accent)',
                  hasPopup: 'dialog',
                  expanded: agentNotesOpen,
                  onClick: () => {
                    const active = document.activeElement;
                    const more = active && typeof active.closest === 'function' ? active.closest('.header-more') : null;
                    agentNotesRestoreRef.current = more ? more.querySelector('.header-more-button') : active;
                    setAgentNotesOpen(true);
                  },
                },
                {
                  id: 'skills',
                  label: t('skills'),
                  color: 'var(--chat-accent)',
                  hasPopup: 'dialog',
                  expanded: skillsOpen,
                  onClick: () => setSkillsOpen(true),
                },
                {
                  id: 'bk',
                  label: t('assistants'),
                  color: '#059669',
                  icon: HEADER_APP_ICONS.bk,
                  hasPopup: 'dialog',
                  expanded: aiToolsOpen,
                  onClick: () => setAiToolsOpen(true),
                },
                {
                  id: 'pewdysseus',
                  label: t('pewdysseus'),
                  color: 'var(--chat-accent)',
                  hasPopup: 'dialog',
                  expanded: pewdysseusOpen,
                  onClick: () => setPewdysseusOpen(true),
                },
                {
                  id: 'notable',
                  label: t('notable'),
                  color: 'var(--chat-accent)',
                  hasPopup: 'dialog',
                  expanded: notableOpen,
                  onClick: () => setNotableOpen(true),
                },
                ...headerAppLinks,
              ]}
              onClear={handleClearConversation}
            />
            <button
              type="button"
              className="chat-icon-button header-action-clear"
              onClick={handleClearConversation}
              title={t('clearMessages')}
              aria-label={t('clearChat')}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
              >
                <path d="M3 6h18" />
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                <line x1="10" y1="11" x2="10" y2="17" />
                <line x1="14" y1="11" x2="14" y2="17" />
              </svg>
            </button>
            {!embedded ? (
              <button
                type="button"
                className="chat-icon-button"
                onClick={handleSignOut}
                title={t('signOut')}
                aria-label={t('signOut')}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden
                >
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
              </button>
            ) : null}
          </div>
        </div>

        <div className={isAgentShell ? 'agent-chat-column' : 'chat-main'}>
        <div className="messages-container">
          {messages.length === 0 && (
            <div className="welcome-message">
              <div className="dorphai-welcome-brand">
                <div className="dorphai-neon-mark" aria-hidden>
                  <svg viewBox="0 0 120 120" className="dorphai-neon-svg" role="img">
                    <defs>
                      <linearGradient id="dorphaiNeonGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="var(--chat-accent)" />
                        <stop offset="45%" stopColor="var(--chat-highlight)" />
                        <stop offset="100%" stopColor="var(--chat-success)" />
                      </linearGradient>
                    </defs>
                    <polygon
                      className="dorphai-neon-ring dorphai-neon-ring--outer"
                      points="60,8 104,34 104,86 60,112 16,86 16,34"
                      fill="none"
                      stroke="url(#dorphaiNeonGrad)"
                      strokeWidth="1.25"
                    />
                    <polygon
                      className="dorphai-neon-ring dorphai-neon-ring--inner"
                      points="60,22 92,42 92,78 60,98 28,78 28,42"
                      fill="none"
                      stroke="url(#dorphaiNeonGrad)"
                      strokeWidth="1.5"
                      opacity="0.85"
                    />
                    <path
                      className="dorphai-neon-core"
                      d="M38 82V38l22 26 22-26v44"
                      fill="none"
                      stroke="url(#dorphaiNeonGrad)"
                      strokeWidth="4.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <circle className="dorphai-neon-node" cx="60" cy="60" r="5" fill="#22d3ee" />
                  </svg>
                </div>
                <h2 className="dorphai-welcome-title">DORPHAI</h2>
              </div>
            </div>
          )}

          {messages.map((msg, idx) => (
            msg.type === 'assistant' && !assistantHasBody(msg) ? null : (
            <div key={idx} className={`message ${msg.type}`}>
              <div className="message-content">
                {msg.type === 'user' && (
                  <div
                    className={`message-bubble user-bubble${isHybridConversationUserMessage(msg.content) ? ' user-bubble--hybrid' : ''}`}
                  >
                    <ChatMarkdown text={msg.content} />
                  </div>
                )}
                {msg.type === 'assistant' && (
                  <AssistantReply text={msg.content} modal={<ChatMarkdown text={msg.content} />}>
                    {msg.reasoning ? (
                      <details className="chat-reasoning-block">
                        <summary>Thinking</summary>
                        <pre className="chat-reasoning-text">{msg.reasoning}</pre>
                      </details>
                    ) : null}
                    <ChatMarkdown text={msg.content} />
                    {Array.isArray(msg.images) && msg.images.length > 0 && (
                      <div className="chat-generated-images">
                        {msg.images.map((img, iidx) => {
                          const ctype = img.content_type || img.contentType || 'image/png';
                          const b64 = img.base64 || '';
                          if (!b64) return null;
                          return (
                            <EnlargeImg
                              key={iidx}
                              className="chat-generated-image"
                              src={`data:${ctype};base64,${b64}`}
                              alt={img.alt || 'Generated image'}
                            />
                          );
                        })}
                      </div>
                    )}
                    {msg.proposedForm && msg.proposedForm.form_template && (
                      <div className="proposed-form-card">
                        <h3 className="proposed-form-title">{msg.proposedForm.form_template.name}</h3>
                        {msg.proposedForm.form_template.description && (
                          <p className="proposed-form-desc">{msg.proposedForm.form_template.description}</p>
                        )}
                        <span
                          className={`proposed-form-badge badge-${msg.proposedForm.form_template.user_type || 'general'}`}
                        >
                          {msg.proposedForm.form_template.user_type || 'general'}
                        </span>
                        <div className="proposed-form-fields">
                          {(msg.proposedForm.form_template.fields || []).map((field, fidx) => (
                            <div key={fidx} className="proposed-form-row">
                              <span className="proposed-form-label">{field.label || field.name}</span>
                              <span className="proposed-form-type">
                                ({field.type}
                                {field.required ? ', required' : ''})
                              </span>
                            </div>
                          ))}
                        </div>
                        <div className="proposed-form-actions">
                          <button type="button" className="proposed-form-btn save-btn" onClick={() => sendMessage('yes')}>
                            Save sheet
                          </button>
                          <button
                            type="button"
                            className="proposed-form-btn edit-btn"
                            onClick={() => {
                              sendMessage("I'd like to change something");
                              setTimeout(() => inputRef.current?.focus(), 100);
                            }}
                          >
                            Edit
                          </button>
                        </div>
                      </div>
                    )}
                    {msg.researchContent && (
                      <div className="research-content-block">
                        <pre className="research-content-text">{msg.researchContent}</pre>
                      </div>
                    )}
                    {msg.confirmationCard && (
                      <div className="registration-confirmation-card">
                        <h3 className="confirmation-card-title">{msg.confirmationCard.form_name}</h3>
                        <span
                          className={`confirmation-card-badge badge-${msg.confirmationCard.user_type || 'student'}`}
                        >
                          {msg.confirmationCard.user_type || 'student'}
                        </span>
                        <div className="confirmation-card-fields">
                          {(() => {
                            const answers = msg.confirmationCard.answers || {};
                            const fields =
                              msg.confirmationCard.fields && msg.confirmationCard.fields.length > 0
                                ? msg.confirmationCard.fields
                                : Object.keys(answers).map((name) => ({ name, label: name }));
                            const normalizeKey = (k) => (k || '').toString().toLowerCase().replace(/\s+/g, '_').trim();
                            const getValue = (field) => {
                              const v = answers[field.name] ?? answers[field.label];
                              if (v !== undefined && v !== null && v !== '') return v;
                              const n = normalizeKey(field.name);
                              const labelNorm = normalizeKey(field.label);
                              for (const [key, val] of Object.entries(answers)) {
                                if (val === undefined || val === null || val === '') continue;
                                const keyNorm = normalizeKey(key);
                                if (keyNorm === n || keyNorm === labelNorm) return val;
                              }
                              return undefined;
                            };
                            const rows = fields
                              .map((field, fidx) => {
                                const value = getValue(field);
                                if (value === undefined || value === null || value === '') return null;
                                const label = field.label || field.name;
                                return (
                                  <div key={fidx} className="confirmation-card-row">
                                    <span className="confirmation-card-label">{label}:</span>
                                    <span className="confirmation-card-value">{String(value)}</span>
                                  </div>
                                );
                              })
                              .filter(Boolean);
                            if (rows.length > 0) return rows;
                            return Object.entries(answers)
                              .map(([key, val]) => {
                                if (val === undefined || val === null || val === '') return null;
                                if (typeof val === 'object') return null;
                                const label = typeof key === 'string' && key.length > 0 ? key.replace(/_/g, ' ') : key;
                                return (
                                  <div key={key} className="confirmation-card-row">
                                    <span className="confirmation-card-label">{label}:</span>
                                    <span className="confirmation-card-value">{String(val)}</span>
                                  </div>
                                );
                              })
                              .filter(Boolean);
                          })()}
                        </div>
                        <div className="confirmation-card-actions">
                          <button
                            type="button"
                            className="confirmation-card-btn confirm-btn"
                            onClick={() => sendMessage('confirm')}
                          >
                            Confirm & submit
                          </button>
                          <button
                            type="button"
                            className="confirmation-card-btn edit-btn"
                            onClick={() => {
                              sendMessage("I'd like to change something");
                              setTimeout(() => inputRef.current?.focus(), 100);
                            }}
                          >
                            Edit
                          </button>
                        </div>
                      </div>
                    )}
                    {msg.sql && (
                      <div className="sql-block">
                        <div className="sql-header">
                          <span>SQL Query</span>
                          <button className="copy-button" onClick={() => copyToClipboard(msg.sql)} type="button" title="Copy SQL">
                            📋 Copy
                          </button>
                        </div>
                        <pre>
                          <code>{msg.sql}</code>
                        </pre>
                      </div>
                    )}
                  </AssistantReply>
                )}
                {msg.type === 'error' && (
                  <div className="message-bubble error-bubble">
                    <span>⚠️ {msg.content}</span>
                    <button
                      type="button"
                      className="error-bubble-dismiss"
                      aria-label="Dismiss error"
                      onClick={() => setMessages((prev) => prev.filter((_, i) => i !== idx))}
                    >
                      ×
                    </button>
                  </div>
                )}
              </div>
            </div>
            )
          ))}

          {loading && !messages.some(assistantHasBody) && (
            <div className="message assistant">
              <div className="message-bubble assistant-bubble ai-progress-status">
                <ActivityOrb />
                {loadingStatus || 'Working…'}
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {!isAgentShell ? (
          <>
            <HybridContextDrawer
              open={hybridDrawerOpen}
              onClose={() => setHybridDrawerOpen(false)}
              sessionId={sessionId}
              onBringToConversation={bringHybridToConversation}
              onAttachmentChange={loadHybridAttachment}
            />
            <ChatNotesTodosDrawer open={notesDrawerOpen} onClose={() => setNotesDrawerOpen(false)} />
          </>
        ) : null}
        <AiToolsWorkspaceDrawer
          open={aiToolsOpen}
          onClose={() => setAiToolsOpen(false)}
          iframeRef={aiToolsFrameRef}
          onFrameReady={() => postStateToIframe(aiToolsFrameRef.current, appliedAssistantRef.current)}
        />
        <DorphNotesModal open={dorphNotesOpen} onClose={() => setDorphNotesOpen(false)} />
        <PewdysseusModal open={pewdysseusOpen} onClose={() => setPewdysseusOpen(false)} />
        <NotableModal open={notableOpen} onClose={() => setNotableOpen(false)} />
        <SkillsModal open={skillsOpen} onClose={() => setSkillsOpen(false)} />
        <AppearanceDialog open={appearanceOpen} onClose={() => setAppearanceOpen(false)} />
        <ChatProviderSettings open={providerSettingsOpen} onClose={() => setProviderSettingsOpen(false)} />
        {agentNotesOpen ? (
          <AgentNotesModal
            onClose={closeAgentNotes}
            restoreFocusRef={agentNotesRestoreRef}
            fallbackFocusRef={inputRef}
          />
        ) : null}

        <div className="composer-dock">
        {enableFileUpload && attachedFile ? (
          <div className="attached-file-layer">
            <ul className="attached-file-list">
              <li className="attached-file-tag">
                <span className="attached-file-name" title={attachedFile.name}>📎 {attachedFile.name}</span>
                <button
                  type="button"
                  className="attached-file-remove"
                  onClick={handleAnalyzeAttachment}
                  disabled={loading}
                  aria-label={t('analyzeFile')}
                >
                  {t('analyze')}
                </button>
                <button type="button" className="attached-file-remove" onClick={() => setAttachedFile(null)} aria-label={t('removeFile')}>
                  ×
                </button>
              </li>
            </ul>
          </div>
        ) : null}
        <form className="input-container" onSubmit={handleSend} onClick={(e) => e.stopPropagation()}>
          {appliedAssistant ? (
            <div className="applied-assistant-chip" role="status" aria-label="Applied assistant">
              <span className="applied-assistant-chip-label">Assistant</span>
              <span className="applied-assistant-chip-name" title={appliedAssistant.name}>
                {appliedAssistant.name}
              </span>
              <button
                type="button"
                className="applied-assistant-chip-dismiss"
                onClick={dismissAssistant}
                aria-label={`Dismiss ${appliedAssistant.name}`}
              >
                Dismiss
              </button>
            </div>
          ) : null}
          {hybridAttachment.attached && hybridAttachment.title ? (
            <div className="hybrid-context-attach-bar" role="status" aria-label="Attached HybridContext reference">
              <span className="hybrid-context-attach-icon" aria-hidden>
                📎
              </span>
              <div className="hybrid-context-attach-copy">
                <span className="hybrid-context-attach-label">HybridContext reference</span>
                <span className="hybrid-context-attach-title" title={hybridAttachment.title}>
                  {hybridAttachment.title}
                </span>
              </div>
              <button
                type="button"
                className="hybrid-context-attach-remove"
                onClick={detachHybridFromConversation}
                aria-label="Remove HybridContext reference from chat"
              >
                Remove
              </button>
            </div>
          ) : null}
          <div className="chat-input-gradient-frame">
            <div className="input-wrapper chat-input-inner">
            <div className={`composer-tools${isAgentShell ? ' composer-tools--six' : ''}`}>
            {isAgentShell ? (
              <>
                <button
                  type="button"
                  className={`chat-icon-button chat-icon-button--attach${includeNotes ? ' chat-icon-button--active' : ''}`}
                  onClick={() => {
                    setIncludeNotes((v) => !v);
                    lastContextFpRef.current = '';
                  }}
                  title={t('notes')}
                  aria-label={t('notes')}
                  aria-pressed={includeNotes}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
                    <path d="M14 3v5h5" />
                    <path d="M8 13h8" />
                    <path d="M8 17h5" />
                  </svg>
                </button>
                <button
                  type="button"
                  className={`chat-icon-button chat-icon-button--attach${includeKnowledge ? ' chat-icon-button--active' : ''}`}
                  onClick={() => {
                    setIncludeKnowledge((v) => !v);
                    lastContextFpRef.current = '';
                  }}
                  title={t('knowledge')}
                  aria-label={t('knowledge')}
                  aria-pressed={includeKnowledge}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d="m12 3 9 5-9 5-9-5 9-5z" />
                    <path d="m3 12 9 5 9-5" />
                    <path d="m3 17 9 5 9-5" />
                  </svg>
                </button>
              </>
            ) : null}
            {enableFileUpload && (
              <>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,.pdf,application/pdf"
                  multiple={false}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) setAttachedFile(f);
                    e.target.value = '';
                  }}
                  className="file-input-hidden"
                  aria-label="Upload image or PDF"
                />
                <button
                  type="button"
                  className="chat-icon-button chat-icon-button--attach"
                  onClick={() => {
                    if (attachedFile) return;
                    fileInputRef.current?.click();
                  }}
                  disabled={loading || Boolean(attachedFile)}
                  title={t('upload')}
                  aria-label={t('upload')}
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden
                  >
                    <path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48" />
                  </svg>
                </button>
              </>
            )}
            <div className="skills-picker-wrap" ref={skillsPickerRef}>
              <button
                type="button"
                className={`chat-icon-button chat-icon-button--attach chat-icon-button--skills${
                  skillsPickerOpen || selectedSkillIds.length > 0 ? ' chat-icon-button--active' : ''
                }`}
                onClick={() => {
                  setSkillsPickerOpen((v) => !v);
                  setAssistantPickerOpen(false);
                  setRagPickerOpen(false);
                }}
                disabled={loading}
                title={t('chooseSkills')}
                aria-label={t('chooseSkills')}
                aria-haspopup="true"
                aria-expanded={skillsPickerOpen}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden
                >
                  <path d="M12 2l2.4 7.4H22l-6 4.5 2.3 7.1-6.3-4.6L5.7 21l2.3-7.1-6-4.5h7.6L12 2z" />
                </svg>
                {selectedSkillIds.length > 0 ? (
                  <span className="skills-picker-badge">{selectedSkillIds.length}</span>
                ) : null}
              </button>
              {skillsPickerOpen ? (
                <div className="skills-picker-pop" role="menu" aria-label="Skills">
                  <div className="skills-picker-title">{t('skillsTitle')}</div>
                  {skills.length === 0 ? (
                    <div className="skills-picker-empty">{t('noSkills')}</div>
                  ) : (
                    skills.map((s) => (
                      <label key={s.id} className="skills-picker-item">
                        <input
                          type="checkbox"
                          checked={selectedSkillIds.includes(s.id)}
                          onChange={() => toggleSkill(s.id)}
                        />
                        <span>
                          <strong>{s.name}</strong>
                          {s.description ? (
                            <span style={{ display: 'block', opacity: 0.7 }}>{s.description}</span>
                          ) : null}
                        </span>
                      </label>
                    ))
                  )}
                </div>
              ) : null}
            </div>
            <div className="skills-picker-wrap" ref={assistantPickerRef}>
              <button
                type="button"
                className={`chat-icon-button chat-icon-button--attach chat-icon-button--skills${
                  assistantPickerOpen || appliedAssistant ? ' chat-icon-button--active' : ''
                }`}
                onClick={() => {
                  setAssistantPickerOpen((v) => !v);
                  setSkillsPickerOpen(false);
                  setRagPickerOpen(false);
                  loadAgents();
                }}
                disabled={loading}
                title={t('chooseAssistant')}
                aria-label={t('chooseAssistant')}
                aria-haspopup="true"
                aria-expanded={assistantPickerOpen}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden
                >
                  <circle cx="12" cy="8" r="3" />
                  <path d="M5 19c1.2-3.2 3.6-4.8 7-4.8s5.8 1.6 7 4.8" />
                </svg>
                {appliedAssistant ? <span className="skills-picker-badge">1</span> : null}
              </button>
              {assistantPickerOpen ? (
                <div className="skills-picker-pop" role="menu" aria-label="Assistants">
                  <div className="skills-picker-title">{t('assistantTitle')}</div>
                  {agents.length === 0 ? (
                    <div className="skills-picker-empty">{t('noAssistants')}</div>
                  ) : (
                    agents.map((agent) => {
                      const selected = appliedAssistant && dorphAgentId(appliedAssistant) === dorphAgentId(agent);
                      return (
                        <label key={agent.id} className="skills-picker-item">
                          <input
                            type="checkbox"
                            checked={Boolean(selected)}
                            onChange={() => {
                              if (selected) dismissAssistant();
                              else applyAssistant({ id: agent.id, name: agent.name });
                            }}
                          />
                          <span>
                            <strong>{agent.name || agent.id}</strong>
                          </span>
                        </label>
                      );
                    })
                  )}
                </div>
              ) : null}
            </div>
            <div className="skills-picker-wrap" ref={ragPickerRef}>
              <button
                type="button"
                className={`chat-icon-button chat-icon-button--attach chat-icon-button--skills${
                  ragPickerOpen || selectedRAG.length > 0 ? ' chat-icon-button--active' : ''
                }`}
                onClick={() => {
                  setRagPickerOpen((v) => !v);
                  setSkillsPickerOpen(false);
                  setAssistantPickerOpen(false);
                  loadRAG();
                }}
                disabled={loading}
                title={t('chooseRAG')}
                aria-label={t('chooseRAG')}
                aria-haspopup="true"
                aria-expanded={ragPickerOpen}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden
                >
                  <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                  <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
                </svg>
                {selectedRAG.length > 0 ? (
                  <span className="skills-picker-badge">{selectedRAG.length}</span>
                ) : null}
              </button>
              {ragPickerOpen ? (
                <div className="skills-picker-pop" role="menu" aria-label="RAG collections">
                  <div className="skills-picker-title">{t('ragTitle')}</div>
                  {ragCollections.length === 0 ? (
                    <div className="skills-picker-empty">{t('noRAG')}</div>
                  ) : (
                    ragCollections.map((name) => (
                      <label key={name} className="skills-picker-item">
                        <input
                          type="checkbox"
                          checked={selectedRAG.includes(name)}
                          onChange={() => {
                            setSelectedRAG((prev) => (
                              prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name]
                            ));
                          }}
                        />
                        <span>
                          <strong>{name}</strong>
                        </span>
                      </label>
                    ))
                  )}
                </div>
              ) : null}
            </div>
            </div>
            <div className={`composer-field${loading ? ' composer-field--waiting' : ''}`}>
            {loading ? (
              <div
                className="wait-cover"
                role="status"
                aria-live="polite"
                onKeyDown={(e) => {
                  if (e.key !== 'Escape') return;
                  e.preventDefault();
                  e.stopPropagation();
                  handleCancelRequest();
                }}
              >
                <span className="wait-cover-status">{t('waitingResponse')}</span>
                {held ? (
                  <span className="wait-cover-held">
                    {t('queuedDraft')}: {held.text.trim() || held.file?.name}
                  </span>
                ) : null}
                <button type="button" className="wait-action" onClick={handleCancelRequest}>
                  {t('waitCancel')}
                </button>
                <button
                  type="button"
                  className="wait-action"
                  onClick={handleQueue}
                  disabled={!draftReady(input, attachedFile)}
                >
                  {t('queueNext')}
                </button>
                <button
                  type="button"
                  className="wait-action"
                  onClick={handleInterrupt}
                  disabled={!draftReady(input, attachedFile)}
                >
                  {t('interruptInsert')}
                </button>
              </div>
            ) : null}
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                historyNavIndexRef.current = -1;
              }}
              onKeyDown={handleInputKeyDown}
              placeholder={
                enableFileUpload ? t('placeholderFile') : t('placeholder')
              }
              className="message-input"
              autoComplete="off"
              rows={isAgentShell ? 2 : 1}
            />
            {loading ? null : (
              <>
            {input.trim() && (
              <button
                type="button"
                className="clear-input-button"
                onClick={() => {
                  setInput('');
                  historyNavIndexRef.current = -1;
                  inputRef.current?.focus();
                }}
                title={t('clearText')}
                aria-label={t('clearText')}
              >
                ✕
              </button>
            )}
            <button
              type="submit"
              className="send-button"
              disabled={!input.trim() && !(enableFileUpload && attachedFile)}
            >
              ➤
            </button>
              </>
            )}
            </div>
          </div>
          </div>
        </form>
        </div>
        {responseTimeMs != null && (
          <div className="chat-response-time" aria-live="polite">
            Response {formatResponseTime(responseTimeMs)}
          </div>
        )}
        </div>
        {isAgentShell ? (
          <AgentWorkspace
            sessionId={sessionId}
            activeTab={workspaceTab}
            onTabChange={setWorkspaceTab}
            onBringToConversation={bringHybridToConversation}
            onAttachmentChange={loadHybridAttachment}
          />
        ) : null}
      </div>
    </div>
  );

  if (embedded) {
    return (
      <VisualLightboxProvider>
        <div
          className={`skool-ai-chat skool-ai-chat--embedded${singleSession ? ' skool-ai-chat--single-session' : ''}`}
          style={{ height: '100%', minHeight: 0, display: 'flex', flexDirection: 'column' }}
        >
          {chatInner}
        </div>
      </VisualLightboxProvider>
    );
  }

  return (
    <VisualLightboxProvider>
      <div className="app-outer skool-ai-chat">{chatInner}</div>
    </VisualLightboxProvider>
  );
}
