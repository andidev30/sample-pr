import { Hono } from 'hono';
import { basicAuth } from 'hono/basic-auth';
import { requestId } from './middleware/requestId';
import { rateLimiterMiddleware } from './middleware/rateLimiter';
import { balanceCache } from './utils/cache';
import type { BalanceResponse, ErrorResponse } from './types';

// Extend Hono context variables type
type Variables = {
  requestId: string;
  username: string;
};

const app = new Hono<{ Variables: Variables }>();

// Apply requestId middleware globally
app.use('*', requestId());

app.get('/', (c) => {
  return c.text('Hello Hono!');
});

// Health check endpoint
app.get('/health', (c) => {
  return c.text('ok');
});

// Auth endpoint with basic auth middleware
app.use(
  '/auth/*',
  basicAuth({
    username: 'admin',
    password: 'password',
  })
);

app.get('/auth', (c) => {
  return c.text('ok');
});

// ============================================
// mBanking Balance API
// ============================================

// Basic Auth middleware for mBanking API with custom error response
app.use(
  '/api/mbanking/*',
  basicAuth({
    username: 'mbanking',
    password: 'secret123',
    invalidUserMessage: (c) => {
      const requestId = c.get('requestId');
      const errorResponse: ErrorResponse = {
        error: {
          code: 'UNAUTHORIZED',
          message: 'Invalid or missing authentication credentials.',
          requestId,
        },
      };
      return errorResponse;
    },
  })
);

// Store username in context after successful auth
app.use('/api/mbanking/*', async (c, next) => {
  // Username is validated by basicAuth middleware above
  c.set('username', 'mbanking');
  await next();
});

// Apply rate limiter to mBanking API
app.use('/api/mbanking/*', rateLimiterMiddleware());

// GET /api/mbanking/balance
app.get('/api/mbanking/balance', (c) => {
  const requestId = c.get('requestId');
  const username = c.get('username');
  const accountId = c.req.query('accountId');

  // AC-1: Validation - accountId is required
  if (!accountId || accountId.trim() === '') {
    const errorResponse: ErrorResponse = {
      error: {
        code: 'VALIDATION_ERROR',
        message: 'accountId query parameter is required.',
        requestId,
      },
    };
    return c.json(errorResponse, 400);
  }

  // AC-3: Safe logging (no credentials)
  const startTime = Date.now();

  // AC-4: Check cache
  const cacheKey = `${username}:${accountId}`;
  const cached = balanceCache.get<BalanceResponse>(cacheKey);

  if (cached) {
    // Log without credentials (AC-3)
    console.log(
      JSON.stringify({
        requestId,
        accountId,
        success: true,
        durationMs: Date.now() - startTime,
        cacheHit: true,
      })
    );
    return c.json({ ...cached, source: 'CACHE' as const });
  }

  // AC-7: Data correctness - mock response from partner
  const balanceResponse: BalanceResponse = {
    accountId,
    availableBalance: Math.floor(Math.random() * 10000000), // Mock balance
    currency: 'IDR',
    asOf: new Date().toISOString(),
    source: 'MBANKING_PARTNER',
  };

  // Cache the response (AC-4)
  balanceCache.set(cacheKey, balanceResponse);

  // Log without credentials (AC-3)
  console.log(
    JSON.stringify({
      requestId,
      accountId,
      success: true,
      durationMs: Date.now() - startTime,
      cacheHit: false,
    })
  );

  return c.json(balanceResponse);
});

export default app;

