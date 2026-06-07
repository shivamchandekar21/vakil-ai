import { streamText } from 'ai';
import { google } from '@ai-sdk/google';
import { generateEmbeddings } from '@/lib/embeddings';
import { getSupabase } from '@/lib/supabase';

type IncomingMessage = {
  content?: string;
  parts?: Array<{
    type: string;
    text?: string;
  }>;
};

type AskRequestBody = {
  messages?: IncomingMessage[];
  prompt?: string;
};

type LegalSection = {
  act_short: string;
  section_number: string;
  title: string;
  full_text: string;
  similarity?: number;
};

function getMessageText(message: IncomingMessage | undefined) {
  if (!message) {
    return '';
  }

  if (typeof message.content === 'string') {
    return message.content;
  }

  return (
    message.parts
      ?.filter((part) => part.type === 'text' && typeof part.text === 'string')
      .map((part) => part.text)
      .join('') ?? ''
  );
}

/**
 * Build a plain-text fallback answer from the retrieved legal sections
 * when the Gemini LLM is unavailable.
 */
function buildFallbackResponse(
  query: string,
  documents: LegalSection[] | null
): string {
  if (!documents || documents.length === 0) {
    return (
      `⚠️ The AI model is temporarily unavailable and no closely matching legal sections were found for your query.\n\n` +
      `Please try again in a few moments, or rephrase your question.`
    );
  }

  const header =
    `📋 **AI model is temporarily busy** — here are the most relevant legal sections from our database for your query:\n\n` +
    `---\n\n`;

  const sections = documents
    .map((doc, i) => {
      const similarity = doc.similarity
        ? ` (${Math.round(doc.similarity * 100)}% match)`
        : '';
      return (
        `### ${i + 1}. ${doc.act_short} — Section ${doc.section_number}: ${doc.title}${similarity}\n\n` +
        `${doc.full_text}\n`
      );
    })
    .join('\n---\n\n');

  const footer =
    `\n---\n\n` +
    `> 💡 *These results are directly from the legal database. ` +
    `For a more detailed, AI-interpreted answer, please try again shortly when the model is back online.*`;

  return header + sections + footer;
}

export async function POST(req: Request) {
  let retrievedDocuments: LegalSection[] | null = null;
  let lastMessage = '';

  try {
    const body = (await req.json()) as AskRequestBody;
    lastMessage =
      body.prompt ?? getMessageText(body.messages?.[body.messages.length - 1]);

    if (!lastMessage.trim()) {
      return new Response(JSON.stringify({ error: 'Message is required.' }), {
        status: 400,
      });
    }

    // 1. Generate Embedding for the user's query
    const queryEmbedding = await generateEmbeddings(lastMessage);

    // 2. Search Supabase using the exact function from your schema
    const supabase = getSupabase();
    const { data: documents, error } = await supabase.rpc('search_sections', {
      query_embedding: queryEmbedding,
      filter_area: null,
      match_count: 5,
    });

    if (error) {
      console.error('Supabase error:', error);
      throw new Error(`Supabase search failed: ${error.message}`);
    }

    // Keep a reference so we can use it in the fallback
    retrievedDocuments = documents as LegalSection[] | null;

    // 3. Construct Context from the retrieved sections
    const contextText =
      retrievedDocuments
        ?.map(
          (doc) =>
            `[${doc.act_short} - Section ${doc.section_number}]: ${doc.title}\n${doc.full_text}`
        )
        .join('\n\n') || 'No highly relevant context found in the database.';

    // 4. Construct Prompt
    const prompt = `You are Vakil AI, a highly knowledgeable Indian legal assistant.
Use the following retrieved legal context to answer the user's question. 
Always cite the Act and Section number when providing legal information. 

CONTEXT:
${contextText}

USER QUESTION:
${lastMessage}

ANSWER:`;

    // 5. Generate stream from Gemini with enhanced retry config
    const result = streamText({
      model: google('gemini-2.5-flash'),
      prompt: prompt,
      maxRetries: 5,
    });

    // 6. Return standard text stream response
    return result.toTextStreamResponse();
  } catch (error: unknown) {
    console.error('Ask API Route Error:', error);

    // Check for API overload / rate-limit / retry exhaustion errors
    const errorObj = error as {
      reason?: string;
      lastError?: { statusCode?: number };
    };
    const isOverloaded =
      errorObj?.reason === 'maxRetriesExceeded' ||
      errorObj?.lastError?.statusCode === 503 ||
      (error instanceof Error && error.message?.includes('high demand'));

    // ── FALLBACK: Serve raw database results when Gemini is unavailable ──
    if (isOverloaded && retrievedDocuments && retrievedDocuments.length > 0) {
      const fallbackText = buildFallbackResponse(lastMessage, retrievedDocuments);

      // Return as a plain text stream so the ChatUI renders it exactly like
      // a normal AI response (no special handling needed on the frontend)
      return new Response(fallbackText, {
        status: 200,
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
        },
      });
    }

    // If overloaded but no DB results, return the friendly error
    if (isOverloaded) {
      const fallbackText = buildFallbackResponse(lastMessage, null);
      return new Response(fallbackText, {
        status: 200,
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
        },
      });
    }

    const message =
      error instanceof Error ? error.message : 'Unknown ask route error.';

    return new Response(JSON.stringify({ error: message }), { status: 500 });
  }
}
