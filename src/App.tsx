import React, { useState, useEffect, useRef } from 'react';
import { 
  FileText, 
  Plus, 
  Trash2, 
  Check,
  X,
  Send, 
  Sparkles, 
  Activity, 
  AlertTriangle, 
  CheckCircle, 
  Clock, 
  Upload, 
  Layers, 
  BookOpen, 
  Code, 
  FileCode, 
  MessageSquare, 
  ChevronRight, 
  Percent, 
  Calendar, 
  RefreshCw, 
  CornerDownRight, 
  Database,
  ArrowRight,
  GitBranch,
  Zap,
  Link as LinkIcon,
  AlertCircle,
  ShieldAlert,
  Gauge,
  TrendingUp,
  GitCommit,
  ListTodo
} from 'lucide-react';
import { Task, Document, Report, ChatMessage } from './types';
import ExecutiveConsolidatedReport from './components/ExecutiveConsolidatedReport';
import { DecisionIntelligenceProvider } from './context/DecisionIntelligenceContext';

const LOADER_STEPS = [
  "Your task is getting evaluated...",
  "Initiating Context Discovery Agent...",
  "Querying SQLite & Qdrant RAG index...",
  "Analyzing codebase dependencies & architecture gaps...",
  "Synthesizing requirements & SOP constraints...",
  "Orchestrating multi-agent decision nodes...",
  "Running LangGraph execution planner...",
  "Generating final risk assessment matrix..."
];

export default function App() {
  // Application State
  const [tasks, setTasks] = useState<Task[]>([]);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [selectedTaskId, setSelectedTaskId] = useState<string>('');
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [report, setReport] = useState<Report | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState<string>('');
  
  // Loading & Action States
  const [loadingTasks, setLoadingTasks] = useState<boolean>(true);
  const [loadingDocs, setLoadingDocs] = useState<boolean>(true);
  const [loadingReport, setLoadingReport] = useState<boolean>(false);
  const [sendingChat, setSendingChat] = useState<boolean>(false);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
  const [analysisStatus, setAnalysisStatus] = useState<string>(''); // 'idle', 'analyzing', 'done', 'failed'
  
  // Form States
  const [newTaskTitle, setNewTaskTitle] = useState<string>('');
  const [newTaskDesc, setNewTaskDesc] = useState<string>('');
  const [newTaskDeadline, setNewTaskDeadline] = useState<string>('');
  const [selectedSourceLabel, setSelectedSourceLabel] = useState<string>('PRD');
  const [dragOver, setDragOver] = useState<boolean>(false);
  const [confirmingDeleteId, setConfirmingDeleteId] = useState<string | null>(null);

  // Active Tab
  const [activeTab, setActiveTab] = useState<'report' | 'chat'>('report');
  const [selectedGraphNode, setSelectedGraphNode] = useState<any>(null);
  const [expandedTraceIndex, setExpandedTraceIndex] = useState<number | null>(null);
  const [isReportModalOpen, setIsReportModalOpen] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  const [loaderText, setLoaderText] = useState<string>(LOADER_STEPS[0]);

  useEffect(() => {
    let interval: any;
    if (loadingReport) {
      let index = 0;
      setLoaderText(LOADER_STEPS[0]);
      interval = setInterval(() => {
        index = (index + 1) % LOADER_STEPS.length;
        setLoaderText(LOADER_STEPS[index]);
      }, 2500);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [loadingReport]);

  // On every page load: reset demo task to pending, then fetch tasks
  useEffect(() => {
    const initApp = async () => {
      // Always reset the demo task so every refresh shows a clean state
      try {
        await fetch('/api/demo/reset', { method: 'POST' });
      } catch (e) {
        // Non-fatal — server may be starting up
      }
      fetchTasks();
    };
    initApp();
  }, []);

  const prevTaskIdRef = useRef<string>('');

  // Update selected task when ID changes
  useEffect(() => {
    if (selectedTaskId !== prevTaskIdRef.current) {
      setIsReportModalOpen(false);
      prevTaskIdRef.current = selectedTaskId;
    }
    if (selectedTaskId) {
      const task = tasks.find(t => t.task_id === selectedTaskId) || null;
      setSelectedTask(task);
      fetchReportForTask(selectedTaskId);
      fetchChatHistory(selectedTaskId);
      fetchDocuments(selectedTaskId);
    } else {
      setSelectedTask(null);
      setReport(null);
      setChatMessages([]);
      setDocuments([]);
    }
  }, [selectedTaskId, tasks]);

  // Scroll chat to bottom
  useEffect(() => {
    if (chatBottomRef.current) {
      chatBottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages]);

  const fetchTasks = async () => {
    try {
      setLoadingTasks(true);
      const res = await fetch('/api/tasks');
      const data = await res.json();
      setTasks(data);
      if (data.length > 0 && !selectedTaskId) {
        setSelectedTaskId(data[0].task_id);
      }
    } catch (err) {
      console.error('Failed to fetch tasks', err);
    } finally {
      setLoadingTasks(false);
    }
  };

  const fetchDocuments = async (taskId?: string) => {
    const activeId = taskId !== undefined ? taskId : selectedTaskId;
    if (!activeId) {
      setDocuments([]);
      setLoadingDocs(false);
      return;
    }
    try {
      setLoadingDocs(true);
      const url = `/api/documents?task_id=${activeId}`;
      const res = await fetch(url);
      const data = await res.json();
      setDocuments(data);
    } catch (err) {
      console.error('Failed to fetch documents', err);
    } finally {
      setLoadingDocs(false);
    }
  };

  const fetchReportForTask = async (taskId: string) => {
    try {
      setLoadingReport(true);
      const res = await fetch(`/api/reports/${taskId}`);
      if (res.ok) {
        const data = await res.json();
        setReport(data);
      } else {
        setReport(null);
      }
    } catch (err) {
      console.error('Failed to fetch report', err);
      setReport(null);
    } finally {
      setLoadingReport(false);
    }
  };

  const fetchChatHistory = async (taskId: string) => {
    try {
      const res = await fetch(`/api/chat/${taskId}`);
      if (res.ok) {
        const data = await res.json();
        setChatMessages(data);
      }
    } catch (err) {
      console.error('Failed to fetch chat history', err);
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim() || !newTaskDesc.trim() || !newTaskDeadline) return;

    try {
      const res = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newTaskTitle,
          description: newTaskDesc,
          deadline: newTaskDeadline
        })
      });

      if (res.ok) {
        const created = await res.json();
        setTasks(prev => [created, ...prev]);
        setSelectedTaskId(created.task_id);
        
        // Reset form
        setNewTaskTitle('');
        setNewTaskDesc('');
        setNewTaskDeadline('');
      }
    } catch (err) {
      console.error('Error creating task', err);
    }
  };

  const handleDeleteTask = async (taskId: string, e: React.MouseEvent) => {
    e.stopPropagation();

    try {
      const res = await fetch(`/api/tasks/${taskId}`, { method: 'DELETE' });
      if (res.ok) {
        setTasks(prev => prev.filter(t => t.task_id !== taskId));
        if (selectedTaskId === taskId) {
          setSelectedTaskId('');
        }
        if (confirmingDeleteId === taskId) {
          setConfirmingDeleteId(null);
        }
      }
    } catch (err) {
      console.error('Error deleting task', err);
    }
  };

  // Handle document file uploads
  const handleFileUpload = async (file: File) => {
    if (!file) return;
    if (!selectedTaskId) {
      setUploadError('Please select or create a task before uploading documents.');
      return;
    }
    setIsUploading(true);
    setUploadError(null);
    setUploadSuccess(null);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('source_type', selectedSourceLabel);
    formData.append('task_id', selectedTaskId);

    try {
      const res = await fetch('/api/documents/upload', {
        method: 'POST',
        body: formData
      });

      const contentType = res.headers.get('content-type');
      const isJson = contentType && contentType.includes('application/json');

      if (res.ok) {
        if (!isJson) {
          const bodyText = await res.text();
          console.error('[Upload] Expected JSON response but got non-JSON response:', bodyText.substring(0, 200));
          throw new Error('Server returned an invalid HTML or text response instead of JSON.');
        }
        const uploaded = await res.json();
        setDocuments(prev => [uploaded, ...prev]);
        setUploadSuccess(`Successfully uploaded and indexed "${file.name}"!`);
        // Clear success message after 5 seconds
        setTimeout(() => setUploadSuccess(null), 5000);
      } else {
        let errorMsg = `Failed to upload "${file.name}". Ensure it is a valid document.`;
        if (isJson) {
          try {
            const errData = await res.json();
            errorMsg = errData.message || errData.error || errorMsg;
          } catch (jsonErr) {
            console.warn('Could not parse error response as JSON', jsonErr);
          }
        } else {
          try {
            const textMsg = await res.text();
            console.warn('[Upload] Error response text:', textMsg);
          } catch (textErr) {
            console.warn('Could not read error response text', textErr);
          }
        }
        setUploadError(errorMsg);
      }
    } catch (err: any) {
      console.error('Error uploading file', err);
      setUploadError(err.message || 'An unexpected error occurred during upload.');
    } finally {
      setIsUploading(false);
    }
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  };

  const onDragLeave = () => {
    setDragOver(false);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  };

  // Triggers the multi-agent graph analyzer
  const handleTriggerAnalysis = async () => {
    if (!selectedTaskId) return;
    setAnalysisStatus('analyzing');
    setLoadingReport(true);

    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ task_id: selectedTaskId })
      });

      if (res.ok) {
        const reportData = await res.json();
        setReport(reportData);
        setAnalysisStatus('done');
        setIsReportModalOpen(true);
        // Refresh tasks to get the completed status badge
        fetchTasks();
      } else {
        setAnalysisStatus('failed');
      }
    } catch (err) {
      console.error('Agent workflow failed', err);
      setAnalysisStatus('failed');
    } finally {
      setLoadingReport(false);
    }
  };

  // Send AI Chat Message
  const handleSendChatMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || !selectedTaskId || sendingChat) return;

    const userMsgText = chatInput;
    setChatInput('');
    setSendingChat(true);

    // Optimistic user update
    const tempUserMsg: ChatMessage = {
      id: `msg-temp-${Date.now()}`,
      role: 'user',
      content: userMsgText,
      timestamp: new Date().toISOString()
    };
    setChatMessages(prev => [...prev, tempUserMsg]);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          task_id: selectedTaskId,
          message: userMsgText
        })
      });

      if (res.ok) {
        const assistantMsg = await res.json();
        // Replace temp or add Assistant message
        setChatMessages(prev => [...prev.filter(m => m.id !== tempUserMsg.id), tempUserMsg, assistantMsg]);
      }
    } catch (err) {
      console.error('Error during chat', err);
    } finally {
      setSendingChat(false);
    }
  };

  // Return background label color
  const getSourceBadgeColor = (type: string) => {
    switch (type) {
      case 'Jira': return 'bg-blue-900/40 text-blue-300 border-blue-500/30';
      case 'Gmail': return 'bg-red-900/40 text-red-300 border-red-500/30';
      case 'PRD': return 'bg-emerald-900/40 text-emerald-300 border-emerald-500/30';
      case 'Architecture': return 'bg-purple-900/40 text-purple-300 border-purple-500/30';
      case 'SOP': return 'bg-amber-900/40 text-amber-300 border-amber-500/30';
      default: return 'bg-slate-800 text-slate-300 border-slate-700';
    }
  };

  // Format bytes for display
  const formatBytes = (bytes?: number) => {
    if (!bytes) return '0 B';
    const k = 1024;
    const dm = 1;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-indigo-500 selection:text-white" id="deadlineos-root">
      
      {/* 1. TOP ENTERPRISE HEADER */}
      <header className="border-b border-slate-800 bg-slate-900/60 backdrop-blur-md sticky top-0 z-50 px-6 py-4 flex items-center justify-between" id="app-header">
        <div className="flex items-center space-x-3" id="app-logo-area">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-violet-500 to-pink-500 flex items-center justify-center shadow-lg shadow-indigo-500/20" id="logo-badge">
            <Layers className="w-5.5 h-5.5 text-white animate-pulse" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-xl font-bold tracking-tight bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
                DeadlineOS
              </h1>
              <span className="text-[10px] bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-semibold px-1.5 py-0.5 rounded uppercase tracking-wider">
                AI Platform
              </span>
            </div>
            <p className="text-xs text-slate-400">Context-to-Execution Software Delivery Intelligence</p>
          </div>
        </div>

        <div className="flex items-center space-x-4" id="header-actions">
        </div>
      </header>

      {/* 2. BODY GRID CONTAINER */}
      <div className="flex-1 grid grid-cols-1 xl:grid-cols-12 gap-6 p-6 overflow-hidden" id="main-grid">
        
        {/* LEFT PANEL (Col span 4) - INPUTS & DOCUMENTS KNOWLEDGE BASE */}
        <aside className="xl:col-span-4 flex flex-col space-y-6 overflow-y-auto max-h-[calc(100vh-120px)] pr-2" id="left-sidebar">
          
          {/* CREATE TASK COMPONENT */}
          <section className="bg-slate-900/80 border border-slate-800/80 rounded-xl p-5 shadow-sm" id="section-task-creation">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-sm text-slate-200 flex items-center space-x-2">
                <Plus className="w-4 h-4 text-indigo-400" />
                <span>Define Software Task</span>
              </h3>
              <span className="text-[11px] text-slate-400">Step 1</span>
            </div>

            <form onSubmit={handleCreateTask} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Task Title</label>
                <input
                  type="text"
                  placeholder="e.g. Migrate Billing to Stripe webhooks"
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  className="w-full bg-slate-950/80 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Contextual Description</label>
                <textarea
                  rows={3}
                  placeholder="Paste details of the problem statement, goals, links, and current codebase structure..."
                  value={newTaskDesc}
                  onChange={(e) => setNewTaskDesc(e.target.value)}
                  className="w-full bg-slate-950/80 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 resize-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Commitment Deadline</label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
                  <input
                    type="date"
                    value={newTaskDeadline}
                    onChange={(e) => setNewTaskDeadline(e.target.value)}
                    onClick={(e) => {
                      try {
                        e.currentTarget.showPicker();
                      } catch (err) {}
                    }}
                    className="w-full bg-slate-950/80 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white py-2 rounded-lg font-medium text-sm transition-all shadow-md shadow-indigo-600/10 flex items-center justify-center space-x-2"
              >
                <span>Initialize Task Entry</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </form>
          </section>

          {/* DOCUMENT KNOWLEDGE BASE */}
          <section className="bg-slate-900/80 border border-slate-800/80 rounded-xl p-5 flex-1 flex flex-col min-h-[350px]" id="section-knowledge-base">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-sm text-slate-200 flex items-center space-x-2">
                <BookOpen className="w-4 h-4 text-violet-400" />
                <span>Knowledge Repository</span>
              </h3>
              <span className="text-xs text-indigo-400 font-mono">RAG Stack</span>
            </div>
            
            <p className="text-xs text-slate-400 mb-4 leading-relaxed">
              Upload SOPs, Architecture specs, PRDs, and Jira briefs to map context.
            </p>

            {/* Source label selection */}
            <div className="mb-4">
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Ascribe Source Label</label>
              <div className="grid grid-cols-3 gap-1">
                {['PRD', 'SOP', 'Jira', 'Gmail', 'Architecture', 'API Documentation'].map((label) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setSelectedSourceLabel(label)}
                    className={`px-1 py-1 rounded text-[10px] font-semibold tracking-wider text-center border transition-all ${
                      selectedSourceLabel === label 
                        ? 'bg-indigo-600/30 text-indigo-300 border-indigo-500' 
                        : 'bg-slate-950 text-slate-400 border-slate-800/60 hover:border-slate-700'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Drag & Drop Upload Zone */}
            <div
              onDragOver={onDragOver}
              onDragLeave={onDragLeave}
              onDrop={onDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-lg p-4 text-center cursor-pointer transition-all ${
                dragOver 
                  ? 'border-indigo-500 bg-indigo-950/20' 
                  : 'border-slate-800 bg-slate-950/40 hover:border-slate-700 hover:bg-slate-950/60'
              }`}
            >
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0])}
                className="hidden" 
              />
              <Upload className="w-8 h-8 mx-auto mb-2 text-indigo-400" />
              <p className="text-xs font-medium text-slate-300">
                {isUploading ? 'Chunking & Mapping...' : 'Drag files here or Browse'}
              </p>
              <p className="text-[10px] text-slate-500 mt-1">PDF, DOCX, TXT formats</p>
            </div>

            {/* Upload Messages */}
            {uploadError && (
              <div className="mt-3 bg-red-950/40 border border-red-500/30 rounded-lg p-3 text-xs text-red-300 flex items-start justify-between space-x-2 animate-fade-in" id="upload-error-msg">
                <div className="flex items-start space-x-2">
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <span className="leading-relaxed">{uploadError}</span>
                </div>
                <button 
                  onClick={() => setUploadError(null)} 
                  className="text-red-400 hover:text-red-200 transition-all shrink-0 font-bold"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {uploadSuccess && (
              <div className="mt-3 bg-emerald-950/40 border border-emerald-500/30 rounded-lg p-3 text-xs text-emerald-300 flex items-start justify-between space-x-2 animate-fade-in" id="upload-success-msg">
                <div className="flex items-start space-x-2">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span className="leading-relaxed">{uploadSuccess}</span>
                </div>
                <button 
                  onClick={() => setUploadSuccess(null)} 
                  className="text-emerald-400 hover:text-emerald-200 transition-all shrink-0 font-bold"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* List of mapped documents */}
            <div className="mt-4 space-y-2" id="docs-list">
              <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                Active Context Library ({documents.length})
              </div>
              
              {loadingDocs ? (
                <div className="text-xs text-slate-500 py-4 text-center">Loading documents...</div>
              ) : documents.length === 0 ? (
                <div className="text-xs text-slate-500 py-6 text-center italic border border-slate-800/55 rounded-lg bg-slate-950/20">
                  No documents linked. Upload some above.
                </div>
              ) : (
                documents.map((doc) => (
                  <div key={doc.document_id} className="bg-slate-950/60 border border-slate-800/60 rounded-lg p-2.5 flex items-start justify-between space-x-2">
                    <div className="min-w-0">
                      <div className="flex items-center space-x-1.5 mb-1 flex-wrap gap-y-1">
                        <span className={`text-[9px] px-1.5 py-0.2 rounded border uppercase font-mono ${getSourceBadgeColor(doc.source_type)}`}>
                          {doc.source_type}
                        </span>
                        <span className="text-[10px] text-slate-500">{formatBytes(doc.size)}</span>
                      </div>
                      <div className="text-xs font-medium text-slate-300 truncate" title={doc.name}>
                        {doc.name}
                      </div>
                    </div>
                    <FileText className="w-4 h-4 text-slate-600 shrink-0" />
                  </div>
                ))
              )}
            </div>
          </section>

        </aside>

        {/* MIDDLE PANEL (Col span 8) - ACTIVE TASKS LIST */}
        <section className="xl:col-span-8 flex flex-col space-y-4 max-h-[calc(100vh-120px)]" id="middle-panel-tasks">
          
          <div className="flex items-center justify-between" id="tasks-heading-row">
            <div>
              <h2 className="text-base font-bold text-slate-200 flex items-center space-x-2">
                <Activity className="w-4.5 h-4.5 text-indigo-400" />
                <span>Task Queue &amp; Analysis Targets</span>
              </h2>
              <p className="text-xs text-slate-400">Select an item to run context discovery</p>
            </div>
            
            <button 
              onClick={fetchTasks} 
              className="p-1.5 rounded bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-all"
              title="Refresh Task List"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto space-y-3 pr-1" id="tasks-queue-container">
            {loadingTasks ? (
              <div className="text-center py-12 text-slate-400 space-y-2">
                <RefreshCw className="w-8 h-8 animate-spin mx-auto text-indigo-400" />
                <p className="text-xs">Loading task indexes...</p>
              </div>
            ) : tasks.length === 0 ? (
              <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-8 text-center" id="empty-tasks-alert">
                <AlertTriangle className="w-10 h-10 text-amber-500/80 mx-auto mb-3" />
                <h4 className="font-semibold text-slate-200 text-sm mb-1">No Active Tasks</h4>
                <p className="text-xs text-slate-500 max-w-xs mx-auto">
                  Create a task in the left panel to begin orchestrating execution context.
                </p>
              </div>
            ) : (
              tasks.map((task) => {
                const isSelected = task.task_id === selectedTaskId;
                const dateObj = new Date(task.deadline);
                const diffDays = Math.ceil((dateObj.getTime() - Date.now()) / (1000 * 3600 * 24));
                const isUrgent = diffDays <= 3;

                return (
                  <div
                    key={task.task_id}
                    onClick={() => {
                      setSelectedTaskId(task.task_id);
                      setIsReportModalOpen(true);
                    }}
                    className={`border rounded-xl p-4 cursor-pointer transition-all ${
                      isSelected 
                        ? 'bg-gradient-to-br from-indigo-950/50 to-slate-900 border-indigo-500/80 ring-1 ring-indigo-500/30' 
                        : 'bg-slate-900/60 border-slate-800/80 hover:bg-slate-900 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-start justify-between space-x-2">
                      <div className="min-w-0">
                        {/* Deadline Warning Badge */}
                        <div className="flex items-center space-x-2 mb-2">
                          <span className={`text-[10px] px-2 py-0.5 rounded font-mono font-bold flex items-center space-x-1 ${
                            isUrgent 
                              ? 'bg-red-950/60 text-red-400 border border-red-500/30' 
                              : 'bg-slate-950 text-slate-400 border border-slate-800'
                          }`}>
                            <Clock className="w-3 h-3 text-red-400" />
                            <span>{task.deadline} ({diffDays}d remaining)</span>
                          </span>

                          {/* Status Badge */}
                          <span className={`text-[10px] px-2 py-0.5 rounded font-medium border ${
                            task.status === 'completed'
                              ? 'bg-emerald-950 text-emerald-400 border-emerald-500/30'
                              : task.status === 'analyzing'
                              ? 'bg-indigo-950 text-indigo-400 border-indigo-500/30 animate-pulse'
                              : task.status === 'failed'
                              ? 'bg-rose-950 text-rose-400 border-rose-500/30'
                              : 'bg-slate-950 text-slate-400 border-slate-800'
                          }`}>
                            {task.status.toUpperCase()}
                          </span>

                          {/* DEMO Badge */}
                          {task.is_demo && (
                            <span className="text-[10px] px-2 py-0.5 rounded font-bold border bg-violet-950/70 text-violet-300 border-violet-500/50 tracking-wider animate-pulse">
                              ✦ DEMO
                            </span>
                          )}
                        </div>

                        <h3 className="font-bold text-sm text-slate-100 truncate mb-1">
                          {task.title}
                        </h3>
                        <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                          {task.description}
                        </p>
                      </div>

                      {/* Delete — hidden for demo tasks */}
                      {task.is_demo ? (
                        <div className="shrink-0 p-1 rounded text-violet-600" title="Demo task — cannot be deleted">
                          <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                        </div>
                      ) : confirmingDeleteId === task.task_id ? (
                        <div className="flex items-center space-x-1.5 shrink-0 bg-slate-850 p-1 rounded-md border border-red-500/30">
                          <span className="text-[10px] text-red-400 font-bold px-1 animate-pulse">Sure?</span>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteTask(task.task_id, e);
                            }}
                            className="p-1 rounded bg-emerald-950 text-emerald-400 hover:bg-emerald-900 transition-all border border-emerald-500/20 animate-fade-in"
                            title="Confirm Delete"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmingDeleteId(null);
                            }}
                            className="p-1 rounded bg-slate-900 text-slate-400 hover:bg-slate-800 transition-all border border-slate-800"
                            title="Cancel"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setConfirmingDeleteId(task.task_id);
                          }}
                          className="p-1 rounded text-slate-600 hover:text-red-400 hover:bg-slate-850 transition-all shrink-0"
                          title="Delete Task"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    {/* Progress indicators when selected */}
                    {isSelected && (
                      <div className="mt-3 pt-3 border-t border-slate-800/60 flex items-center justify-between text-[11px] text-slate-400">
                        <span className="flex items-center space-x-1">
                          <Sparkles className="w-3 h-3 text-indigo-400" />
                          <span>Gemini 2.5 Pro Brain</span>
                        </span>
                        
                        <span className="text-indigo-300 hover:text-indigo-200 font-semibold flex items-center space-x-1">
                          <span>Open Workspace</span>
                          <ArrowRight className="w-3 h-3" />
                        </span>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </section>



      </div>

      {/* 3. REPORT WORKSPACE MODAL (FULL PAGE WIDTH) */}
      {isReportModalOpen && selectedTask && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-60 flex items-center justify-center p-4 md:p-6 animate-fade-in" id="report-modal">
          <div className="w-full max-w-[95vw] xl:max-w-7xl h-[92vh] flex flex-col bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl shadow-indigo-500/5">
            
            {/* Modal Header */}
            <div className="bg-slate-905 px-6 py-4 border-b border-slate-800/80 flex items-center justify-between shrink-0">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="text-[10px] bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-semibold px-2 py-0.5 rounded uppercase tracking-wider">
                    Interactive Report Workspace
                  </span>
                  <span className="text-xs text-slate-500">•</span>
                  <span className="text-xs text-slate-400 font-mono">Full Page View</span>
                </div>
                <h3 className="text-lg font-bold text-slate-100 mt-1 flex items-center space-x-2">
                  <Sparkles className="w-4.5 h-4.5 text-indigo-400" />
                  <span>{selectedTask.title}</span>
                  {selectedTask.is_demo && (
                    <span className="text-[11px] px-2.5 py-0.5 rounded-full font-bold border bg-violet-950/80 text-violet-300 border-violet-500/60 tracking-widest animate-pulse ml-1">
                      ✦ DEMO
                    </span>
                  )}
                </h3>
              </div>

              {/* Tab selector inside modal header */}
              <div className="flex space-x-1 bg-slate-950 p-1 rounded-lg border border-slate-800">
                <button
                  onClick={() => setActiveTab('report')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                    activeTab === 'report' 
                      ? 'bg-indigo-600 text-white shadow' 
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  AI Execution Brief
                </button>
                <button
                  onClick={() => setActiveTab('chat')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                    activeTab === 'chat' 
                      ? 'bg-indigo-600 text-white shadow' 
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  AI Chat Companion
                </button>
              </div>
              
              <button
                onClick={() => setIsReportModalOpen(false)}
                className="p-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700 transition-all flex items-center justify-center cursor-pointer"
                title="Close workspace"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="flex-1 overflow-y-auto p-6 bg-slate-950/20 flex flex-col min-h-0">
              
              {activeTab === 'report' && (
                <div className="flex-1 flex flex-col min-h-0">
                  {report ? (
                    <DecisionIntelligenceProvider report={report}>
                      <div className="space-y-6" id="modal-report-details">
                        <ExecutiveConsolidatedReport report={report} />
                      </div>
                    </DecisionIntelligenceProvider>
                  ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-center p-8 max-w-2xl mx-auto my-auto space-y-6">
                      <div className="w-20 h-20 bg-indigo-500/10 rounded-full flex items-center justify-center border border-indigo-500/30">
                        <Sparkles className="w-10 h-10 text-indigo-400 animate-pulse" />
                      </div>
                      <div>
                        <h4 className="font-semibold text-slate-100 text-xl mb-2">
                          Synthesis Report Missing
                        </h4>
                        <p className="text-sm text-slate-400 leading-relaxed">
                          DeadlineOS must orchestrate the Context Discovery, Knowledge Synthesis, Execution Planning, and Risk Prediction agents to produce the report.
                        </p>
                      </div>
                      
                      <button
                        onClick={handleTriggerAnalysis}
                        disabled={loadingReport}
                        className="bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold px-6 py-3 rounded-lg inline-flex items-center space-x-2 transition-all disabled:opacity-50 cursor-pointer shadow-lg shadow-indigo-600/20"
                      >
                        {loadingReport ? (
                          <>
                            <RefreshCw className="w-4 h-4 animate-spin text-white" />
                            <span>Synthesizing Context Agent Workflows...</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-4 h-4 text-white" />
                            <span>Execute Multi-Agent Analysis</span>
                          </>
                        )}
                      </button>

                      {analysisStatus === 'failed' && (
                        <p className="text-sm text-red-400 mt-2">
                          Failed to analyze. Please ensure your GEMINI_API_KEY is defined in secrets.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'chat' && (
                <div className="flex-1 flex flex-col overflow-hidden min-h-0">
                  
                  {/* Messages container */}
                  <div className="flex-1 overflow-y-auto p-5 space-y-4 max-h-[calc(92vh-190px)]" id="chat-messages-container">
                    {chatMessages.length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-3">
                        <MessageSquare className="w-12 h-12 text-indigo-500/60" />
                        <div>
                          <h4 className="font-semibold text-slate-200 text-sm">RAG Conversational Assistant</h4>
                          <p className="text-xs text-slate-500 max-w-xs mx-auto mt-1">
                            Ask implementation questions about this task. The AI will cite source code files and constraints automatically.
                          </p>
                        </div>
                        
                        {/* Quick Prompt Ideas */}
                        <div className="pt-3 flex flex-wrap justify-center gap-1.5 max-w-sm">
                          {[
                            'What are the core constraints?',
                            'Summarize execution step 1',
                            'Show code snippet idea'
                          ].map((idea, i) => (
                            <button
                              key={i}
                              onClick={() => setChatInput(idea)}
                              className="text-[10px] bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-400 hover:text-slate-200 px-2.5 py-1 rounded-full transition-all cursor-pointer"
                            >
                              "{idea}"
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : (
                      chatMessages.map((msg) => (
                        <div
                          key={msg.id}
                          className={`flex flex-col max-w-[85%] ${
                            msg.role === 'user' ? 'ml-auto items-end' : 'mr-auto items-start'
                          }`}
                        >
                          <div className={`p-3 rounded-xl text-xs leading-relaxed ${
                            msg.role === 'user' 
                              ? 'bg-indigo-600 text-white rounded-br-none' 
                              : 'bg-slate-950 border border-slate-800 text-slate-200 rounded-bl-none'
                          }`}>
                            <p className="whitespace-pre-line">{msg.content}</p>
                            
                            {/* Citations block */}
                            {msg.citations && msg.citations.length > 0 && (
                              <div className="mt-2.5 pt-2 border-t border-slate-800/60 text-[10px] text-indigo-400 font-medium">
                                <span className="uppercase tracking-wider mr-1 text-[9px] text-slate-500">Citations:</span>
                                {msg.citations.join(', ')}
                              </div>
                            )}
                          </div>
                          <span className="text-[9px] text-slate-500 mt-1 px-1">
                            {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      ))
                    )}
                    {sendingChat && (
                      <div className="flex items-center space-x-2 text-xs text-slate-500 p-2 italic bg-slate-950/20 border border-slate-800/40 rounded-lg max-w-[200px]">
                        <RefreshCw className="w-3.5 h-3.5 animate-spin text-indigo-400" />
                        <span>AI is thinking...</span>
                      </div>
                    )}
                    <div ref={chatBottomRef} />
                  </div>

                  {/* Input form */}
                  <form onSubmit={handleSendChatMessage} className="p-4 border-t border-slate-800/80 bg-slate-900/40 flex items-center space-x-2 shrink-0">
                    <input
                      type="text"
                      placeholder="Ask the AI Companion..."
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                    <button
                      type="submit"
                      className="p-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-600/10 transition-all flex items-center justify-center cursor-pointer"
                      title="Send message"
                    >
                      <Send className="w-4.5 h-4.5 text-white" />
                    </button>
                  </form>

                </div>
              )}

            </div>
            
            {/* Modal Footer */}
            <div className="bg-slate-905 px-6 py-3.5 border-t border-slate-800 flex items-center justify-between text-xs text-slate-500 shrink-0">
              <div>DeadlineOS Enterprise Software Delivery Intelligence</div>
              <button
                onClick={() => setIsReportModalOpen(false)}
                className="px-4 py-1.5 rounded bg-slate-950 border border-slate-800 text-slate-300 hover:text-white transition-all text-xs font-semibold cursor-pointer"
              >
                Close View
              </button>
            </div>

          </div>
        </div>
      )}

      {/* 4. BIG CENTER LOADER OVERLAY */}
      {loadingReport && (
        <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-md z-50 flex flex-col items-center justify-center space-y-6 animate-fade-in" id="global-analysis-loader">
          <div className="relative">
            <div className="w-24 h-24 rounded-full border-4 border-indigo-500/20 border-t-indigo-500 animate-spin"></div>
            <Sparkles className="w-10 h-10 text-indigo-400 absolute inset-0 m-auto animate-pulse" />
          </div>
          <div className="text-center space-y-2 max-w-md px-4">
            <h3 className="text-xl font-bold text-indigo-400 tracking-tight animate-pulse">{loaderText}</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Evaluating your software tasks through multi-agent analysis layers.
            </p>
            <div className="inline-block mt-3 px-3 py-1 rounded-full bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 text-xs font-mono">
              Running Gemini-Powered LangGraph Graph
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
