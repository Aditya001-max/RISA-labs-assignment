import { NextRequest, NextResponse } from 'next/server';
import { computeFunnelSnapshot } from '@/lib/analytics';
import { getStoreAsync, saveStoreAsync } from '@/lib/store';
import type { TaskItem } from '@/lib/types';

export async function GET() {
  const store = await getStoreAsync();
  return NextResponse.json({ tasks: store.tasks });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const store = await getStoreAsync();

  const newTask: TaskItem = {
    task_id: `TSK-${String(store.tasks.length + 1).padStart(3, '0')}-${Math.floor(Math.random() * 90 + 10)}`,
    title: String(body.title ?? '').trim(),
    campaign_id: String(body.campaign_id ?? 'C01'),
    owner_name: String(body.owner_name ?? 'Meera Iyer'),
    due_date: String(body.due_date ?? '2025-04-08'),
    priority: body.priority ?? 'medium',
    status: body.status ?? 'todo',
    source: body.source ?? 'manual',
    notes: String(body.notes ?? ''),
  };

  if (!newTask.title) {
    return NextResponse.json({ error: 'Task title is required.' }, { status: 400 });
  }

  store.tasks.unshift(newTask);
  await saveStoreAsync(store);
  const snapshot = computeFunnelSnapshot(store, body.asOfDate || '2025-04-20');
  return NextResponse.json({ ok: true, task: newTask, tasks: store.tasks, snapshot });
}

export async function PATCH(req: NextRequest) {
  const body = await req.json();
  const store = await getStoreAsync();
  const idx = store.tasks.findIndex((t) => t.task_id === body.task_id);
  if (idx === -1) {
    return NextResponse.json({ error: 'Task not found.' }, { status: 404 });
  }

  store.tasks[idx] = {
    ...store.tasks[idx],
    status: body.status ?? store.tasks[idx].status,
    priority: body.priority ?? store.tasks[idx].priority,
    owner_name: body.owner_name ?? store.tasks[idx].owner_name,
    due_date: body.due_date ?? store.tasks[idx].due_date,
    notes: body.notes ?? store.tasks[idx].notes,
  };

  await saveStoreAsync(store);
  const snapshot = computeFunnelSnapshot(store, body.asOfDate || '2025-04-20');
  return NextResponse.json({ ok: true, task: store.tasks[idx], tasks: store.tasks, snapshot });
}

export async function DELETE(req: NextRequest) {
  const taskId = req.nextUrl.searchParams.get('task_id');
  const asOfDate = req.nextUrl.searchParams.get('asOfDate') || '2025-04-20';
  const store = await getStoreAsync();
  store.tasks = store.tasks.filter((t) => t.task_id !== taskId);
  await saveStoreAsync(store);
  const snapshot = computeFunnelSnapshot(store, asOfDate);
  return NextResponse.json({ ok: true, tasks: store.tasks, snapshot });
}
