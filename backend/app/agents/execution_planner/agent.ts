import { GoogleGenAI, Type } from '@google/genai';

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

export async function runExecutionPlanning(task: any, synthesizedContext: any) {
  try {
    const ai = getGeminiClient();
    const prompt = `You are an Execution Planning and Estimation Agent. Based on the following synthesized context, design a production-grade step-by-step checklist of subtasks with priority, effort estimations, and an advanced breakdown containing phases, hours, description, and the critical path:

Context Summary: ${synthesizedContext.summary}
Requirements: ${JSON.stringify(synthesizedContext.requirements)}
Constraints: ${JSON.stringify(synthesizedContext.constraints)}
Dependencies: ${JSON.stringify(synthesizedContext.dependencies)}

Provide the response in structured JSON with the following fields:
1. execution_plan: An array of subtask objects, where each object has:
   - id: unique string (e.g. 'subtask-1')
   - title: short technical title (e.g. 'Setup express routes')
   - description: clear implementation guidance
   - priority: String value of either 'High', 'Medium', or 'Low'
   - effort: String estimated duration (e.g. '1h', '4h', '1d', '2d')
2. effort_estimation: An object containing:
   - total_effort: String representing total hours (e.g. "12h")
   - breakdown: An array of objects:
     - phase: String name of development phase (e.g. 'Architecture Review', 'Database Schema', 'Backend Implementation', 'Frontend Integration', 'Testing & Validation')
     - hours: Number representing hours estimated
     - description: String describing what happens in this phase
   - critical_path: An array of phase strings representing the serial bottlenecks/critical path`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            execution_plan: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  title: { type: Type.STRING },
                  description: { type: Type.STRING },
                  priority: { type: Type.STRING },
                  effort: { type: Type.STRING }
                },
                required: ['id', 'title', 'description', 'priority', 'effort']
              }
            },
            effort_estimation: {
              type: Type.OBJECT,
              properties: {
                total_effort: { type: Type.STRING },
                breakdown: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      phase: { type: Type.STRING },
                      hours: { type: Type.INTEGER },
                      description: { type: Type.STRING }
                    },
                    required: ['phase', 'hours', 'description']
                  }
                },
                critical_path: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING }
                }
              },
              required: ['total_effort', 'breakdown', 'critical_path']
            }
          },
          required: ['execution_plan', 'effort_estimation']
        }
      }
    });

    const parsed = JSON.parse(response.text || '{}');
    return {
      execution_plan: parsed.execution_plan || [],
      effort_estimation: parsed.effort_estimation || {
        total_effort: '11h',
        breakdown: [
          { phase: 'Architecture Review', hours: 2, description: 'Review constraints and spec.' },
          { phase: 'Core Backend Code', hours: 5, description: 'Write API endpoints.' },
          { phase: 'Testing & Validation', hours: 4, description: 'Verify endpoints against requirements.' }
        ],
        critical_path: ['Core Backend Code', 'Testing & Validation']
      }
    };
  } catch (error) {
    console.error('Execution Planning Agent failed, using fallback:', error);
    const fallbackPlan = [
      {
        id: 'subtask-1',
        title: 'Initial setup & dependency alignment',
        description: 'Provision configuration variables and review workspace files.',
        priority: 'High',
        effort: '2h'
      },
      {
        id: 'subtask-2',
        title: 'Core component implementation',
        description: 'Build core logic and business modules.',
        priority: 'High',
        effort: '6h'
      },
      {
        id: 'subtask-3',
        title: 'Integration verification and polishing',
        description: 'Run integration scenarios and perform visual user interface testing.',
        priority: 'Medium',
        effort: '3h'
      }
    ];

    return {
      execution_plan: fallbackPlan,
      effort_estimation: {
        total_effort: '11h',
        breakdown: [
          { phase: 'Initial setup & dependency alignment', hours: 2, description: 'Provision configuration variables and review workspace files.' },
          { phase: 'Core component implementation', hours: 6, description: 'Build core logic and business modules.' },
          { phase: 'Integration verification and polishing', hours: 3, description: 'Run integration scenarios and perform visual user interface testing.' }
        ],
        critical_path: ['Core component implementation', 'Integration verification and polishing']
      }
    };
  }
}

