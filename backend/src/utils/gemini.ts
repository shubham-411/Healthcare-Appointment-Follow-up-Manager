import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');
const MODEL_NAME = process.env.GEMINI_MODEL || 'gemini-1.5-flash';

export interface PreVisitSummary {
  urgency: 'Low' | 'Medium' | 'High';
  chiefComplaint: string;
  suggestedQuestions: string[];
  unavailable?: boolean;
}

export interface PostVisitSummary {
  summary: string;
  medicationSchedule: { medication: string; dosage: string; timing: string }[];
  followUpSteps: string[];
  unavailable?: boolean;
}

const FALLBACK_PRE_VISIT: PreVisitSummary = {
  urgency: 'Medium',
  chiefComplaint: 'Temporarily unavailable',
  suggestedQuestions: [],
  unavailable: true
};

const FALLBACK_POST_VISIT: PostVisitSummary = {
  summary: 'Temporarily unavailable',
  medicationSchedule: [],
  followUpSteps: [],
  unavailable: true
};

function extractJson(raw: string): string {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  return (fenced ? fenced[1] : raw).trim();
}

function getModel() {
  return genAI.getGenerativeModel({
    model: MODEL_NAME,
    generationConfig: {
      responseMimeType: 'application/json',
      temperature: 0.3
    }
  });
}

export async function analyzeSymptoms(symptoms: string): Promise<PreVisitSummary> {
  const prompt = `Analyse these symptoms and return: urgency level (Low / Medium / High), chief complaint, and three suggested questions for the doctor. Symptoms: ${symptoms}`;

  try {
    if (!process.env.GEMINI_API_KEY) throw new Error('GEMINI_API_KEY not configured');

    const model = getModel();
    const result = await model.generateContent([
      {
        text:
          'You are a clinical intake assistant. Respond ONLY with valid JSON matching this exact shape: {"urgency": "Low"|"Medium"|"High", "chiefComplaint": string, "suggestedQuestions": [string, string, string]}. No prose, no markdown.\n\n' +
          prompt
      }
    ]);

    const raw = result.response.text();
    const parsed = JSON.parse(extractJson(raw));

    if (!parsed.urgency || !parsed.chiefComplaint || !Array.isArray(parsed.suggestedQuestions)) {
      throw new Error('Gemini response missing required fields');
    }

    return {
      urgency: parsed.urgency,
      chiefComplaint: parsed.chiefComplaint,
      suggestedQuestions: parsed.suggestedQuestions.slice(0, 3)
    };
  } catch (err) {
    console.error('[gemini.analyzeSymptoms] falling back due to error:', err);
    return FALLBACK_PRE_VISIT;
  }
}

export async function summarizePostVisit(notes: string): Promise<PostVisitSummary> {
  const prompt = `Convert these clinical notes into a patient-friendly summary with medication schedule and follow-up steps: ${notes}`;

  try {
    if (!process.env.GEMINI_API_KEY) throw new Error('GEMINI_API_KEY not configured');

    const model = getModel();
    const result = await model.generateContent([
      {
        text:
          'You are a clinical documentation assistant. Respond ONLY with valid JSON matching this exact shape: {"summary": string, "medicationSchedule": [{"medication": string, "dosage": string, "timing": string}], "followUpSteps": [string]}. No prose, no markdown.\n\n' +
          prompt
      }
    ]);

    const raw = result.response.text();
    const parsed = JSON.parse(extractJson(raw));

    if (!parsed.summary || !Array.isArray(parsed.medicationSchedule) || !Array.isArray(parsed.followUpSteps)) {
      throw new Error('Gemini response missing required fields');
    }

    return {
      summary: parsed.summary,
      medicationSchedule: parsed.medicationSchedule,
      followUpSteps: parsed.followUpSteps
    };
  } catch (err) {
    console.error('[gemini.summarizePostVisit] falling back due to error:', err);
    return FALLBACK_POST_VISIT;
  }
}
