import { GoogleGenAI, Type } from '@google/genai';
import { Task } from '../../../../apps/web/src/types/index.js';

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

export async function runTaskUnderstanding(task: Task) {
  try {
    const ai = getGeminiClient();
    const prompt = `Analyze the following software task and extract the structured context:
Title: ${task.title}
Description: ${task.description}

Provide the response in structured JSON with the following fields:
1. intent: String describing the primary objective of this task.
2. task_type: String (e.g. 'Feature Development', 'Refactoring', 'Bug Fix', 'Infrastructure', 'DevOps').
3. keywords: Array of strings representing technical keywords or concepts (e.g. ['Stripe', 'webhook', 'Express']).
4. domain: String representing the main technical domain (e.g. 'Backend', 'Frontend', 'Database', 'Security', 'DevOps').`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            intent: { type: Type.STRING },
            task_type: { type: Type.STRING },
            keywords: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            domain: { type: Type.STRING }
          },
          required: ['intent', 'task_type', 'keywords', 'domain']
        }
      }
    });

    return JSON.parse(response.text || '{}');
  } catch (error) {
    console.error('Task Understanding Agent failed, using fallback:', error);
    return {
      intent: `Implement and deploy: ${task.title}`,
      task_type: 'Feature Development',
      keywords: task.title.split(' ').filter(w => w.length > 3),
      domain: 'Fullstack'
    };
  }
}
