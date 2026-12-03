export async function api(path, options = {}) {
    let response;
    try {
        response = await fetch('/api' + path, {
            ...options,
            credentials: 'same-origin',
            headers: {
                ...(options.body ? { 'Content-Type': 'application/json' } : {}),
                ...options.headers
            }
        });
    } catch (error) {
        if (error.name === 'AbortError') throw error;
        throw Object.assign(new Error('Unable to connect to VeriLens. Check your connection and try again.'), { code: 'NETWORK_ERROR' });
    }
    const payload = await response.json().catch(() => null);
    if (!response.ok || !payload?.success) {
        const code = payload?.error?.code;
        const message = code === 'BUDGET_EXCEEDED' ? 'The daily investigation allowance has been reached.'
            : code === 'RATE_LIMIT' ? 'Too many requests. Please try again later.'
            : response.status === 503 ? 'The backend is temporarily unavailable. Please try again later.'
            : payload?.error?.message || `Request failed (${response.status})`;
        throw Object.assign(new Error(message), { status: response.status, code });
    }
    return payload.data;
}

export const post = (path, body) => api(path, { method: 'POST', body: JSON.stringify(body ?? {}) });
