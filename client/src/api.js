// Small fetch() wrapper: sends and receives JSON, throws an Error with the server's message
async function request(url, { method = 'GET', body } = {}) {
  const res = await fetch(url, {
    method,
    credentials: 'same-origin',
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : {},
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try { data = await res.json(); } catch { /* empty body */ }
  if (!res.ok) {
    const err = new Error(data?.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  get: (url) => request(url),
  post: (url, body = {}) => request(url, { method: 'POST', body }),
  put: (url, body = {}) => request(url, { method: 'PUT', body }),
  del: (url) => request(url, { method: 'DELETE' }),
};
