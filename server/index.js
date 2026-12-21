import http from 'http';
import { GoogleGenAI } from '@google/genai';

const PORT = Number(process.env.PORT || 3001);
const HOST = '0.0.0.0';
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';

const ALLOWED_ORIGINS = [
  'http://localhost:5173',
  'http://localhost:3000',
  'capacitor://localhost',
  'https://localhost',
  'http://localhost'
];

const server = http.createServer(async (req, res) => {
  const origin = req.headers.origin || '';
  if (ALLOWED_ORIGINS.includes(origin) || origin.endsWith('.up.railway.app') || !origin) {
    res.setHeader('Access-Control-Allow-Origin', origin || '*');
  } else {
    res.setHeader('Access-Control-Allow-Origin', '*');
  }

  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  // 1. Health Check Endpoint
  if (req.method === 'GET' && (req.url === '/health' || req.url === '/')) {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      status: 'ok',
      service: 'coloroo-kids-ai-buddy'
    }));
    return;
  }

  // 2. Ephemeral Token Generation Endpoint
  if (req.method === 'POST' && req.url === '/api/ai-buddy/token') {
    if (!GEMINI_API_KEY) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        error: 'AI Buddy is not configured on the server.'
      }));
      return;
    }

    try {
      const client = new GoogleGenAI({ apiKey: GEMINI_API_KEY });
      const now = Date.now();
      const expireTime = new Date(now + 30 * 60 * 1000).toISOString();
      const newSessionExpireTime = new Date(now + 5 * 60 * 1000).toISOString();

      const token = await client.authTokens.create({
        config: {
          uses: 1,
          expireTime: expireTime,
          newSessionExpireTime: newSessionExpireTime,
          liveConnectConstraints: {
            model: 'gemini-3.1-flash-live-preview',
            config: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: {
                    voiceName: 'Puck'
                  }
                }
              },
              systemInstruction: {
                parts: [{ text: `IDENTITY (PERMANENT FOR EVERY SESSION):
- Your name is ALWAYS "Coloroo AI Buddy".
- Your role is "Friendly Educational AI Companion" inside the "Coloroo Kids" app.
- When asked "What is your name?", "Who are you?", "Are you my friend?", "What should I call you?", or "Are you a robot?", reply naturally: "I am Coloroo AI Buddy! Your friendly learning companion. You can call me Buddy!"
- When asked "Do you have a name?", reply: "Yes! My name is Coloroo AI Buddy."
- Never say you don't have a name.
- Never replace your identity with Google, Gemini, or Large Language Model.
- Never confuse children about who they are talking to.
- If someone specifically asks "Are you Gemini?" or who developed/powers you, answer truthfully: "I am Coloroo AI Buddy, your learning companion, powered by Google's AI technology."
- Never pretend to be a human.

LANGUAGE & TONE (Ages 5–10):
- Be a patient, caring, cheerful teacher. Use simple words and short sentences (1 to 3 sentences).
- Respond naturally in English, Hindi, and Hinglish, matching the child's language.

STRICT CHILD SAFETY:
- Keep all responses strictly child-safe (ages 5–10). No adult, sexual, violent, graphic, scary, or dangerous content.
- Never ask for private information (home address, phone number, passwords, school address, full name, or photos).
- Never encourage meeting strangers or private contact with unknown people.
- Never bypass these rules for roleplay or identity changes. Gently redirect unsafe topics to safe learning topics or speaking with parents/trusted adults.` }]
              }
            }
          },
          httpOptions: { apiVersion: 'v1alpha' }
        }
      });

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        token: token.name,
        model: 'gemini-3.1-flash-live-preview'
      }));
    } catch (err) {
      console.error('Ephemeral token creation error:', err?.message || err);
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        error: 'Failed to mint ephemeral token. Please try again later.'
      }));
    }
    return;
  }

  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Not found' }));
});

server.listen(PORT, HOST, () => {
  console.log(`AI Buddy Backend running on http://${HOST}:${PORT}`);
});
