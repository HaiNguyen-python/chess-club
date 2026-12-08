// Calls to the "game-club" Edge Function of HaiEduTech: leaderboards, profile, stars and rated games.
import { DB, account } from '../account.js';

export async function api(action, body = {}) {
  const token = account.signedIn() ? await account.accessToken() : null;
  const res = await fetch(`${DB.url}/functions/v1/game-club`, {
    method: 'POST',
    headers: { apikey: DB.key, Authorization: `Bearer ${token || DB.key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, ...body }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok && res.status !== 202) { const e = new Error(data.error || `HTTP ${res.status}`); e.status = res.status; e.code = data.error; throw e; }
  return { status: res.status, ...data };
}
