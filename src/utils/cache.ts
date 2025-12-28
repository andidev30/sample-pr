interface CacheEntry<T> {
    value: T;
    expiresAt: number;
}

/**
 * Simple in-memory cache with TTL support.
 * Default TTL is 30 seconds as per AC-4.
 */
class InMemoryCache {
    private cache: Map<string, CacheEntry<unknown>> = new Map();
    private defaultTtlMs: number = 30 * 1000; // 30 seconds

    get<T>(key: string): T | null {
        const entry = this.cache.get(key);
        if (!entry) {
            return null;
        }
        if (Date.now() > entry.expiresAt) {
            this.cache.delete(key);
            return null;
        }
        return entry.value as T;
    }

    set<T>(key: string, value: T, ttlMs?: number): void {
        const expiresAt = Date.now() + (ttlMs ?? this.defaultTtlMs);
        this.cache.set(key, { value, expiresAt });
    }

    /**
     * Generate cache key for balance requests.
     * Key format: username:accountId
     */
    static balanceKey(username: string, accountId: string): string {
        return `${username}:${accountId}`;
    }
}

export const balanceCache = new InMemoryCache();
