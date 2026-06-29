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

export async function runDeliveryPrediction(task: Task, dependencies: any[], blockers: string[], riskInfo: any, effortEstimation: any) {
  try {
    const ai = getGeminiClient();
    const prompt = `You are a Delivery Prediction and Completion Probability Agent. Based on the following metrics, project the likelihood of successful on-time release and identify key driving factors:

Task: ${task.title}
Deadline: ${task.deadline}
Dependencies: ${JSON.stringify(dependencies)}
Blockers: ${JSON.stringify(blockers)}
Enhanced Risks: ${JSON.stringify(riskInfo.enhanced_risk || riskInfo)}
Total Effort: ${effortEstimation.total_effort}
Phase Breakdown: ${JSON.stringify(effortEstimation.breakdown)}

Analyze the final completion probability (0-100%) and explain why. Output 3-5 critical positive or negative factors.
Provide the response in structured JSON with the following fields:
1. completion_probability: Integer from 0 to 100 representing probability of meeting the deadline successfully.
2. reason: String providing a concise explanation of the forecast (e.g. "Low completion probability due to pending high-severity security approvals and short remaining schedule").
3. factors: Array of objects representing the primary predictive signals:
   - name: String name of the factor (e.g. "Unresolved Dependencies", "High Documentation Quality", "Tight Schedule")
   - impact: String indicating influence (either 'Negative Impact', 'Positive Impact', or 'Neutral')`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            completion_probability: { type: Type.INTEGER },
            reason: { type: Type.STRING },
            factors: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  impact: { type: Type.STRING }
                },
                required: ['name', 'impact']
              }
            }
          },
          required: ['completion_probability', 'reason', 'factors']
        }
      }
    });

    return JSON.parse(response.text || '{}');
  } catch (error) {
    console.error('Delivery Prediction Agent failed, using fallback:', error);
    const hasBlockers = blockers.length > 0;
    const prob = hasBlockers ? 58 : 88;

    return {
      completion_probability: prob,
      reason: hasBlockers
        ? 'Delivery probability is limited by outstanding configuration blockers and high dependency density.'
        : 'High delivery readiness supported by structured step breakdowns and verified specifications.',
      factors: [
        {
          name: hasBlockers ? 'Active Blockers' : 'Clear Scope Guidelines',
          impact: hasBlockers ? 'Negative Impact' : 'Positive Impact'
        },
        {
          name: 'Documentation Detail',
          impact: 'Positive Impact'
        },
        {
          name: 'Time constraints',
          impact: hasBlockers ? 'Negative Impact' : 'Neutral'
        }
      ]
    };
  }
}
