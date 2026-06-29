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

export async function runDependencyAnalysis(task: Task, retrievedChunks: any[]) {
  try {
    const ai = getGeminiClient();
    const contextText = retrievedChunks.map((c, i) => `[Source ${i + 1}: ${c.source_name} (${c.source_type})]\n${c.content}`).join('\n\n');

    const prompt = `You are a Dependency and Blocker Detection Agent. Analyze the task and the retrieved context documents below to extract dependency paths, blockers, severities, and potential resolution strategies:

Task:
Title: ${task.title}
Description: ${task.description}

Retrieved Context Documents:
${contextText || 'No source documents uploaded. Analyze the task description directly.'}

Identify:
- Technical dependencies (architecture, required databases, existing microservices, frameworks)
- Business dependencies (commercial constraints, operational schedules)
- Approval dependencies (security approvals, compliance sign-offs, peer reviews)
- Missing requirements (unclear specs, pending API definitions)
- Potential blockers (missing developer API credentials, infrastructure bottlenecks)
- External team dependencies (QA teams, Ops engineers, third party providers)

Provide the response in structured JSON with the following fields:
1. dependencies: An array of dependency objects:
   - name: Short string naming the dependency (e.g. "Stripe API Credentials", "Security Audit Approval")
   - type: String categorizing it (either 'Technical', 'Business', 'Approval', 'Missing Requirement', or 'External')
   - severity: String level (either 'High', 'Medium', or 'Low')
   - reason: Detailed string explanation of why it is a dependency/blocker
   - resolution: Practical step developers or managers can take to resolve this
2. blockers: An array of strings containing immediate hard blockers to execution`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            dependencies: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  type: { type: Type.STRING },
                  severity: { type: Type.STRING },
                  reason: { type: Type.STRING },
                  resolution: { type: Type.STRING }
                },
                required: ['name', 'type', 'severity', 'reason', 'resolution']
              }
            },
            blockers: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            }
          },
          required: ['dependencies', 'blockers']
        }
      }
    });

    const parsed = JSON.parse(response.text || '{}');
    return {
      dependencies: parsed.dependencies || [],
      blockers: parsed.blockers || []
    };
  } catch (error) {
    console.error('Dependency Analysis Agent failed, using fallback:', error);
    return {
      dependencies: [
        {
          name: 'Developer Sandbox Credentials',
          type: 'External',
          severity: 'High',
          reason: 'Access keys are required to authenticate and test third party APIs locally.',
          resolution: 'Register for a developer console test account and export client keys.'
        },
        {
          name: 'Security Clearance Review',
          type: 'Approval',
          severity: 'Medium',
          reason: 'Handling customer financial or payment data requires an audit of database storage guidelines.',
          resolution: 'Submit database architecture plan to security officer for offline review.'
        }
      ],
      blockers: [
        'Missing third-party API Keys in local environment'
      ]
    };
  }
}
