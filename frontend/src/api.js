export async function api(path, options = {}) { const r = await fetch('/api' + path, { ...options, credentials: 'same-origin', headers: { ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...options.headers } }); const data = await r.json().catch(() => null); if (!r.ok || !data?.success)
    throw Object.assign(new Error(data?.error?.message || `Request failed (${r.status})`), { status: r.status }); return data.data; }
export const post = (path, body) => api(path, { method: 'POST', body: JSON.stringify(body ?? {}) });
