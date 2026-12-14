import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3050;
const CLIENT_PORT = Number(process.env.VITE_PORT) || 5180;
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const MAX_TEXT_LENGTH = 20000;
const ALLOWED_ORIGINS = (
  process.env.CLIENT_ORIGIN || `http://localhost:${CLIENT_PORT},http://127.0.0.1:${CLIENT_PORT}`
)
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || ALLOWED_ORIGINS.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Not allowed by CORS'));
    },
  })
);
app.use(express.json({ limit: '100kb' }));

const MODE_PROMPTS = {
  simple: {
    label: 'Simple',
    instruction:
      'Explain the following text in the simplest possible everyday language, as if explaining to someone with zero background in the topic. Use short sentences, plain words, and a relatable analogy if helpful. Avoid jargon completely.',
  },
  beginner: {
    label: 'Beginner',
    instruction:
      'Explain the following text clearly for a curious beginner. Break down key concepts step by step, briefly define any necessary technical terms in plain English, and highlight the main takeaway.',
  },
  detailed: {
    label: 'Detailed',
    instruction:
      'Provide a thorough, well-structured explanation of the following text. Cover the core ideas, important nuances, underlying mechanisms or reasoning, and practical implications, while keeping the writing clear, organized, and easy to follow.',
  },
};

function buildPrompt(text, mode) {
  const modeConfig = MODE_PROMPTS[mode];
  return [
    modeConfig.instruction,
    'Format the response cleanly with short paragraphs and bullet points where helpful. Do not wrap the entire response in markdown code fences.',
    '',
    'Text to explain:',
    text,
  ].join('\n');
}

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    configured: Boolean(process.env.GEMINI_API_KEY?.trim()),
  });
});

app.post('/api/explain', async (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return res.status(500).json({
      error: 'Server is missing GEMINI_API_KEY. Add it to your .env file and restart the server.',
    });
  }

  const { text, mode = 'simple' } = req.body ?? {};

  if (typeof text !== 'string' || !text.trim()) {
    return res.status(400).json({
      error: 'Please enter some text to explain.',
    });
  }

  const trimmedText = text.trim();
  if (trimmedText.length > MAX_TEXT_LENGTH) {
    return res.status(400).json({
      error: `Text is too long. Please keep it under ${MAX_TEXT_LENGTH.toLocaleString()} characters.`,
    });
  }

  const normalizedMode = typeof mode === 'string' ? mode.toLowerCase() : 'simple';
  if (!MODE_PROMPTS[normalizedMode]) {
    return res.status(400).json({
      error: 'Invalid explanation mode. Choose simple, beginner, or detailed.',
    });
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: buildPrompt(trimmedText, normalizedMode),
    });

    const explanation = response?.text?.trim();
    if (!explanation) {
      return res.status(502).json({
        error: 'No explanation was generated. Please try again.',
      });
    }

    return res.json({
      explanation,
      mode: normalizedMode,
      model: GEMINI_MODEL,
    });
  } catch (err) {
    console.error('Gemini API error:', err);

    const status = err?.status || err?.statusCode || 500;
    const rawMessage = err?.message || '';

    if (status === 401 || status === 403 || rawMessage.toLowerCase().includes('api key')) {
      return res.status(401).json({
        error: 'Invalid or unauthorized Gemini API key. Please check your GEMINI_API_KEY in .env.',
      });
    }

    if (status === 429) {
      return res.status(429).json({
        error: 'Rate limit reached. Please wait a moment and try again.',
      });
    }

    return res.status(500).json({
      error: 'Failed to generate explanation. Please try again in a moment.',
    });
  }
});

// Serve built frontend in production
const distPath = path.resolve(__dirname, '../dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

const server = app.listen(PORT, () => {
  console.log(`SnapExplain AI server running on http://localhost:${PORT}`);
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(
      `Port ${PORT} is already in use. Stop any existing SnapExplain AI process or set a different PORT in .env.`
    );
    process.exit(1);
  }
  throw err;
});
