import { NextResponse } from 'next/server';

export async function POST() {
  // TODO: Trigger embedding generation for given text
  return NextResponse.json({ success: true, embeddings: [] });
}
