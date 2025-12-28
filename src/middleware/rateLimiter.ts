import { createMiddleware } from 'hono/factory';
import type { ErrorResponse } from '../types';

interface RateLimitEntry {
    count: number;
    windowStart: number;
}

/**
 * Rate limiter middleware.
 * Limits to 60 requests per minute per username (AC-5).
 */
class RateLimiter {
    private limits: Map<string, RateLimitEntry> = new Map();
    private maxRequests: number = 60;
    private windowMs: number = 60 * 1000; // 1 minute

    isRateLimited(username: string): boolean {
        const now = Date.now();
        const entry = this.limits.get(username);

        if (!entry || now - entry.windowStart > this.windowMs) {
            // Start new window
            this.limits.set(username, { count: 1, windowStart: now });
            return false;
        }

        if (entry.count >= this.maxRequests) {
            return true;
        }

        entry.count++;
        return false;
    }
}

const rateLimiter = new RateLimiter();

export const rateLimiterMiddleware = () => {
    return createMiddleware<{
        Variables: {
            requestId: string;
            username: string;
        };
    }>(async (c, next) => {
        const username = c.get('username');

        if (username && rateLimiter.isRateLimited(username)) {
            const requestId = c.get('requestId');
            const errorResponse: ErrorResponse = {
                error: {
                    code: 'RATE_LIMITED',
                    message: 'Rate limit exceeded. Maximum 60 requests per minute.',
                    requestId,
                },
            };
            return c.json(errorResponse, 429);
        }

        await next();
    });
};
