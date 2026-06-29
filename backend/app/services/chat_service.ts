import { GoogleGenAI } from '@google/genai';
import { db } from '../db/session.js';
import { retrieveContextChunks } from '../agents/context_discovery/agent.js';

let aiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error('GEMINI_API_KEY environment variable is not configured. Please add it in the Secrets panel.');
    }
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

export async function runChatWithRAG(taskId: string, messageText: string) {
  try {
    const ai = getGeminiClient();
    const task = db.getTask(taskId);
    if (!task) {
      throw new Error('Task context not found.');
    }

    const keywords = messageText.split(' ').filter(w => w.length > 3);
    const chunks = retrieveContextChunks(keywords, [], taskId, task);
    const contextText = chunks.map((c, i) => `[Source ${i + 1}: ${c.source_name} (${c.source_type})]\n${c.content}`).join('\n\n');

    const chatHistory = db.getChatHistory(taskId);
    const formattedHistory = chatHistory.slice(-10).map(msg => ({
      role: msg.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: msg.content }]
    }));

    const systemInstruction = `You are the DeadlineOS AI Engineering Companion.
You assist developers with executing tasks before deadlines are missed.
You have access to the task context and project documents below. Ensure you provide accurate, practical engineering solutions, referencing the source files (using bracket citations, e.g. [Source 1]) when appropriate.

Task under discussion:
Title: ${task.title}
Description: ${task.description}
Deadline: ${task.deadline}

Project Document Context (RAG):
${contextText || 'No specific document context retrieved for this query. Answer using general best practices.'}
`;

    const chat = ai.chats.create({
      model: 'gemini-3.5-flash',
      config: {
        systemInstruction,
        temperature: 0.7,
      },
      history: formattedHistory
    });

    const response = await chat.sendMessage({ message: messageText });
    const responseText = response.text || 'I was unable to synthesize a response.';

    const citations = chunks.length > 0 ? chunks.map(c => `${c.source_name} (${c.source_type})`) : [];

    return {
      text: responseText,
      citations: Array.from(new Set(citations))
    };

  } catch (error: any) {
    console.warn('[RAG Chat] Chat Agent was unable to complete the request:', error.message || error);
    return {
      text: `My apologies, but I am currently running in offline fallback mode because the model is experiencing high demand or is out of API quota.

Here is a quick guidance draft based on your request:
- Make sure all sandbox and local environments match requirements.
- Review configuration parameter keys and verify connectivity.
- Check compliance transport handshakes before your target deadline.

Please verify your GEMINI_API_KEY if this issue persists!`,
      citations: []
    };
  }
}
