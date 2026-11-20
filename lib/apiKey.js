// The user's own Anthropic API key, entered on the My Account page.
// Saved only in this browser (localStorage) and sent to our /api routes in a
// request header; the server uses it for that request and never stores it.

const STORAGE_KEY = 'studybuddy_anthropic_api_key'
export const API_KEY_HEADER = 'x-anthropic-key'

export function getApiKey() {
  try {
    return localStorage.getItem(STORAGE_KEY) || ''
  } catch {
    return ''
  }
}

export function setApiKey(key) {
  try {
    if (key) localStorage.setItem(STORAGE_KEY, key)
    else localStorage.removeItem(STORAGE_KEY)
  } catch {}
}

export function maskApiKey(key) {
  return key ? `${key.slice(0, 10)}••••••••${key.slice(-4)}` : 'Not set'
}

/** Headers to add to a fetch() call so the server can use the user's key. */
export function apiKeyHeaders() {
  const key = getApiKey()
  return key ? { [API_KEY_HEADER]: key } : {}
}

/** Server side: the key from the request header, falling back to the server's .env key. */
export function resolveApiKey(request) {
  return request.headers.get(API_KEY_HEADER)?.trim() || process.env.ANTHROPIC_API_KEY || ''
}
