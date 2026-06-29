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

export async function runKnowledgeSynthesis(task: Task, retrievedChunks: any[]) {
  try {
    const ai = getGeminiClient();
    const contextText = retrievedChunks.map((c, i) => `[Source ${i + 1}: ${c.source_name} (${c.source_type})]\n${c.content}`).join('\n\n');

    const prompt = `You are an AI Knowledge Synthesis Agent. Analyze the task and the retrieved context documents below:

Task:
Title: ${task.title}
Description: ${task.description}
Deadline: ${task.deadline}

Retrieved Document Context:
${contextText || 'No source documents uploaded. Analyze the task description directly.'}

Synthesize the requirements, constraints, dependencies, and stakeholders.
Provide the response in structured JSON with the following fields:
1. summary: A highly detailed, professional multi-sentence context summary of the task in technical terms.
2. requirements: Array of strings detailing concrete implementation requirements.
3. constraints: Array of strings representing business, architectural, or deadline constraints.
4. dependencies: Array of strings representing required systems, libraries, configurations, or external tokens.
5. sources: Array of strings listing the referenced source names (e.g. ["PRD-Billing-Engine.md (PRD)"]).`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            requirements: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            constraints: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            dependencies: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            sources: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            }
          },
          required: ['summary', 'requirements', 'constraints', 'dependencies', 'sources']
        }
      }
    });

    return JSON.parse(response.text || '{}');
  } catch (error) {
    console.error('Knowledge Synthesis Agent failed, using fallback:', error);
    return {
      summary: `Analysis of task '${task.title}' with target deadline ${task.deadline}.`,
      requirements: ['Analyze the codebase', 'Implement core workflow APIs', 'Setup frontend controls'],
      constraints: [`Must be completed before ${task.deadline}`],
      dependencies: ['Standard development runtime environment'],
      sources: retrievedChunks.length > 0 ? retrievedChunks.map(c => `${c.source_name} (${c.source_type})`) : ['Task Description (User Input)']
    };
  }
}
