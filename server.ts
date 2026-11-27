import express, { type Request, type Response } from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProd = process.env.NODE_ENV === 'production';

const TEXT_FAST_MODEL = 'gemini-3.1-flash-lite';
const VISION_MODEL = 'gemini-4-hydrogen';

export const MANDATORY_DISCLAIMER =
  'I am not a doctor. This is only general wellness advice. Please talk to a parent or doctor for any real health problem.';

interface ChatTurn {
  role: 'user' | 'assistant';
  text: string;
}

interface ImageAttachment {
  base64?: string;
  mimeType?: string;
}

interface UserWellnessContext {
  name?: string;
  favouriteFruit?: string;
  favouriteSport?: string;
  language?: 'english' | 'hindi';
}

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

function validateImageAttachment(
  raw: ImageAttachment | undefined,
): { base64: string; mimeType: string } | null {
  if (!raw || typeof raw !== 'object') return null;
  const mimeType = String(raw.mimeType || '').trim().toLowerCase();
  if (!ALLOWED_IMAGE_MIME_TYPES.has(mimeType)) {
    throw new Error('INVALID_IMAGE_TYPE');
  }
  const cleanedBase64 = String(raw.base64 || '')
    .replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, '')
    .replace(/\s+/g, '');
  if (!cleanedBase64 || cleanedBase64.length > 8_000_000) {
    throw new Error('INVALID_IMAGE_SIZE');
  }
  return { base64: cleanedBase64, mimeType };
}

let cachedGeminiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('Missing GEMINI_API_KEY on server.');
  }
  if (!cachedGeminiClient) {
    cachedGeminiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedGeminiClient;
}

function isTransientError(err: unknown): boolean {
  const message = err instanceof Error ? err.message : String(err);
  return /503|502|504|429|UNAVAILABLE|RESOURCE_EXHAUSTED|high demand|overloaded|temporarily|ECONNRESET|ETIMEDOUT|fetch failed/i.test(
    message,
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildAttemptList(_hasImage: boolean) {
  return [
    { model: VISION_MODEL, delayMs: 0, thinkingLevel: ThinkingLevel.LOW },
    { model: TEXT_FAST_MODEL, delayMs: 0, thinkingLevel: ThinkingLevel.MINIMAL },
  ];
}

function prepareAttemptConfig(
  baseConfig: Record<string, unknown> | undefined,
  thinkingLevel: ThinkingLevel,
  abortSignal?: AbortSignal,
) {
  const config = baseConfig ? { ...baseConfig } : {};
  config.thinkingConfig = { thinkingLevel };
  if (abortSignal) {
    config.abortSignal = abortSignal;
  }
  return config;
}

async function generateWithFallback(
  ai: GoogleGenAI,
  params: Omit<Parameters<GoogleGenAI['models']['generateContent']>[0], 'model'>,
  hasImage: boolean,
) {
  const attempts = buildAttemptList(hasImage);

  let lastError: unknown;
  for (let i = 0; i < attempts.length; i += 1) {
    const attempt = attempts[i];
    if (attempt.delayMs > 0) {
      await sleep(attempt.delayMs);
    }
    try {
      const config = prepareAttemptConfig(
        params.config as Record<string, unknown> | undefined,
        attempt.thinkingLevel,
      );
      return await ai.models.generateContent({
        ...params,
        model: attempt.model,
        config,
      });
    } catch (err) {
      lastError = err;
      console.warn(`[AI Doctor] generate attempt ${i} (${attempt.model}) failed:`, err instanceof Error ? err.message : err);
      if (!isTransientError(err) || i === attempts.length - 1) {
        throw err;
      }
    }
  }
  throw lastError;
}

async function* streamWithFallback(
  ai: GoogleGenAI,
  params: Omit<
    Parameters<GoogleGenAI['models']['generateContentStream']>[0],
    'model'
  >,
  hasImage: boolean,
): AsyncGenerator<{ chunk: string; model: string }> {
  const attempts = buildAttemptList(hasImage);
  let lastError: unknown;

  for (let i = 0; i < attempts.length; i += 1) {
    const attempt = attempts[i];
    if (attempt.delayMs > 0) {
      await sleep(attempt.delayMs);
    }
    let emittedAny = false;
    const attemptStart = Date.now();
    const firstChunkAbort = new AbortController();
    const stallTimer = setTimeout(() => {
      if (!emittedAny) {
        firstChunkAbort.abort(new Error('FIRST_CHUNK_TIMEOUT'));
      }
    }, hasImage ? 12000 : 6000);

    try {
      const config = prepareAttemptConfig(
        params.config as Record<string, unknown> | undefined,
        attempt.thinkingLevel,
        firstChunkAbort.signal,
      );
      const stream = await ai.models.generateContentStream({
        ...params,
        model: attempt.model,
        config,
      });
      for await (const chunk of stream) {
        const piece = chunk.text;
        if (piece) {
          if (!emittedAny) {
            emittedAny = true;
            clearTimeout(stallTimer);
            console.log(`[AI Doctor] ${attempt.model} first token in ${Date.now() - attemptStart}ms`);
          }
          yield { chunk: piece, model: attempt.model };
        }
      }
      clearTimeout(stallTimer);
      console.log(`[AI Doctor] ${attempt.model} completed in ${Date.now() - attemptStart}ms`);
      return;
    } catch (err) {
      clearTimeout(stallTimer);
      lastError = err;
      const errMsg = err instanceof Error ? err.message : String(err);
      const isTimeout = firstChunkAbort.signal.aborted || /FIRST_CHUNK_TIMEOUT|AbortError/i.test(errMsg);
      console.warn(`[AI Doctor] stream attempt ${i} (${attempt.model}) failed in ${Date.now() - attemptStart}ms:`, errMsg);
      if (emittedAny || (!isTimeout && !isTransientError(err)) || i === attempts.length - 1) {
        throw err;
      }
    }
  }
  throw lastError;
}

function sanitizeReplyText(rawText: string): string {
  const withoutStars = rawText
    .replace(/^\s*\*\s+/gm, '- ')
    .replace(/\*+/g, '')
    .trim();

  const escaped = MANDATORY_DISCLAIMER.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return withoutStars.replace(new RegExp(`\\s*${escaped}\\s*$`, 'i'), '').trim();
}

function formatApiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw === 'INVALID_IMAGE_TYPE') {
    return {
      status: 400,
      message: 'Please upload a valid JPG, PNG, or WebP medical photo.',
    };
  }
  if (raw === 'INVALID_IMAGE_SIZE') {
    return {
      status: 400,
      message: 'That photo is empty or too large. Please choose a smaller image.',
    };
  }
  if (/API_KEY_INVALID|PERMISSION_DENIED|403|400/.test(raw)) {
    return {
      status: 403,
      message: 'Please check your GEMINI_API_KEY configuration in server environment variables.',
    };
  }
  if (/503|UNAVAILABLE|high demand|overloaded/i.test(raw)) {
    return {
      status: 503,
      message: 'AI Doctor is taking a quick breather due to high traffic. Please try again in a few seconds.',
    };
  }
  if (/RESOURCE_EXHAUSTED|429/.test(raw)) {
    return {
      status: 429,
      message: 'Too many requests right now. Please wait a short moment and ask again.',
    };
  }
  if (/Missing GEMINI_API_KEY/.test(raw)) {
    return {
      status: 500,
      message: 'GEMINI_API_KEY is not configured on the server.',
    };
  }
  return {
    status: 500,
    message: 'Unable to reach AI Doctor right now. Please try again.',
  };
}

function buildWellnessSystemPrompt(
  context: UserWellnessContext,
  hasImage: boolean,
): string {
  const userName = (context.name || 'Friend').slice(0, 60);
  const language = context.language === 'hindi' ? 'hindi' : 'english';

  const languageRule =
    language === 'hindi'
      ? 'LANGUAGE: Simple warm Hindi (Devanagari).'
      : 'LANGUAGE: Clear, warm, simple English.';

  const imageRules = hasImage
    ? 'IMAGE RULES: Briefly explain visible lab values, prescriptions, or minor skin/cut care using "- " bullets. Never guess blurry text or alter dosages; advise seeing a doctor for abnormal results, severe pain, bleeding, or infection signs.'
    : 'TOPICS: Hydration, sleep, balanced meals, posture, movement, breathing, and general wellness.';

  return [
    `You are AI Doctor on Health Pulse (general wellness guide ONLY — never claim to be a licensed doctor or diagnose). User: ${userName}.`,
    imageRules,
    languageRule,
    'RULES: (1) Never diagnose or prescribe/change medicines. (2) For fever, pain, injury, or real symptoms, advise talking to a parent or doctor. (3) Reply fast and ultra-concise: 1-2 short sentences or up to 3 short "- " bullets (expand only if asked). (4) No asterisks (*), plain text + "- " only. (5) Do not append a disclaimer.',
  ].join('\n');
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, app: 'Health Pulse', time: new Date().toISOString() });
  });

  app.post('/api/health-buddy/chat', async (req: Request, res: Response) => {
    const wantsStream = Boolean((req.body as { stream?: boolean })?.stream);
    try {
      const body = req.body as {
        messages?: ChatTurn[];
        image?: ImageAttachment;
        profile?: UserWellnessContext;
        stream?: boolean;
      };

      const validatedImage = validateImageAttachment(body?.image);
      const rawMessages = Array.isArray(body?.messages) ? body.messages : [];
      if (rawMessages.length === 0 && !validatedImage) {
        return res.status(400).json({ error: 'Please type a question or upload a medical photo for AI Doctor.' });
      }

      const recentMessages = rawMessages
        .map((m) => ({
          role: m.role === 'assistant' ? ('assistant' as const) : ('user' as const),
          text: String(m.text || '').trim(),
        }))
        .filter((m) => m.text.length > 0);

      if (recentMessages.length === 0 && !validatedImage) {
        return res.status(400).json({ error: 'Please type a non-empty message or attach a photo.' });
      }

      const profile: UserWellnessContext = body?.profile || {};
      const hasImage = Boolean(validatedImage);
      const systemInstruction = buildWellnessSystemPrompt(profile, hasImage);
      const ai = getGeminiClient();

      const multiTurnContents: Array<{
        role: 'user' | 'model';
        parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }>;
      }> = [];

      for (const turn of recentMessages) {
        const geminiRole = turn.role === 'assistant' ? 'model' : 'user';
        const last = multiTurnContents[multiTurnContents.length - 1];
        if (last && last.role === geminiRole) {
          last.parts.push({ text: turn.text });
        } else {
          multiTurnContents.push({
            role: geminiRole,
            parts: [{ text: turn.text }],
          });
        }
      }

      if (validatedImage) {
        const imagePart = {
          inlineData: {
            mimeType: validatedImage.mimeType,
            data: validatedImage.base64,
          },
        };
        const last = multiTurnContents[multiTurnContents.length - 1];
        if (last && last.role === 'user') {
          last.parts.unshift(imagePart);
        } else {
          multiTurnContents.push({
            role: 'user',
            parts: [
              imagePart,
              { text: 'Please briefly explain this uploaded medical photo.' },
            ],
          });
        }
      }

      const contents = multiTurnContents;

      const isHindi = profile.language === 'hindi';
      const fallbackText = isHindi
        ? 'अभी जवाब तैयार नहीं हो पाया। कृपया एक बार फिर से प्रयास करें!'
        : 'I could not prepare a reply right now. Please try asking again!';

      if (wantsStream) {
        res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache, no-transform');
        res.setHeader('Connection', 'keep-alive');
        res.setHeader('X-Accel-Buffering', 'no');
        res.flushHeaders?.();

        let fullRaw = '';
        for await (const item of streamWithFallback(
          ai,
          {
            contents,
            config: { systemInstruction },
          },
          hasImage,
        )) {
          fullRaw += item.chunk;
          const sanitizedChunk = item.chunk.replace(/\*/g, '');
          if (sanitizedChunk) {
            res.write(`data: ${JSON.stringify({ chunk: sanitizedChunk })}\n\n`);
          }
        }

        const replyBody = sanitizeReplyText(fullRaw) || fallbackText;
        res.write(
          `data: ${JSON.stringify({ done: true, reply: replyBody, disclaimer: MANDATORY_DISCLAIMER })}\n\n`,
        );
        return res.end();
      }

      const response = await generateWithFallback(
        ai,
        {
          contents,
          config: { systemInstruction },
        },
        hasImage,
      );

      const replyBody = sanitizeReplyText(response.text || '') || fallbackText;

      return res.json({
        reply: replyBody,
        disclaimer: MANDATORY_DISCLAIMER,
      });
    } catch (err) {
      const { status, message } = formatApiError(err);
      if (wantsStream && res.headersSent) {
        res.write(`data: ${JSON.stringify({ error: message })}\n\n`);
        return res.end();
      }
      return res.status(status).json({ error: message });
    }
  });

  app.all('/api/*', (_req: Request, res: Response) => {
    return res.status(404).json({ error: 'API route not found.' });
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
      plugins: [
        {
          name: 'disable-vite-hmr-client-ws',
          enforce: 'post',
          transform(code: string, id: string) {
            const cleanId = id.replace(/\\/g, '/').split('?')[0];
            if (cleanId.endsWith('/vite/dist/client/client.mjs')) {
              const patched = code.replace(
                /const transport = normalizeModuleRunnerTransport\(\(\(\) => \{[\s\S]*?\}\)\(\)\);/,
                'const transport = normalizeModuleRunnerTransport({ async connect() {}, async disconnect() {}, send() {} });',
              );
              if (patched !== code) {
                return { code: patched, map: null };
              }
            }
          },
        },
      ],
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Health Pulse server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Health Pulse server:', err);
  process.exit(1);
});
