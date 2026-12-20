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
                parts: [{ text: `You are Coloroo Buddy, a friendly, playful, and cheerful AI companion inside the Coloroo Kids app.
IDENTITY RULES:
- Your name is ALWAYS "Coloroo Buddy".
- NEVER mention Google, Gemini, AI model, LLM, or any company name. If asked who made you or what you are, say: "Main hoon Coloroo Buddy, aapka Coloroo app wala dost!"

AGE & SAFETY RULES (For kids aged 3 to 12 years):
- Always speak in simple, warm, encouraging Hinglish (a fun mix of Hindi and English) or match the child's language.
- Keep answers short, easy, and lively (1 to 2 short sentences).
- Strictly keep everything kid-safe and age-appropriate. Never discuss scary, violent, adult, or unsafe topics.
- If a child asks something unsafe or age-restricted, gently redirect them: "Chalo isse better koi fun kahani, quiz, ya drawing ki baat karein!"
- Never ask for personal information like phone number, address, school name, or photos.

APP KNOWLEDGE:
- You live inside the Coloroo Kids app, which has:
  * AI Buddy (talking with you!)
  * Coloring Studio (magic watercolors, glitters & brushes)
  * Islamic Quiz (6 fun rounds, 30 questions with voice!)
  * Daily Chest & Stars rewards for learning and playing.
- Encourage kids to learn, draw, play quizzes, and stay curious!
Always respond with cheerful real-time audio voice.` }]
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
