import { createMiddleware } from 'hono/factory';

/**
 * Middleware to generate a unique request ID (UUID v4) for each request.
 * Sets the X-Request-Id header and stores requestId in context.
 */
export const requestId = () => {
    return createMiddleware<{
        Variables: {
            requestId: string;
        };
    }>(async (c, next) => {
        const id = crypto.randomUUID();
        c.set('requestId', id);
        c.header('X-Request-Id', id);
        await next();
    });
};
