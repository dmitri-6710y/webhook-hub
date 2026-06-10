export class IdempotencyStore {
    private store = new Map<string, { eventId: string; sourceId: string; createdAt: number }>();
    private ttlMs = 24 * 60 * 60 * 1000;

    get(key: string, sourceId: string): string | undefined {
        const entry = this.store.get(key);
        if (!entry) return undefined;
        if (entry.sourceId !== sourceId) return undefined;
        if (Date.now() - entry.createdAt > this.ttlMs) {
            this.store.delete(key);
            return undefined;
        }
        return entry.eventId;
    }

    set(key: string, sourceId: string, eventId: string): void {
        this.store.set(key, { eventId, sourceId, createdAt: Date.now() });
    }
}