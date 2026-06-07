import fs from 'fs';
import path from 'path';
import { loadEnvConfig } from '@next/env';
import { generateEmbeddings } from '../src/lib/embeddings';
import { getSupabase } from '../src/lib/supabase';

loadEnvConfig(process.cwd());

async function ingestFile(filePath: string) {
  const supabase = getSupabase();
  const fileName = path.basename(filePath);
  console.log(`Processing ${fileName}...`);
  
  const content = fs.readFileSync(filePath, 'utf-8');
  
  // In a real app, you'd want to chunk this content into smaller paragraphs.
  // For simplicity, we embed the whole file as one document.
  const embedding = await generateEmbeddings(content);
  
  const { error } = await supabase
    .from('documents')
    .insert({
      title: fileName.replace('.md', '').toUpperCase(),
      content: content,
      embedding: embedding
    });
    
  if (error) {
    console.error(`Error inserting ${fileName}:`, error);
  } else {
    console.log(`Successfully ingested ${fileName}`);
  }
}

async function main() {
  console.log("Starting ingestion script...");
  const dataDir = path.join(process.cwd(), 'data');
  const files = fs.readdirSync(dataDir).filter(f => f.endsWith('.md'));
  
  for (const file of files) {
    await ingestFile(path.join(dataDir, file));
  }
  
  console.log("Ingestion complete!");
}

main().catch(console.error);
