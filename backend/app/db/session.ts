import fs from 'fs';
import path from 'path';
import { Task, Document, Report, ChatMessage } from '../../../apps/web/src/types/index.js';
import { classifyDocumentTopic } from '../utils/classifier.js';

const DATA_FILE = path.join(process.cwd(), 'data_store.json');

interface DataStore {
  tasks: Task[];
  documents: Document[];
  reports: Report[];
  chats: { [taskId: string]: ChatMessage[] };
  chunks: { chunk_id: string; document_id: string; content: string; source_type: string; source_name: string }[];
}

const defaultStore: DataStore = {
  tasks: [
    {
      task_id: 'sample-task-1',
      title: 'Integrate Stripe Payment Flow',
      description: 'Implement backend Webhook handler and client-side checkout flow for Stripe. Ensure we support subscription events and update the database status on success.',
      deadline: new Date(Date.now() + 3 * 24 * 3600 * 1000).toISOString().split('T')[0],
      status: 'completed',
      created_at: new Date().toISOString(),
    },
    {
      task_id: 'sample-task-2',
      title: 'Setup PostgreSQL Database and Migration Pipeline',
      description: 'Create a local and production migration pipeline using Drizzle ORM. Needs to support auto-rollback on failure, and run as a pre-deploy step in Cloud Run.',
      deadline: new Date(Date.now() + 1 * 24 * 3600 * 1000).toISOString().split('T')[0],
      status: 'pending',
      created_at: new Date().toISOString(),
    }
  ],
  documents: [
    {
      document_id: 'doc-1',
      task_id: 'sample-task-1',
      name: 'Stripe Integration Guideline.txt',
      source_type: 'SOP',
      content: 'Stripe Standard Operating Procedure:\n1. All checkout requests must pass the clientReferenceId to match user accounts.\n2. We must handle payment_intent.succeeded and customer.subscription.created webhooks.\n3. Make sure to verify the Stripe signature header using process.env.STRIPE_WEBHOOK_SECRET.\n4. Database updates for user entitlements must be atomic.',
      size: 342,
      created_at: new Date().toISOString(),
    },
    {
      document_id: 'doc-2',
      task_id: 'sample-task-1',
      name: 'PRD-Billing-Engine.md',
      source_type: 'PRD',
      content: '# Product Requirements Document: Billing Engine\n- Objective: Implement seamless subscription tiers (Hobby, Startup, Enterprise).\n- Key Constraints:\n  - Payment failure must trigger a 3-day grace period before subscription suspension.\n  - Multi-currency support is a nice-to-have, USD is mandatory.\n  - Customer emails must be validated using standard corporate patterns.',
      size: 412,
      created_at: new Date().toISOString(),
    }
  ],
  reports: [
    {
      report_id: 'report-1',
      task_id: 'sample-task-1',
      summary: 'Automated synthesis of the Stripe payment flow requirements. High readiness for execution.',
      requirements: [
        'Implement Express webhook handler verifying stripe signature',
        'Handle payment_intent.succeeded and customer.subscription.created events',
        'Create database updater interface with atomic operations',
        'Connect Checkout session generator on client'
      ],
      constraints: [
        'Stripe signature validation is non-negotiable for security',
        'Database status updates must be transactional / atomic'
      ],
      dependencies: [
        'Stripe SDK package needs to be installed',
        'Stripe Developer Account API Keys setup'
      ],
      sources: [
        'Stripe Integration Guideline.txt (SOP)',
        'PRD-Billing-Engine.md (PRD)'
      ],
      execution_plan: [
        {
          id: 'sub-1',
          title: 'Install Stripe SDK and define environment variables',
          description: 'Configure STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET in .env',
          priority: 'High',
          effort: '1h'
        },
        {
          id: 'sub-2',
          title: 'Implement Webhook router with signature verification',
          description: 'Ensure raw body parsing is used for verification before parsing JSON',
          priority: 'High',
          effort: '4h'
        },
        {
          id: 'sub-3',
          title: 'Add status updater logic to DB service',
          description: 'Update subscription state atomically with locking',
          priority: 'Medium',
          effort: '3h'
        },
        {
          id: 'sub-4',
          title: 'Integrate frontend checkout trigger',
          description: 'Build Stripe elements checkout form and link with payment gateway APIs',
          priority: 'Medium',
          effort: '3h'
        }
      ],
      risk_score: 15,
      completion_probability: 92,
      recommended_actions: [
        'Enable Stripe CLI for local webhook simulation to test the payment_intent events',
        'Setup test cards (4242...) for client checkouts'
      ],
      created_at: new Date().toISOString()
    }
  ],
  chats: {
    'sample-task-1': [
      {
        id: 'msg-1',
        role: 'assistant',
        content: 'Hi! I have loaded the Stripe Integration SOP and PRD context for your payment integration task. Let me know what specific technical questions you have!',
        timestamp: new Date().toISOString()
      }
    ]
  },
  chunks: [
    { chunk_id: 'chunk-1', document_id: 'doc-1', content: 'Stripe Standard Operating Procedure: All checkout requests must pass the clientReferenceId to match user accounts.', source_type: 'SOP', source_name: 'Stripe Integration Guideline.txt' },
    { chunk_id: 'chunk-2', document_id: 'doc-1', content: 'We must handle payment_intent.succeeded and customer.subscription.created webhooks verifying Stripe signature header.', source_type: 'SOP', source_name: 'Stripe Integration Guideline.txt' },
    { chunk_id: 'chunk-3', document_id: 'doc-2', content: 'Product Requirements Document: Billing Engine - Objective: Implement seamless subscription tiers (Hobby, Startup, Enterprise).', source_type: 'PRD', source_name: 'PRD-Billing-Engine.md' },
    { chunk_id: 'chunk-4', document_id: 'doc-2', content: 'Key Constraints: Payment failure must trigger a 3-day grace period before subscription suspension.', source_type: 'PRD', source_name: 'PRD-Billing-Engine.md' }
  ]
};

// ============================================================
// DEMO TASK — permanently seeded, protected from deletion,
// status reset to 'pending' and report/chat cleared on every
// server restart so the user always starts with a fresh slate.
// ============================================================
export const DEMO_TASK_ID = 'demo-stripe-task';

const DEMO_DOCS_DIR = path.join(process.cwd(), 'demo_tasks', 'stripe');

function buildDemoSeed(): { task: Task; documents: Document[]; chunks: { chunk_id: string; document_id: string; content: string; source_type: string; source_name: string }[] } {
  const task: Task = {
    task_id: DEMO_TASK_ID,
    title: 'Migrate Legacy Billing System to Stripe Payment Intents',
    description: 'Modernize the legacy billing platform by migrating from Stripe Charges API to Payment Intents. Ensure webhook signature verification, PostgreSQL persistence, idempotent transaction handling, automated rollback support, and production-ready deployment validation.',
    deadline: new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString().split('T')[0],
    status: 'pending',
    created_at: '2026-01-01T00:00:00.000Z',
    is_demo: true,
  } as any;

  const demoFileDefs: { name: string; sourceType: string }[] = [
    { name: 'stripe_payment_prd.txt.txt',         sourceType: 'PRD' },
    { name: 'stripe_webhook_sop.txt.txt',          sourceType: 'SOP' },
    { name: 'jira_np102_payment_migration.txt.txt', sourceType: 'Jira' },
    { name: 'payment_team_email.txt.txt',          sourceType: 'Gmail' },
    { name: 'payment_architecture.txt.txt',        sourceType: 'Architecture' },
    { name: 'stripe_api_reference.txt.txt',        sourceType: 'API Documentation' },
  ];

  const documents: Document[] = [];
  const chunks: { chunk_id: string; document_id: string; content: string; source_type: string; source_name: string }[] = [];

  demoFileDefs.forEach(({ name, sourceType }, fileIdx) => {
    const filePath = path.join(DEMO_DOCS_DIR, name);
    const docId = `demo-doc-${fileIdx + 1}`;
    let content = '';
    try {
      content = fs.readFileSync(filePath, 'utf-8');
    } catch {
      content = `Demo document: ${name}`;
    }
    const doc: Document = {
      document_id: docId,
      task_id: DEMO_TASK_ID,
      name,
      source_type: sourceType as any,
      size: content.length,
      created_at: '2026-01-01T00:00:00.000Z',
    };
    const topicMeta = classifyDocumentTopic(name, content);
    (doc as any).topic_metadata = topicMeta;
    (doc as any).domain = topicMeta.domain;
    (doc as any).tags = topicMeta.tags;
    (doc as any).entities = topicMeta.entities;
    (doc as any).technologies = topicMeta.technologies;
    (doc as any).business_area = topicMeta.business_area;
    (doc as any).primary_topic = topicMeta.primary_topic;
    documents.push(doc);

    const chunkSize = 500;
    let chunkIdx = 0;
    for (let i = 0; i < content.length; i += chunkSize) {
      const chunk = content.substring(i, i + chunkSize).trim();
      if (chunk.length > 10) {
        chunks.push({ chunk_id: `${docId}-chunk-${chunkIdx}`, document_id: docId, content: chunk, source_type: sourceType, source_name: name });
        chunkIdx++;
      }
    }
    if (chunkIdx === 0) {
      chunks.push({ chunk_id: `${docId}-chunk-0`, document_id: docId, content: `Uploaded demo document: ${name}`, source_type: sourceType, source_name: name });
    }
  });

  return { task, documents, chunks };
}

/**
 * Ensures the demo task always exists in the store with:
 * - status: 'pending'
 * - no report (cleared)
 * - no chat history (cleared)
 * - its documents and chunks intact
 */
function seedDemoTask(store: DataStore): void {
  const seed = buildDemoSeed();

  // Reset or insert task
  const taskIdx = store.tasks.findIndex((t: any) => t.task_id === DEMO_TASK_ID);
  if (taskIdx >= 0) {
    store.tasks[taskIdx] = seed.task;
  } else {
    store.tasks.unshift(seed.task); // Always first in list
  }

  // Remove old demo docs/chunks
  const demoDemoDocIds = store.documents.filter((d: any) => d.task_id === DEMO_TASK_ID).map((d: any) => d.document_id);
  const demoDemoDocIdSet = new Set(demoDemoDocIds);
  store.documents = store.documents.filter((d: any) => d.task_id !== DEMO_TASK_ID);
  store.chunks = store.chunks.filter((c: any) => !demoDemoDocIdSet.has(c.document_id));

  // Insert fresh demo docs/chunks
  store.documents.unshift(...seed.documents);
  store.chunks.push(...seed.chunks);

  // Clear demo report and chat
  store.reports = store.reports.filter((r: any) => r.task_id !== DEMO_TASK_ID);
  if (store.chats) {
    delete store.chats[DEMO_TASK_ID];
  }
}

function initStore() {
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(defaultStore, null, 2));
  }
}

let _demoSeededThisRun = false;

function loadStore(): DataStore {
  initStore();
  try {
    const content = fs.readFileSync(DATA_FILE, 'utf-8');
    const store = JSON.parse(content);
    
    // Ensure all required fields exist
    if (!store.tasks) store.tasks = [];
    if (!store.documents) store.documents = [];
    if (!store.reports) store.reports = [];
    if (!store.chats) store.chats = {};
    if (!store.chunks) store.chunks = [];

    // Always re-seed the demo task once per server run (resets status, clears report/chat)
    if (!_demoSeededThisRun) {
      _demoSeededThisRun = true;
      seedDemoTask(store);
      saveStore(store);
    }

    // Ensure topic classification exists for all documents
    let storeChanged = false;
    store.documents.forEach((d: any) => {
      if (!d.topic_metadata || !d.topic_metadata.domain) {
        d.topic_metadata = classifyDocumentTopic(d.name, d.content || '');
        storeChanged = true;
      }
      if (d.topic_metadata) {
        d.domain = d.topic_metadata.domain;
        d.tags = d.topic_metadata.tags;
        d.entities = d.topic_metadata.entities;
        d.technologies = d.topic_metadata.technologies;
        d.business_area = d.topic_metadata.business_area;
        d.primary_topic = d.topic_metadata.primary_topic;
      }
    });
    if (storeChanged) {
      saveStore(store);
    }

    // Automatically filter out orphaned documents and chunks to prevent hallucinations and noise
    const activeTaskIds = new Set(store.tasks.map((t: any) => t.task_id));
    store.documents = store.documents.filter((d: any) => d.task_id && activeTaskIds.has(d.task_id));
    const activeDocIds = new Set(store.documents.map((d: any) => d.document_id));
    store.chunks = store.chunks.filter((c: any) => activeDocIds.has(c.document_id));

    return store;
  } catch (e) {
    return defaultStore;
  }
}

function saveStore(store: DataStore) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(store, null, 2));
}

export const db = {
  getTasks(): Task[] {
    return loadStore().tasks;
  },

  getTask(taskId: string): Task | undefined {
    return loadStore().tasks.find(t => t.task_id === taskId);
  },

  saveTask(task: Task): Task {
    const store = loadStore();
    const index = store.tasks.findIndex(t => t.task_id === task.task_id);
    if (index >= 0) {
      store.tasks[index] = task;
    } else {
      store.tasks.push(task);
    }
    saveStore(store);
    return task;
  },

  deleteTask(taskId: string): boolean {
    // Demo task is permanent — never allow deletion
    if (taskId === DEMO_TASK_ID) return false;

    const store = loadStore();
    const len = store.tasks.length;
    store.tasks = store.tasks.filter(t => t.task_id !== taskId);
    store.reports = store.reports.filter(r => r.task_id !== taskId);
    
    // Clean up documents and chunks associated with deleted task
    const docsToDelete = store.documents.filter(d => d.task_id === taskId);
    const docIdsToDelete = new Set(docsToDelete.map(d => d.document_id));
    store.documents = store.documents.filter(d => d.task_id !== taskId);
    store.chunks = store.chunks.filter(c => !docIdsToDelete.has(c.document_id));

    delete store.chats[taskId];
    saveStore(store);
    return store.tasks.length < len;
  },

  getDocuments(): Document[] {
    const store = loadStore();
    const taskIds = new Set(store.tasks.map(t => t.task_id));
    return store.documents.filter(d => taskIds.has(d.task_id));
  },

  saveDocument(doc: Document, contentChunks: string[]): Document {
    const store = loadStore();
    
    // Compute topic metadata during indexing
    if (!doc.topic_metadata || !doc.topic_metadata.domain) {
      doc.topic_metadata = classifyDocumentTopic(doc.name, doc.content || contentChunks.join('\n'));
    }

    if (doc.topic_metadata) {
      doc.domain = doc.topic_metadata.domain;
      doc.tags = doc.topic_metadata.tags;
      doc.entities = doc.topic_metadata.entities;
      doc.technologies = doc.topic_metadata.technologies;
      doc.business_area = doc.topic_metadata.business_area;
      doc.primary_topic = doc.topic_metadata.primary_topic;
    }
    
    store.documents.push(doc);

    contentChunks.forEach((chunkText, idx) => {
      store.chunks.push({
        chunk_id: `${doc.document_id}-chunk-${idx}`,
        document_id: doc.document_id,
        content: chunkText,
        source_type: doc.source_type,
        source_name: doc.name
      });
    });

    saveStore(store);
    return doc;
  },

  getChunks() {
    const store = loadStore();
    const activeDocIds = new Set(db.getDocuments().map(d => d.document_id));
    return store.chunks.filter(c => activeDocIds.has(c.document_id));
  },

  getReport(taskId: string): Report | undefined {
    return loadStore().reports.find(r => r.task_id === taskId);
  },

  saveReport(report: Report): Report {
    const store = loadStore();
    const index = store.reports.findIndex(r => r.task_id === report.task_id);
    if (index >= 0) {
      store.reports[index] = report;
    } else {
      store.reports.push(report);
    }
    saveStore(store);
    return report;
  },

  getChatHistory(taskId: string): ChatMessage[] {
    const store = loadStore();
    return store.chats[taskId] || [];
  },

  addChatMessage(taskId: string, message: ChatMessage): ChatMessage {
    const store = loadStore();
    if (!store.chats[taskId]) {
      store.chats[taskId] = [];
    }
    store.chats[taskId].push(message);
    saveStore(store);
    return message;
  },

  /**
   * Resets the demo task to 'pending', clears its report and chat history.
   * Called on every browser page load so users always start fresh.
   */
  resetDemoTask(): void {
    const store = loadStore();
    const taskIdx = store.tasks.findIndex((t: any) => t.task_id === DEMO_TASK_ID);
    if (taskIdx >= 0) {
      store.tasks[taskIdx].status = 'pending';
    }
    store.reports = store.reports.filter((r: any) => r.task_id !== DEMO_TASK_ID);
    if (store.chats) {
      delete store.chats[DEMO_TASK_ID];
    }
    saveStore(store);
  }
};
