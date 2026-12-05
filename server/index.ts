import express, { type Request, type Response, type NextFunction } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  askLandmarkQuestion,
  findNearbyPlaces,
  getPrimaryModel,
  getTtsModelChain,
  isGeminiConfigured,
  narrateSegment,
  synthesizeTtsWav,
  type AskRequestBody,
  type NarrateRequestBody,
  type NearbyRequestBody,
} from './gemini.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');
const distDir = path.join(projectRoot, 'dist');

async function startServer() {
  const app = express();
  const isProd = process.env.NODE_ENV === 'production';
  const port = Number(process.env.PORT) || 8080;

  app.disable('x-powered-by');
  app.use(express.json({ limit: '5mb' }));

  // Health endpoint for Cloud Run & uptime probes
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      service: 'peth',
      timestamp: new Date().toISOString(),
    });
  });

  // Live Gemini capability & active model configuration probe (no secrets exposed)
  app.get('/api/capabilities', (_req: Request, res: Response) => {
    const configured = isGeminiConfigured();
    res.json({
      ok: true,
      service: 'peth',
      phase: 3,
      liveGemini: configured,
      mode: configured ? 'live_gemini' : 'offline_text',
      model: getPrimaryModel(),
      ttsModels: getTtsModelChain(),
    });
  });

  // Runtime ETA-paced grounded narration
  app.post('/api/narrate', async (req: Request, res: Response) => {
    if (!isGeminiConfigured()) {
      return res.status(503).json({
        ok: false,
        error: 'GEMINI_API_KEY is not configured on the server',
        fallbackLevel: 'offline',
      });
    }

    const body = req.body as Partial<NarrateRequestBody> | undefined;
    if (!body || !body.segmentId || !body.fromStation || !body.toStation) {
      return res.status(400).json({
        ok: false,
        error: 'Missing required narration fields (segmentId, fromStation, toStation)',
      });
    }

    try {
      const result = await narrateSegment({
        segmentId: body.segmentId,
        fromStation: body.fromStation,
        toStation: body.toStation,
        passThroughLandmarks: body.passThroughLandmarks ?? [],
        direction: body.direction ?? 'inbound',
        language: body.language ?? 'en',
        etaSeconds: typeof body.etaSeconds === 'number' ? body.etaSeconds : 60,
        lat: body.lat ?? null,
        lng: body.lng ?? null,
        commuterMode: body.commuterMode ?? 'newcomer',
        recentFactIds: body.recentFactIds ?? [],
        observedWps: body.observedWps,
        factPack: body.factPack,
      });
      return res.json(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Narration failed';
      console.error('[peth] /api/narrate error:', message);
      return res.status(502).json({
        ok: false,
        error: message,
        fallbackLevel: 'offline',
      });
    }
  });

  // Gemini TTS with RIFF/WAV normalization & automatic model fallback
  app.post('/api/tts', async (req: Request, res: Response) => {
    if (!isGeminiConfigured()) {
      return res.status(503).json({
        ok: false,
        error: 'GEMINI_API_KEY is not configured on the server',
      });
    }

    const body = req.body as { text?: string; language?: 'en' | 'hi' | 'mr'; voiceName?: string } | undefined;
    const text = body?.text?.trim();
    if (!text) {
      return res.status(400).json({ ok: false, error: 'Missing text for TTS synthesis' });
    }

    try {
      const { wavBuffer, modelUsed, latencyMs } = await synthesizeTtsWav({
        text,
        language: body?.language ?? 'en',
        voiceName: body?.voiceName,
      });

      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Content-Length', String(wavBuffer.length));
      res.setHeader('X-TTS-Model', modelUsed);
      res.setHeader('X-Latency-Ms', String(latencyMs));
      return res.status(200).send(wavBuffer);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'TTS synthesis failed';
      console.error('[peth] /api/tts error:', message);
      return res.status(502).json({ ok: false, error: message });
    }
  });

  // Custom Query + Secondary Camera Snap + Optional Parallel Receipts Mode
  app.post('/api/ask', async (req: Request, res: Response) => {
    if (!isGeminiConfigured()) {
      return res.status(503).json({
        ok: false,
        error: 'GEMINI_API_KEY is not configured on the server',
      });
    }

    const body = req.body as Partial<AskRequestBody> | undefined;
    const question = body?.question?.trim();
    if (!question) {
      return res.status(400).json({ ok: false, error: 'Question cannot be empty' });
    }

    try {
      const result = await askLandmarkQuestion({
        question,
        language: body?.language ?? 'en',
        receiptsMode: Boolean(body?.receiptsMode),
        imageBase64: body?.imageBase64,
        imageMimeType: body?.imageMimeType,
        lat: body?.lat ?? null,
        lng: body?.lng ?? null,
        context: body?.context,
      });
      return res.json({ ok: true, ...result });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Query failed';
      console.error('[peth] /api/ask error:', message);
      return res.status(502).json({ ok: false, error: message });
    }
  });

  // Exit Mode "Around [Station]" grounded discovery
  app.post('/api/nearby', async (req: Request, res: Response) => {
    if (!isGeminiConfigured()) {
      return res.status(503).json({
        ok: false,
        error: 'GEMINI_API_KEY is not configured on the server',
      });
    }

    const body = req.body as Partial<NearbyRequestBody> | undefined;
    if (!body?.stationName || typeof body.lat !== 'number' || typeof body.lng !== 'number') {
      return res.status(400).json({
        ok: false,
        error: 'Missing stationName or coordinates (lat, lng)',
      });
    }

    try {
      const result = await findNearbyPlaces({
        stationId: body.stationId ?? 'unknown',
        stationName: body.stationName,
        lat: body.lat,
        lng: body.lng,
        radiusMeters: typeof body.radiusMeters === 'number' ? body.radiusMeters : 500,
        category: body.category ?? 'Food',
        language: body.language ?? 'en',
        customQuery: body.customQuery,
        commuterMode: body.commuterMode ?? 'newcomer',
      });
      return res.json({ ok: true, ...result });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Nearby search failed';
      console.error('[peth] /api/nearby error:', message);
      return res.status(502).json({ ok: false, error: message });
    }
  });

  // Explicit 404 for unknown /api routes so SPA fallback never masks API errors
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ ok: false, error: 'API endpoint not found' });
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
      root: projectRoot,
    });
    app.use(vite.middlewares);
  } else {
    if (!fs.existsSync(distDir)) {
      console.warn(`[peth] Warning: dist directory not found at ${distDir}. Run "npm run build" first.`);
    }
    app.use(
      express.static(distDir, {
        index: 'index.html',
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('.html')) {
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
          } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
        },
      })
    );

    // SPA fallback for all non-API GET requests
    app.use((req: Request, res: Response, next: NextFunction) => {
      if (req.method !== 'GET' || req.path.startsWith('/api')) {
        return next();
      }
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        return res.sendFile(indexHtml);
      }
      return res.status(500).send('Frontend build not found. Run npm run build.');
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(
      `[peth] Server listening on http://0.0.0.0:${port} (${isProd ? 'production' : 'development'}, Gemini: ${
        isGeminiConfigured() ? 'configured' : 'offline-only'
      })`
    );
  });
}

startServer().catch((err) => {
  console.error('[peth] Failed to start server:', err);
  process.exit(1);
});
