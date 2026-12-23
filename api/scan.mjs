// Courtside stats (api/scan.mjs): reads roster photos (screenshots, printed rosters, handwritten scorebooks) with Claude.
//
// Setup in Vercel: Project > Settings > Environment Variables
//   ANTHROPIC_API_KEY    required. Create one at console.anthropic.com > API keys.
//   SCAN_ALLOWED_EMAILS  optional. Comma-separated Google emails allowed to scan. Leave empty to allow anyone signed in.
//   ANTHROPIC_MODEL      optional. Defaults to claude-sonnet-5-5.
// Then redeploy. Only people signed in to Courtside with Google can use it, and the key never reaches the phone.

const CLIENT_ID = '911328290422-arnnfqqkoff0vb820bv20ra65jhdh42m.apps.googleusercontent.com';
const MAX_IMAGES = 3;
const MAX_BASE64 = 4 * 1024 * 1024; // all photos together; Vercel caps request bodies at about 4.5 MB

const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

const clean = (s) => String(s || '').replace(/["\r\n]/g, '').slice(0, 60);

// Same instructions as scanPrompt() in index.html
function prompt(n, team, opp) {
  return `You are reading youth basketball rosters from ${n > 1 ? n + ' photos' : 'a photo'}. ${n > 1 ? 'They' : 'It'} may be a screenshot from a team app or league site, a printed roster, or a handwritten scorebook page.
A scorebook page usually has a Home section and a Visitor section. Each player row has a jersey number and a player name, then boxes for fouls (P1-P5 or X marks), points by period and running-score tally marks. Ignore everything except jersey numbers and names. Ignore coaches, scorekeepers and officials.
Read handwriting carefully. Names may be first names, last names or both, and may be abbreviated: write what is there, and only correct an obvious slip in a common name. Jersey numbers are 0 to 99 and may be 00; do not mistake tally marks or foul marks for numbers. If several photos show the same team, merge them without duplicates.
Set "unsure": true for any player whose number or name is hard to read.
The team using this app is called "${clean(team)}" and the other team is "${clean(opp)}"; these names may not appear in the photo.
Reply with JSON only: {"teams":[{"label":"Home, Visitor, the team name as written, or Team","players":[{"number":"12","name":"Maya Smith","unsure":false}]}],"note":""}
If you find no roster, reply {"teams":[],"note":"a short reason"}.`;
}

// Pulls the JSON object out of the reply, even if it is wrapped in a code block
function parseReply(text) {
  const a = text.indexOf('{'), b = text.lastIndexOf('}');
  if (a < 0 || b <= a) return null;
  try { return JSON.parse(text.slice(a, b + 1)); } catch (e) { return null; }
}

export default {
  async fetch(request) {
    if (request.method !== 'POST') return json({ ok: false, error: 'Use POST.' }, 405);
    const key = process.env.ANTHROPIC_API_KEY;
    if (!key) return json({ ok: false, code: 'not_configured', error: 'Photo reading is not set up on this site yet.' }, 503);

    // Only Courtside users signed in with Google
    const token = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
    if (!token) return json({ ok: false, code: 'signin', error: 'Sign in with Google first.' }, 401);
    let info = null;
    try {
      const r = await fetch('https://oauth2.googleapis.com/tokeninfo?access_token=' + encodeURIComponent(token));
      if (r.ok) info = await r.json();
    } catch (e) { info = null; }
    if (!info || (info.aud !== CLIENT_ID && info.azp !== CLIENT_ID)) return json({ ok: false, code: 'signin', error: 'Sign in with Google again.' }, 401);
    const allowed = (process.env.SCAN_ALLOWED_EMAILS || '').split(',').map((x) => x.trim().toLowerCase()).filter(Boolean);
    if (allowed.length && !allowed.includes(String(info.email || '').toLowerCase()))
      return json({ ok: false, code: 'not_allowed', error: 'Photo reading is limited to invited families on this site.' }, 403);

    let body;
    try { body = await request.json(); } catch (e) { return json({ ok: false, error: 'Bad request.' }, 400); }
    const images = (Array.isArray(body.images) ? body.images : []).slice(0, MAX_IMAGES)
      .filter((i) => i && typeof i.data === 'string' && /^image\/(jpeg|png|webp)$/.test(i.type || ''));
    if (!images.length) return json({ ok: false, error: 'No photo was sent.' }, 400);
    if (images.reduce((n, i) => n + i.data.length, 0) > MAX_BASE64) return json({ ok: false, error: 'Those photos are too large. Try fewer photos.' }, 413);

    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({
        model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5',
        max_tokens: 2000,
        messages: [{
          role: 'user',
          content: [
            ...images.map((i) => ({ type: 'image', source: { type: 'base64', media_type: i.type, data: i.data } })),
            { type: 'text', text: prompt(images.length, body.team, body.opp) },
          ],
        }],
      }),
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => '');
      console.error('Anthropic error', res.status, detail.slice(0, 500));
      return json({ ok: false, error: res.status === 429 ? 'The photo reader is busy. Try again in a minute.' : 'The photo reader had a problem (' + res.status + ').' }, 502);
    }
    const out = await res.json();
    const text = (out.content || []).filter((c) => c.type === 'text').map((c) => c.text).join('');
    const result = parseReply(text);
    if (!result) return json({ ok: false, error: 'The photo reader gave an answer Courtside could not use. Try again.' }, 502);
    return json({ ok: true, result });
  },
};
