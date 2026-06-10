import { fetchEvent } from '@/lib/api';
import RetryButton from '@/components/RetryButton';

export default async function EventDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const event = await fetchEvent(id);
  const { delivery } = event;

  return (
    <div>
      <h1>Event Details</h1>
      <div>
        <p><strong>ID:</strong> {event.id}</p>
        <p><strong>Source ID:</strong> {event.sourceId}</p>
        <p><strong>Received At:</strong> {new Date(event.receivedAt).toLocaleString()}</p>
        <p><strong>Delivery Status:</strong> {delivery.status}</p>
        {delivery.lastError && <p><strong>Last Error:</strong> {delivery.lastError}</p>}
        <RetryButton eventId={event.id} currentStatus={delivery.status} />
      </div>

      <hr />

      <h2>Headers</h2>
      <pre>{JSON.stringify(event.headers, null, 2)}</pre>

      <h2>Body</h2>
      <pre>{JSON.stringify(event.body, null, 2)}</pre>

      <h2>Delivery Attempts</h2>
      <table border={1} cellPadding="8" cellSpacing="0">
        <thead>
          <tr>
            <th>Attempt #</th>
            <th>Time</th>
            <th>Status Code</th>
            <th>Error</th>
          </tr>
        </thead>
        <tbody>
          {delivery.attempts.map((attempt: any, idx: number) => (
            <tr key={idx}>
              <td>{idx + 1}</td>
              <td>{new Date(attempt.at).toLocaleString()}</td>
              <td>{attempt.statusCode ?? 'N/A'}</td>
              <td>{attempt.error ?? '-'}</td>
             </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}