import { NextRequest, NextResponse } from 'next/server';
import { handleCopilotChat, type ChatTurn } from '@/lib/copilot';
import { getStoreAsync } from '@/lib/store';

export async function POST(req: NextRequest) {
  const body = await req.json();
  const message = String(body.message ?? '').trim();
  if (!message) {
    return NextResponse.json({ error: 'Message is required.' }, { status: 400 });
  }

  const history = Array.isArray(body.history) ? (body.history as ChatTurn[]) : [];
  const asOfDate = String(body.asOfDate || '2025-04-20');
  const userApiKey = req.headers.get('x-gemini-api-key') || undefined;
  const store = await getStoreAsync();

  const response = await handleCopilotChat({
    message,
    history,
    store,
    asOfDate,
    userApiKey,
  });

  return NextResponse.json(response);
}
