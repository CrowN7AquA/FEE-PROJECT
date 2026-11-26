export async function api(path, options = {}) { const { body, ...rest } = options; const r = await fetch('/api' + path, { credentials: 'same-origin', ...rest, headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...rest.headers }, body: body === undefined ? undefined : JSON.stringify(body) }); let data; try {
    data = await r.json();
}
catch {
    throw Error('Backend unavailable. Start the NOWLINE API server.');
} if (!r.ok)
    throw Error(data.error || 'Request failed.'); return data; }
