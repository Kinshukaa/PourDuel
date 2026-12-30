import { db } from 'hatchable';
export const access = 'user';
export const methods = ['GET', 'POST'];
const avatars = new Set(['comet','crown','flame','bolt','moon','star','fox','tiger']);
export default async function (req, res) {
  const user = req.user;
  if (req.method === 'GET') {
    const r = await db.query('SELECT display_name, avatar_key FROM player_profiles WHERE user_id = $1', [user.id]);
    return res.json({ profile: r.rows[0] || null, user: { name: user.name || null } });
  }
  const displayName = String(req.body?.displayName || '').trim().replace(/\s+/g, ' ');
  const avatarKey = String(req.body?.avatarKey || 'comet');
  if (displayName.length < 2 || displayName.length > 18 || !/^[\p{L}\p{N}_ -]+$/u.test(displayName)) {
    return res.status(400).json({ error: 'Choose a display name of 2–18 letters, numbers, spaces, _ or -.' });
  }
  if (!avatars.has(avatarKey)) return res.status(400).json({ error: 'Choose one of the available avatars.' });
  const key = displayName.toLocaleLowerCase();
  try {
    await db.query('INSERT INTO player_profiles (user_id, display_name, display_name_key, avatar_key) VALUES ($1,$2,$3,$4) ON CONFLICT (user_id) DO UPDATE SET display_name=EXCLUDED.display_name, display_name_key=EXCLUDED.display_name_key, avatar_key=EXCLUDED.avatar_key, updated_at=now()', [user.id, displayName, key, avatarKey]);
    return res.json({ ok: true, profile: { display_name: displayName, avatar_key: avatarKey } });
  } catch (e) {
    if (String(e.message || '').includes('display_name_key')) return res.status(409).json({ error: 'That display name is already taken. Try another.' });
    throw e;
  }
}