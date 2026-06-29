import { GoogleGenAI, Type } from '@google/genai';
import { Task, Subtask } from '../../../../apps/web/src/types/index.js';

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

export async function runRiskPrediction(task: Task, synthesizedContext: any, plan: Subtask[]) {
  try {
    const ai = getGeminiClient();
    const targetDate = new Date(task.deadline);
    const currentDate = new Date();
    const diffTime = targetDate.getTime() - currentDate.getTime();
    const diffDays = Math.max(0, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));

    const prompt = `You are an Enhanced Risk Intelligence Agent. Analyze the delivery risk of this task given the target deadline:

Task: ${task.title}
Target Deadline: ${task.deadline} (Time remaining: ${diffDays} days)
Synthesized Context Constraints: ${JSON.stringify(synthesizedContext.constraints)}
Synthesized Context Dependencies: ${JSON.stringify(synthesizedContext.dependencies)}
Execution Subtasks: ${JSON.stringify(plan)}

Analyze four specific risk categories (0-100 score) with clear detailed technical reasoning:
1. Technical Risk (Code complexity, lack of standard frameworks, custom logic)
2. Requirement Risk (Ambiguous specifications, changing objectives, scope creep)
3. Dependency Risk (Relying on external APIs, manual security approvals, other team queues)
4. Deadline Risk (Time constraints, ratio of effort to remaining time)

Also predict overall risk score, successful completion probability, and recommended actions.
Provide the response in structured JSON with the following fields:
1. risk_score: Integer from 0 to 100
2. completion_probability: Integer from 0 to 100
3. recommended_actions: Array of strings
4. enhanced_risk: Object containing:
   - technical_risk: Integer
   - technical_reason: String detailed explanation
   - requirement_risk: Integer
   - requirement_reason: String detailed explanation
   - dependency_risk: Integer
   - dependency_reason: String detailed explanation
   - deadline_risk: Integer
   - deadline_reason: String detailed explanation`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            risk_score: { type: Type.INTEGER },
            completion_probability: { type: Type.INTEGER },
            recommended_actions: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            enhanced_risk: {
              type: Type.OBJECT,
              properties: {
                technical_risk: { type: Type.INTEGER },
                technical_reason: { type: Type.STRING },
                requirement_risk: { type: Type.INTEGER },
                requirement_reason: { type: Type.STRING },
                dependency_risk: { type: Type.INTEGER },
                dependency_reason: { type: Type.STRING },
                deadline_risk: { type: Type.INTEGER },
                deadline_reason: { type: Type.STRING }
              },
              required: [
                'technical_risk', 'technical_reason',
                'requirement_risk', 'requirement_reason',
                'dependency_risk', 'dependency_reason',
                'deadline_risk', 'deadline_reason'
              ]
            }
          },
          required: ['risk_score', 'completion_probability', 'recommended_actions', 'enhanced_risk']
        }
      }
    });

    return JSON.parse(response.text || '{}');
  } catch (error) {
    console.error('Risk Prediction Agent failed, using fallback:', error);
    const targetDate = new Date(task.deadline);
    const currentDate = new Date();
    const diffTime = targetDate.getTime() - currentDate.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    const isTight = diffDays <= 2;

    return {
      risk_score: isTight ? 65 : 25,
      completion_probability: isTight ? 60 : 90,
      recommended_actions: [
        'Review subtask sequence and pair-program high-priority items',
        'Verify staging environment is ready to reduce deployment delay'
      ],
      enhanced_risk: {
        technical_risk: isTight ? 50 : 20,
        technical_reason: 'Code implementation requires standard integration patterns but tight schedule leaves limited testing window.',
        requirement_risk: 30,
        requirement_reason: 'Core business guidelines are established but edge case behavior is partially unspecified.',
        dependency_risk: isTight ? 70 : 40,
        dependency_reason: 'Requires external API accounts and environment key configurations.',
        deadline_risk: isTight ? 80 : 30,
        deadline_reason: `Target deadline leaves only ${diffDays} day(s) for implementation, verification, and deployment.`
      }
    };
  }
}

