import { fetchEvents } from '@/lib/api';
import Link from 'next/link';

type SearchParams = {
  sourceId?: string;
  status?: string;
  page?: string;
  limit?: string;
};

export default async function EventsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const resolved = await searchParams;
  const page = parseInt(resolved.page || '1');
  const limit = parseInt(resolved.limit || '20');
  const sourceId = resolved.sourceId;
  const status = resolved.status;

  const data = await fetchEvents({ sourceId, status, page, limit });
  const { items, total, page: currentPage, limit: currentLimit } = data;
  const totalPages = Math.ceil(total / currentLimit);
  const statuses = ['', 'received', 'pending', 'delivered', 'failed'];

  return (
    <div>
      <h1>Webhook Events</h1>
      
      <form>
        <input
          type="text"
          name="sourceId"
          defaultValue={sourceId || ''}
          placeholder="Source ID"
        />
        <select name="status" defaultValue={status || ''}>
          {statuses.map(s => (
            <option key={s || 'all'} value={s}>
              {s || 'All statuses'}
            </option>
          ))}
        </select>
        <button type="submit">Filter</button>
      </form>

      <hr />

      <table border={1} cellPadding="8" cellSpacing="0">
        <thead>
          <tr>
            <th>Event ID</th>
            <th>Source ID</th>
            <th>Received At</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {items.map((event: any) => (
            <tr key={event.id}>
              <td>{event.id}</td>
              <td>{event.sourceId}</td>
              <td>{new Date(event.receivedAt).toLocaleString()}</td>
              <td>{event.delivery.status}</td>
              <td>
                <Link href={`/events/${event.id}`}>Details</Link>
               </td>
             </tr>
          ))}
        </tbody>
      </table>

      <div>
        <div>
          Page {currentPage} of {totalPages} (Total: {total} events)
        </div>
        <div>
          {currentPage > 1 && (
            <Link
              href={`?page=${currentPage-1}&sourceId=${sourceId || ''}&status=${status || ''}&limit=${currentLimit}`}
            >
              Previous
            </Link>
          )}
          {currentPage < totalPages && (
            <Link
              href={`?page=${currentPage+1}&sourceId=${sourceId || ''}&status=${status || ''}&limit=${currentLimit}`}
            >
              Next
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}