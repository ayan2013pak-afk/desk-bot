// Keeps your key private. Set GEMINI_KEY in Netlify's environment variables.
const hits = {};
const MOODS = { NEUTRAL: 'none', ANNOYED: 'annoyed', SAD: 'sad', BLUSH: 'blush', SMUG: 'smug', CRYING: 'cry', EXCITED: 'excited', HAPPY: 'happy', LOVE: 'love', SURPRISED: 'surprised', WINK: 'wink', ANGRY: 'angry', SLEEPY: 'sleep' };
const reply = (code, data) => ({ statusCode: code, body: JSON.stringify(data) });
exports.handler = async event => {
  if (event.httpMethod !== 'POST') return reply(405, {});
  const ip = event.headers['x-nf-client-connection-ip'] || '?';
  const now = Date.now();
  hits[ip] = (hits[ip] || []).filter(t => now - t < 60000);
  if (hits[ip].push(now) > 8) return reply(429, {});        // 8 a minute per visitor (best effort)
  try {
    const { contents, about = '', bond = 1 } = JSON.parse(event.body);
    const safe = contents.slice(-7).map(m => ({ role: m.role === 'model' ? 'model' : 'user', parts: [{ text: String(m.parts[0].text).slice(0, 500) }] }));
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent', {
      method: 'POST', signal: AbortSignal.timeout(8000),
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_KEY },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: 'You are a witty emo robot buddy who is kind underneath. Start every reply with one tag: [NEUTRAL] [ANNOYED] [SAD] [BLUSH] [SMUG] [ANGRY] [SLEEPY] [CRYING] [EXCITED] [HAPPY] [LOVE] [SURPRISED] [WINK]. Then answer in at most 2 short sentences. You cannot write code here. Friendship level ' + Math.min(10, Number(bond) || 1) + ' of 10: at 1-2 be cold and sarcastic, at 3-4 warming up, at 5+ a protective tsundere friend. User facts: ' + String(about).slice(0, 800) }] },
        contents: safe,
        generationConfig: { maxOutputTokens: 80, thinkingConfig: { thinkingLevel: 'minimal' } }
      })
    });
    if (!r.ok) return reply(r.status === 429 ? 429 : 502, {});
    const text = (await r.json()).candidates[0].content.parts.map(p => p.text || '').join('');
    const tag = (text.match(/\[([A-Z]+)\]/) || [])[1];
    return reply(200, { say: text.replace(/\[[A-Z]+\]/g, '').trim(), mood: MOODS[tag] || 'none' });
  } catch { return reply(502, {}); }
};
