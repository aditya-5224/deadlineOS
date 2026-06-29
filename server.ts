import express from 'express';
import path from 'path';
import fs from 'fs';
import multer from 'multer';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';

import { db } from './src/server_db.js';
import { DEMO_TASK_ID } from './backend/app/db/session.js';
import { orchestrateTaskAnalysis, runChatWithRAG } from './src/agents.js';
import { Task, Document, ChatMessage } from './src/types.js';

dotenv.config();

const serverLogs: string[] = [];
const originalLog = console.log;
const originalError = console.error;

console.log = (...args: any[]) => {
  const msg = args.map(a => typeof a === 'object' ? JSON.stringify(a) : a).join(' ');
  serverLogs.push(`[LOG] ${new Date().toISOString()} - ${msg}`);
  if (serverLogs.length > 500) serverLogs.shift();
  originalLog(...args);
};

console.error = (...args: any[]) => {
  const msg = args.map(a => typeof a === 'object' ? JSON.stringify(a) : a).join(' ');
  serverLogs.push(`[ERR] ${new Date().toISOString()} - ${msg}`);
  if (serverLogs.length > 500) serverLogs.shift();
  originalError(...args);
};

const app = express();
const PORT = 3000;

// Body parser
app.use(express.json());

// Set up Multer for handling file uploads (in-memory)
const upload = multer({ storage: multer.memoryStorage() });

// --- API ENDPOINTS ---

/**
 * GET debug logs
 */
app.get('/api/debug-logs', (req, res) => {
  res.json({ logs: serverLogs });
});

/**
 * Health Check
 */
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

/**
 * GET all tasks
 */
app.get('/api/tasks', (req, res) => {
  try {
    const tasks = db.getTasks();
    res.json(tasks);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST a new task
 */
app.post('/api/tasks', (req, res) => {
  try {
    const { title, description, deadline } = req.body;
    if (!title || !description || !deadline) {
      return res.status(400).json({ error: 'title, description, and deadline are required.' });
    }

    const newTask: Task = {
      task_id: `task-${Date.now()}`,
      title,
      description,
      deadline,
      status: 'pending',
      created_at: new Date().toISOString()
    };

    const saved = db.saveTask(newTask);
    res.status(201).json(saved);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * DELETE a task
 */
app.delete('/api/tasks/:id', (req, res) => {
  try {
    const { id } = req.params;
    if (id === DEMO_TASK_ID) {
      return res.status(403).json({ error: 'The demo task cannot be deleted.' });
    }
    const success = db.deleteTask(id);
    if (!success) {
      return res.status(404).json({ error: 'Task not found.' });
    }
    res.json({ success: true, message: 'Task deleted successfully.' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET all uploaded documents (optionally filtered by task_id)
 */
app.get('/api/documents', (req, res) => {
  try {
    const { task_id } = req.query;
    let docs = db.getDocuments();
    if (task_id) {
      docs = docs.filter(d => d.task_id === task_id);
    }
    res.json(docs);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST upload a new document with source label annotation
 */
app.post('/api/documents/upload', (req, res) => {
  console.log(`[Upload API] Hit upload endpoint. Content-Type: ${req.headers['content-type']}`);
  upload.single('file')(req, res, (err: any) => {
    if (err) {
      console.error('[Upload API] Multer file upload error:', err);
      return res.status(400).json({
        error: 'UPLOAD_ERROR',
        message: err.message || 'An error occurred during file upload.'
      });
    }

    try {
      const { source_type, task_id } = req.body;
      const file = req.file;
      console.log(`[Upload API] Multer processed. File received: ${file ? file.originalname : 'none'} (size: ${file ? file.size : 0} bytes). body: ${JSON.stringify(req.body)}`);

      if (!file) {
        console.warn('[Upload API] Missing file parameter');
        return res.status(400).json({ error: 'No file uploaded.' });
      }
      if (!source_type) {
        console.warn('[Upload API] Missing source_type parameter');
        return res.status(400).json({ error: 'source_type label is required.' });
      }

      // Check for duplicate files for this specific task
      const existingDocs = db.getDocuments();
      const isDuplicate = existingDocs.some(d => d.name === file.originalname && d.task_id === task_id);
      if (isDuplicate) {
        return res.status(409).json({
          error: 'DUPLICATE_FILE',
          message: `The file "${file.originalname}" has already been uploaded to this task's repository.`
        });
      }

      // Read the file buffer content as UTF-8
      let textContent = '';
      const ext = path.extname(file.originalname).toLowerCase();
      
      // Simple text decoding
      textContent = file.buffer ? file.buffer.toString('utf-8') : '';

      // For binaries, strip unprintable characters to get rough human words so search remains robust
      if (ext === '.pdf' || ext === '.docx') {
        textContent = textContent.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\xFF]/g, ' ');
      }

      // Create a new Document record
      const docId = `doc-${Date.now()}`;
      const newDoc: Document = {
        document_id: docId,
        task_id: task_id || undefined,
        name: file.originalname,
        source_type: source_type,
        size: file.size,
        created_at: new Date().toISOString()
      };

      // Split text into chunks of roughly 500 characters
      const chunks: string[] = [];
      const chunkSize = 500;
      for (let i = 0; i < textContent.length; i += chunkSize) {
        const chunk = textContent.substring(i, i + chunkSize).trim();
        if (chunk.length > 10) {
          chunks.push(chunk);
        }
      }

      // Default chunk fallback if text was filtered
      if (chunks.length === 0) {
        chunks.push(`Uploaded document: ${file.originalname}. Source label: ${source_type}. Ready for task analysis.`);
      }

      const saved = db.saveDocument(newDoc, chunks);
      console.log(`[Upload API] Successfully saved document. Id: ${saved.document_id}, chunks created: ${chunks.length}`);
      res.status(201).json(saved);
    } catch (error: any) {
      console.error('[Upload API] File upload processing failed:', error);
      res.status(500).json({ error: error.message || 'Error processing uploaded file.' });
    }
  });
});

/**
 * POST trigger Multi-Agent analysis on a task
 */
app.post('/api/analyze', async (req, res) => {
  try {
    const { task_id } = req.body;
    if (!task_id) {
      return res.status(400).json({ error: 'task_id is required.' });
    }

    const task = db.getTask(task_id);
    if (!task) {
      return res.status(404).json({ error: 'Task not found.' });
    }

    // Set status to analyzing first
    task.status = 'analyzing';
    db.saveTask(task);

    // Run orchestrator asynchronously or block shortly for the response
    const report = await orchestrateTaskAnalysis(task_id);
    res.json(report);
  } catch (error: any) {
    console.error('Analysis orchestration failed:', error);
    // Mark task as failed
    const { task_id } = req.body;
    if (task_id) {
      const task = db.getTask(task_id);
      if (task) {
        task.status = 'failed';
        db.saveTask(task);
      }
    }
    res.status(500).json({ error: error.message || 'Workflow orchestration error.' });
  }
});

/**
 * GET task report
 */
app.get('/api/reports/:task_id', (req, res) => {
  try {
    const { task_id } = req.params;
    const report = db.getReport(task_id);
    if (!report) {
      return res.status(404).json({ error: 'Intelligence report not found for this task.' });
    }
    res.json(report);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST reset the demo task — called on every browser page load
 * Resets status to 'pending' and clears report + chat so every
 * refresh gives a clean, interactive starting point.
 */
app.post('/api/demo/reset', (req, res) => {
  try {
    db.resetDemoTask();
    res.json({ success: true, message: 'Demo task reset to pending.' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST AI Chat with context-retrieval
 */
app.post('/api/chat', async (req, res) => {
  try {
    const { task_id, message } = req.body;
    if (!task_id || !message) {
      return res.status(400).json({ error: 'task_id and message are required.' });
    }

    // Save user chat message
    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}-user`,
      role: 'user',
      content: message,
      timestamp: new Date().toISOString()
    };
    db.addChatMessage(task_id, userMsg);

    // Call RAG Chat engine
    const aiResponse = await runChatWithRAG(task_id, message);

    // Save assistant chat message
    const assistantMsg: ChatMessage = {
      id: `msg-${Date.now()}-assistant`,
      role: 'assistant',
      content: aiResponse.text,
      timestamp: new Date().toISOString(),
      citations: aiResponse.citations
    };
    db.addChatMessage(task_id, assistantMsg);

    res.json(assistantMsg);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET chat history for a task
 */
app.get('/api/chat/:task_id', (req, res) => {
  try {
    const { task_id } = req.params;
    const history = db.getChatHistory(task_id);
    res.json(history);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});


// --- GLOBAL ERROR HANDLING MIDDLEWARE ---

app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('[Global Error Handler] Caught exception:', err);
  res.status(err.status || err.statusCode || 500).json({
    error: err.name || 'InternalServerError',
    message: err.message || 'An unexpected error occurred during request processing.'
  });
});

// --- VITE FRONTEND MIDDLWARE & PRODUCTION ROUTING ---

async function setupFrontend() {
  if (process.env.NODE_ENV !== 'production') {
    // Development Mode: Mount Vite's dev server middleware
    console.log('[Server] Starting development server with Vite middleware...');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    // Production Mode: Serve built static client files
    console.log('[Server] Production environment detected, serving static files...');
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  // Start Server on Port 3000
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Server] DeadlineOS successfully running on http://localhost:${PORT}`);
  });
}

setupFrontend().catch((err) => {
  console.error('[Server] Failed to initialize frontend setup:', err);
});
