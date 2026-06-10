const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4002';

export async function fetchEvents(filters: {
  sourceId?: string;
  status?: string;
  page?: number;
  limit?: number;
}) {
  const params = new URLSearchParams();
  if (filters.sourceId) params.append('sourceId', filters.sourceId);
  if (filters.status) params.append('status', filters.status);
  if (filters.page) params.append('page', String(filters.page));
  if (filters.limit) params.append('limit', String(filters.limit));
  
  const res = await fetch(`${API_BASE}/api/events?${params.toString()}`);
  if (!res.ok) throw new Error('Failed to fetch events');
  return res.json();
}

export async function fetchEvent(id: string) {
  const res = await fetch(`${API_BASE}/api/events/${id}`);
  console.log(`${API_BASE}/api/events/${id}`);
  if (!res.ok) throw new Error('Failed to fetch event');
  return res.json();
}

export async function retryEvent(id: string) {
  const res = await fetch(`${API_BASE}/api/events/${id}/retry`, {
    method: 'POST',
  });
  if (!res.ok) throw new Error('Failed to retry');
  return res.json();
}