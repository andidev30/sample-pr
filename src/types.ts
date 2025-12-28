export interface BalanceResponse {
    accountId: string;
    availableBalance: number;
    currency: 'IDR';
    asOf: string;
    source: 'MBANKING_PARTNER' | 'CACHE';
}

export interface ErrorResponse {
    error: {
        code: 'VALIDATION_ERROR' | 'UNAUTHORIZED' | 'RATE_LIMITED' | 'INTERNAL_ERROR';
        message: string;
        requestId: string;
    };
}
