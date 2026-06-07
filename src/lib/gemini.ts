import { GoogleGenerativeAI } from '@google/generative-ai';

let genAI: GoogleGenerativeAI | null = null;

export function hasGeminiConfig() {
  return Boolean(process.env.GEMINI_API_KEY);
}

export function getGenAI() {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    throw new Error(
      'Gemini is not configured. Add GEMINI_API_KEY to .env.local.'
    );
  }

  genAI ??= new GoogleGenerativeAI(apiKey);
  return genAI;
}
