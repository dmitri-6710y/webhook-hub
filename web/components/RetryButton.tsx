'use client';

import { useState } from 'react';
import { retryEvent } from '@/lib/api';
import { useRouter } from 'next/navigation';

export default function RetryButton({ eventId, currentStatus }: { eventId: string; currentStatus: string }) {
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleRetry = async () => {
    if (loading) return;
    setLoading(true);
    try {
      await retryEvent(eventId);
      router.refresh();
    } catch (err) {
      alert('Retry failed');
    } finally {
      setLoading(false);
    }
  };

  if (currentStatus === 'delivered') {
    return <span>Already delivered</span>;
  }

  return (
    <button onClick={handleRetry} disabled={loading}>
      {loading ? 'Retrying...' : 'Retry Delivery'}
    </button>
  );
}