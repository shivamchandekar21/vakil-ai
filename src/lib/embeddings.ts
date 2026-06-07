import { google } from '@ai-sdk/google';
import { embed } from 'ai';

export async function generateEmbeddings(text: string): Promise<number[]> {
  const model = google.textEmbeddingModel('gemini-embedding-001');
  
  const { embedding } = await embed({
    model,
    value: text,
  });
  
  return embedding;
}
