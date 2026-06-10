const express = require('express');
const router  = express.Router();
const { protect } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

const MODELS = [
  'openrouter/free',
  'google/gemma-2-9b-it:free',
  'mistralai/mistral-7b-instruct:free',
  'qwen/qwen3-8b:free',
];

router.post('/', protect, asyncHandler(async (req, res) => {
  const { message, history = [] } = req.body;

  if (!message || !message.trim()) {
    return res.status(400).json({ message: 'Message is required.' });
  }

  const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
  if (!OPENROUTER_API_KEY) {
    return res.status(500).json({ message: 'API key missing.' });
  }

  const messages = [
    {
      role: 'system',
      content: 'You are FairBot, a helpful AI assistant for FairConnect — a university job fair management platform. Help students find jobs, prepare for interviews, and navigate job fairs. Also help recruiters. Be concise and friendly.',
    },
    ...history.slice(-6).map(m => ({
      role: m.role === 'assistant' ? 'assistant' : 'user',
      content: m.content,
    })),
    { role: 'user', content: message },
  ];

  // Try each model until one works
  for (const model of MODELS) {
    const orRes = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'http://localhost:5173',
        'X-Title': 'FairConnect',
      },
      body: JSON.stringify({
        model,
        messages,
        max_tokens: 400,
        temperature: 0.7,
      }),
    });

    if (orRes.ok) {
      const data  = await orRes.json();
      const reply = data.choices?.[0]?.message?.content || 'Sorry, please try again.';
      return res.json({ reply });
    }

    const errData = await orRes.json();
    const code    = errData?.error?.code;
    console.log(`Model ${model} failed with code ${code}, trying next...`);

    // If not rate-limit, stop trying
    if (code !== 429 && code !== 503) break;
  }

  return res.status(502).json({ message: 'All AI models busy right now. Please try again in a moment.' });
}));

module.exports = router;