import { GoogleGenAI, Type, type GenerateContentConfig, type GroundingChunk, type Tool } from '@google/genai';

export type Language = 'en' | 'hi' | 'mr';
export type CommuterMode = 'newcomer' | 'daily';

export interface GroundingSource {
  title: string;
  uri: string;
  kind: 'web' | 'maps' | 'pack';
  placeId?: string;
}

export interface BudgetBreakdown {
  etaSeconds: number;
  expectedLatencySec: number;
  closingReserveSec: number;
  wps: number;
  wordBudget: number;
}

export interface NarrateSentence {
  text: string;
  factId: string;
  eraTag: 'then' | 'now' | 'both';
  thenSummary: string;
  nowSummary: string;
  sourceTitle: string;
  sourceUrl: string;
  verified: boolean;
}

export interface NarrateResponsePayload {
  sentences: NarrateSentence[];
  closingLine: string;
  confidence: 'high' | 'medium';
  groundingSources: GroundingSource[];
  budgetBreakdown: BudgetBreakdown;
  modelUsed: string;
  latencyMs: number;
  fallbackLevel: 'live';
}

export interface NarrateRequestBody {
  segmentId: string;
  fromStation: string;
  toStation: string;
  passThroughLandmarks?: string[];
  direction: string;
  language: Language;
  etaSeconds: number;
  lat?: number | null;
  lng?: number | null;
  commuterMode?: CommuterMode;
  recentFactIds?: string[];
  observedWps?: number;
  factPack?: {
    segmentId: string;
    tier: number;
    verified: boolean;
    closingLine?: Record<Language, string>;
    outboundClosingLine?: Record<Language, string>;
    facts: Array<{
      id: string;
      eraTag: 'then' | 'now' | 'both';
      text: Record<Language, string>;
      thenText: Record<Language, string>;
      nowText: Record<Language, string>;
      sourceTitle: string;
      sourceUrl: string;
      placeId: string;
      verified: boolean;
    }>;
  };
}

export interface AskRequestBody {
  question: string;
  language: Language;
  receiptsMode?: boolean;
  imageBase64?: string;
  imageMimeType?: string;
  lat?: number | null;
  lng?: number | null;
  context?: {
    lineName?: string;
    fromStation?: string;
    toStation?: string;
    passThroughLandmarks?: string[];
    direction?: string;
    elevated?: boolean;
  };
}

export interface AskAnswerBlock {
  answer: string;
  thenSummary?: string;
  nowSummary?: string;
  confidence: 'high' | 'medium' | 'low';
  sources: GroundingSource[];
  modelUsed: string;
  latencyMs: number;
  usedTools: string[];
}

export const DEFAULT_SPEECH_RATE_WPS: Record<Language, number> = {
  en: 2.5,
  hi: 2.2,
  mr: 2.1,
};

export function getPrimaryModel(): string {
  return process.env.GEMINI_MODEL || 'gemini-3.8-flash';
}

export function getTtsModelChain(): string[] {
  const primary = process.env.GEMINI_TTS_MODEL || 'gemini-3.8-flash-tts';
  const chain = [primary, 'gemini-3.8-flash-lite-tts', 'gemini-3.1-flash-tts'];
  return Array.from(new Set(chain));
}

export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 0);
}

function createClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured');
  }
  return new GoogleGenAI({ apiKey });
}

export function computeWordBudget(
  etaSeconds: number,
  language: Language,
  observedWps?: number
): BudgetBreakdown {
  const defaultWps = DEFAULT_SPEECH_RATE_WPS[language] ?? 2.3;
  const wps =
    typeof observedWps === 'number' && Number.isFinite(observedWps) && observedWps >= 1.2 && observedWps <= 4.5
      ? Number(observedWps.toFixed(2))
      : defaultWps;

  const expectedLatencySec = 3.5;
  const closingReserveSec = 7.0;
  const safetyMargin = 0.85;
  const usableSeconds = Math.max(0, etaSeconds - expectedLatencySec - closingReserveSec);
  const wordBudget = Math.max(12, Math.floor(usableSeconds * wps * safetyMargin));

  return {
    etaSeconds: Math.max(0, Math.round(etaSeconds)),
    expectedLatencySec,
    closingReserveSec,
    wps,
    wordBudget,
  };
}

function languageDirective(language: Language): string {
  if (language === 'hi') {
    return 'Respond in crisp, conversational Hindi using Devanagari script (e.g., पुणेरी लहज़ा सहज और आधुनिक रखें).';
  }
  if (language === 'mr') {
    return 'Respond in natural, authentic spoken Marathi using Devanagari script suitable for Pune commuters.';
  }
  return 'Respond in natural, engaging Indian English.';
}

export function extractGroundingSources(chunks?: GroundingChunk[]): GroundingSource[] {
  if (!Array.isArray(chunks)) return [];
  const seen = new Set<string>();
  const sources: GroundingSource[] = [];

  for (const chunk of chunks) {
    if (chunk.web?.uri) {
      const uri = chunk.web.uri;
      if (!seen.has(uri)) {
        seen.add(uri);
        sources.push({
          title: chunk.web.title || 'Web Reference',
          uri,
          kind: 'web',
        });
      }
    }
    if (chunk.maps?.uri) {
      const uri = chunk.maps.uri;
      if (!seen.has(uri)) {
        seen.add(uri);
        sources.push({
          title: chunk.maps.title || 'Google Maps Place',
          uri,
          kind: 'maps',
          placeId: chunk.maps.placeId,
        });
      }
    }
  }
  return sources;
}

export function parseJsonLenient<T>(rawText: string): T {
  const trimmed = rawText.trim();
  const withoutFences = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(withoutFences) as T;
  } catch {
    // Attempt extracting outermost JSON object
    const firstBrace = withoutFences.indexOf('{');
    const lastBrace = withoutFences.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(withoutFences.slice(firstBrace, lastBrace + 1)) as T;
    }
    throw new Error('Failed to parse structured JSON from Gemini output');
  }
}

function isModelOrToolError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  return (
    msg.includes('404') ||
    msg.includes('not found') ||
    msg.includes('unsupported') ||
    msg.includes('permission') ||
    msg.includes('googlemaps') ||
    msg.includes('google_maps') ||
    msg.includes('response_mime_type') ||
    msg.includes('invalid argument') ||
    msg.includes('400')
  );
}

interface GroundedCallOptions {
  contents: unknown;
  lat?: number | null;
  lng?: number | null;
  jsonSchema?: GenerateContentConfig['responseSchema'];
  enableGrounding: boolean;
}

async function generateWithResilience(options: GroundedCallOptions) {
  const ai = createClient();
  const primaryModel = getPrimaryModel();
  const modelCandidates = Array.from(new Set([primaryModel, 'gemini-2.5-flash']));
  const hasCoords =
    typeof options.lat === 'number' &&
    typeof options.lng === 'number' &&
    Number.isFinite(options.lat) &&
    Number.isFinite(options.lng);

  const runAttempt = async (
    model: string,
    tools: Tool[] | undefined,
    includeJsonSchema: boolean,
    attachRetrievalConfig: boolean
  ) => {
    const config: GenerateContentConfig = {};
    if (tools && tools.length > 0) {
      config.tools = tools;
    }
    if (attachRetrievalConfig && hasCoords) {
      config.toolConfig = {
        retrievalConfig: {
          latLng: {
            latitude: options.lat as number,
            longitude: options.lng as number,
          },
        },
      };
    }
    if (includeJsonSchema && options.jsonSchema) {
      config.responseMimeType = 'application/json';
      config.responseSchema = options.jsonSchema;
    }

    const response = await ai.models.generateContent({
      model,
      contents: options.contents as Parameters<typeof ai.models.generateContent>[0]['contents'],
      config,
    });

    const usedTools = (tools ?? []).map((t) =>
      'googleMaps' in t ? 'googleMaps' : 'googleSearch' in t ? 'googleSearch' : 'tool'
    );
    return { response, modelUsed: model, usedTools };
  };

  let lastError: unknown;

  for (const model of modelCandidates) {
    if (!options.enableGrounding) {
      try {
        return await runAttempt(model, undefined, Boolean(options.jsonSchema), false);
      } catch (err) {
        lastError = err;
        if (options.jsonSchema) {
          try {
            return await runAttempt(model, undefined, false, false);
          } catch (innerErr) {
            lastError = innerErr;
          }
        }
        if (!isModelOrToolError(err)) throw err;
        continue;
      }
    }

    // Attempt 1: googleSearch + googleMaps + retrievalConfig (+ JSON schema if requested)
    const attempts: Array<{ tools: Tool[]; json: boolean; retrieval: boolean }> = [
      { tools: [{ googleSearch: {} }, { googleMaps: {} }], json: Boolean(options.jsonSchema), retrieval: hasCoords },
      // Attempt 2: googleSearch only (when API tier rejects googleMaps)
      { tools: [{ googleSearch: {} }], json: Boolean(options.jsonSchema), retrieval: false },
    ];

    if (options.jsonSchema) {
      // Attempt 3: googleSearch + googleMaps without responseMimeType (prompt enforces JSON)
      attempts.push({ tools: [{ googleSearch: {} }, { googleMaps: {} }], json: false, retrieval: hasCoords });
      // Attempt 4: googleSearch without responseMimeType
      attempts.push({ tools: [{ googleSearch: {} }], json: false, retrieval: false });
    }

    for (const att of attempts) {
      try {
        return await runAttempt(model, att.tools, att.json, att.retrieval);
      } catch (err) {
        lastError = err;
        if (!isModelOrToolError(err)) {
          throw err;
        }
      }
    }
  }

  throw lastError instanceof Error ? lastError : new Error('Gemini request failed');
}

const NARRATE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    sentences: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          text: { type: Type.STRING },
          factId: { type: Type.STRING },
          eraTag: { type: Type.STRING },
          thenSummary: { type: Type.STRING },
          nowSummary: { type: Type.STRING },
          sourceTitle: { type: Type.STRING },
          sourceUrl: { type: Type.STRING },
          verified: { type: Type.BOOLEAN },
        },
        required: [
          'text',
          'factId',
          'eraTag',
          'thenSummary',
          'nowSummary',
          'sourceTitle',
          'sourceUrl',
          'verified',
        ],
      },
    },
    closingLine: { type: Type.STRING },
    confidence: { type: Type.STRING },
  },
  required: ['sentences', 'closingLine', 'confidence'],
};

export async function narrateSegment(body: NarrateRequestBody): Promise<NarrateResponsePayload> {
  const startMs = Date.now();
  const language: Language = body.language === 'hi' || body.language === 'mr' ? body.language : 'en';
  const commuterMode: CommuterMode = body.commuterMode === 'daily' ? 'daily' : 'newcomer';
  const budgetBreakdown = computeWordBudget(body.etaSeconds, language, body.observedWps);

  const recentSet = new Set(body.recentFactIds ?? []);
  const factsForPrompt = (body.factPack?.facts ?? []).map((f) => ({
    id: f.id,
    eraTag: f.eraTag,
    alreadyHeard: recentSet.has(f.id),
    text: f.text[language] ?? f.text.en,
    then: f.thenText[language] ?? f.thenText.en,
    now: f.nowText[language] ?? f.nowText.en,
    sourceTitle: f.sourceTitle,
    sourceUrl: f.sourceUrl,
    placeId: f.placeId,
    verified: f.verified,
  }));

  const defaultClosing =
    body.direction === 'outbound' && body.factPack?.outboundClosingLine
      ? body.factPack.outboundClosingLine[language]
      : body.factPack?.closingLine?.[language] ?? `Approaching ${body.toStation}.`;

  const coordHint =
    typeof body.lat === 'number' && typeof body.lng === 'number'
      ? `Current coordinates: ${body.lat.toFixed(5)}, ${body.lng.toFixed(5)} (Pune, India).`
      : 'Corridor location: Pune Metro, Pune, India.';

  const passthroughText =
    body.passThroughLandmarks && body.passThroughLandmarks.length > 0
      ? `Pass-through structures passed on this hop (mention naturally): ${body.passThroughLandmarks.join(', ')}.`
      : 'No closed pass-through stations on this hop.';

  const styleGuide =
    commuterMode === 'daily'
      ? 'Commuter mode: DAILY. Deliver 1-2 crisp, brisk, punchy sentences highlighting micro-history or what changed recently without fluff.'
      : 'Commuter mode: NEWCOMER. Deliver engaging, vivid "Then vs Now" storytelling connecting Pune heritage to what riders see outside.';

  const prompt = `You are PETH, an engaging, accurate Pune Metro local transit & heritage guide.
${languageDirective(language)}
${styleGuide}

Active hop: "${body.fromStation}" -> "${body.toStation}" (Direction: ${body.direction}, Segment ID: ${body.segmentId}).
${passthroughText}
${coordHint}

STRICT WORD BUDGET: Keep the TOTAL word count across ALL items in "sentences" combined <= ${budgetBreakdown.wordBudget} words (aim near 80%-95% of budget, minimum 1 short sentence if budget is small).
Do NOT repeat facts where "alreadyHeard": true unless every fact has already been heard; prefer fresh verified facts or grounded local context.

Primary verified fact pack truth:
${JSON.stringify(factsForPrompt, null, 2)}

Scripted closing line for reference: "${defaultClosing}"

Return ONLY strict JSON matching:
{
  "sentences": [
    {
      "text": "Spoken narration sentence in ${language}",
      "factId": "matching fact id or new-grounded-id",
      "eraTag": "then" | "now" | "both",
      "thenSummary": "short historical context in ${language}",
      "nowSummary": "short present-day context in ${language}",
      "sourceTitle": "credible source title",
      "sourceUrl": "https://... credible URL",
      "verified": true | false
    }
  ],
  "closingLine": "Concise approach announcement naming ${body.toStation} and exits/landmarks in ${language}",
  "confidence": "high" | "medium"
}`;

  const { response, modelUsed } = await generateWithResilience({
    contents: prompt,
    lat: body.lat,
    lng: body.lng,
    jsonSchema: NARRATE_SCHEMA,
    enableGrounding: true,
  });

  const rawText = response.text ?? '';
  const parsed = parseJsonLenient<{
    sentences?: NarrateSentence[];
    closingLine?: string;
    confidence?: 'high' | 'medium';
  }>(rawText);

  const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
  const liveSources = extractGroundingSources(chunks);

  const packSources: GroundingSource[] = (body.factPack?.facts ?? []).map((f) => ({
    title: f.sourceTitle,
    uri: f.sourceUrl,
    kind: 'pack',
    placeId: f.placeId,
  }));

  const mergedMap = new Map<string, GroundingSource>();
  for (const s of [...liveSources, ...packSources]) {
    if (s.uri && !mergedMap.has(s.uri)) {
      mergedMap.set(s.uri, s);
    }
  }

  const normalizedSentences: NarrateSentence[] = Array.isArray(parsed.sentences)
    ? parsed.sentences
        .filter((s) => s && typeof s.text === 'string' && s.text.trim().length > 0)
        .map((s, idx) => ({
          text: s.text.trim(),
          factId: s.factId || `${body.segmentId}-live-${idx + 1}`,
          eraTag: s.eraTag === 'then' || s.eraTag === 'now' ? s.eraTag : 'both',
          thenSummary: s.thenSummary || '',
          nowSummary: s.nowSummary || '',
          sourceTitle: s.sourceTitle || liveSources[0]?.title || body.factPack?.facts?.[0]?.sourceTitle || 'Pune Metro Reference',
          sourceUrl: s.sourceUrl || liveSources[0]?.uri || body.factPack?.facts?.[0]?.sourceUrl || 'https://www.punemetrorail.org/',
          verified: Boolean(s.verified ?? body.factPack?.verified ?? liveSources.length > 0),
        }))
    : [];

  return {
    sentences: normalizedSentences,
    closingLine: parsed.closingLine?.trim() || defaultClosing,
    confidence: parsed.confidence === 'medium' ? 'medium' : 'high',
    groundingSources: Array.from(mergedMap.values()),
    budgetBreakdown,
    modelUsed,
    latencyMs: Date.now() - startMs,
    fallbackLevel: 'live',
  };
}

function parseSampleRate(mimeType?: string): number {
  if (!mimeType) return 24000;
  const match = /rate=(\d+)/i.exec(mimeType);
  if (match) {
    const parsed = Number(match[1]);
    if (Number.isFinite(parsed) && parsed >= 8000 && parsed <= 96000) {
      return parsed;
    }
  }
  return 24000;
}

/**
 * Ensures decoded audio bytes carry a valid 44-byte RIFF/WAV header for 24kHz 16-bit LE mono PCM
 * if the model returns raw PCM bytes without RIFF framing.
 */
export function ensureWavBuffer(rawBuffer: Buffer, mimeType?: string): Buffer {
  if (rawBuffer.length >= 4 && rawBuffer.subarray(0, 4).toString('ascii') === 'RIFF') {
    return rawBuffer;
  }

  const sampleRate = parseSampleRate(mimeType);
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = rawBuffer.length;

  const header = Buffer.alloc(44);
  header.write('RIFF', 0, 'ascii');
  header.writeUInt32LE(36 + dataSize, 4);
  header.write('WAVE', 8, 'ascii');
  header.write('fmt ', 12, 'ascii');
  header.writeUInt32LE(16, 16); // PCM fmt chunk size
  header.writeUInt16LE(1, 20); // PCM format
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36, 'ascii');
  header.writeUInt32LE(dataSize, 40);

  return Buffer.concat([header, rawBuffer]);
}

export async function synthesizeTtsWav(params: {
  text: string;
  language: Language;
  voiceName?: string;
}): Promise<{ wavBuffer: Buffer; modelUsed: string; latencyMs: number }> {
  const startMs = Date.now();
  const ai = createClient();
  const models = getTtsModelChain();
  const voiceName = params.voiceName?.trim() || 'Kore';

  let lastError: unknown;

  for (const model of models) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: params.text,
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName,
              },
            },
          },
        },
      });

      const parts = response.candidates?.[0]?.content?.parts ?? [];
      for (const part of parts) {
        if ('inlineData' in part && part.inlineData?.data) {
          const rawBuffer = Buffer.from(part.inlineData.data, 'base64');
          const wavBuffer = ensureWavBuffer(rawBuffer, part.inlineData.mimeType);
          return {
            wavBuffer,
            modelUsed: model,
            latencyMs: Date.now() - startMs,
          };
        }
      }
      throw new Error(`TTS model ${model} returned no inline audio data`);
    } catch (err) {
      lastError = err;
      if (!isModelOrToolError(err)) {
        // Also allow fallback if error looks like unsupported modality/model
        const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
        if (!msg.includes('modality') && !msg.includes('audio')) {
          throw err;
        }
      }
    }
  }

  throw lastError instanceof Error ? lastError : new Error('Gemini TTS synthesis failed');
}

const ASK_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    answer: { type: Type.STRING },
    thenSummary: { type: Type.STRING },
    nowSummary: { type: Type.STRING },
    confidence: { type: Type.STRING },
  },
  required: ['answer', 'confidence'],
};

export async function askLandmarkQuestion(body: AskRequestBody): Promise<{
  grounded: AskAnswerBlock;
  ungrounded?: AskAnswerBlock;
}> {
  const language: Language = body.language === 'hi' || body.language === 'mr' ? body.language : 'en';

  const ctxParts = [
    body.context?.lineName ? `Line: ${body.context.lineName}` : null,
    body.context?.fromStation && body.context?.toStation
      ? `Moving between: ${body.context.fromStation} -> ${body.context.toStation}`
      : null,
    body.context?.passThroughLandmarks && body.context.passThroughLandmarks.length > 0
      ? `Pass-through landmarks nearby: ${body.context.passThroughLandmarks.join(', ')}`
      : null,
    body.context?.elevated === false ? 'Train is currently underground in Tunnel Mode.' : null,
    typeof body.lat === 'number' && typeof body.lng === 'number'
      ? `Coordinates: ${body.lat.toFixed(5)}, ${body.lng.toFixed(5)} (Pune, India)`
      : 'City: Pune, Maharashtra, India',
  ].filter(Boolean);

  const imagePart =
    body.imageBase64 && body.imageBase64.trim().length > 0
      ? {
          inlineData: {
            mimeType: body.imageMimeType || 'image/jpeg',
            data: body.imageBase64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, ''),
          },
        }
      : null;

  const buildContents = (withTransitContext: boolean) => {
    const prompt = withTransitContext
      ? `You are PETH, a Pune Metro local heritage and transit guide.
${languageDirective(language)}
Transit context:
${ctxParts.join('\n')}

User question: "${body.question}"
${imagePart ? 'An image snapped out of the metro window or station is attached. Identify the visible Pune landmark/building/area if visible and answer accurately.' : ''}

Give a concise, helpful answer (2-4 sentences) grounded in real Pune facts and provide short thenSummary/nowSummary if relevant.
Return strict JSON: { "answer": string, "thenSummary": string, "nowSummary": string, "confidence": "high" | "medium" | "low" }.`
      : `Answer this question about Pune purely from memory without live search or maps tools.
${languageDirective(language)}
Question: "${body.question}"
${imagePart ? 'An image is attached.' : ''}
Note if you are uncertain about exact modern exit details. Return strict JSON: { "answer": string, "thenSummary": string, "nowSummary": string, "confidence": "high" | "medium" | "low" }.`;

    if (imagePart) {
      return [{ text: prompt }, imagePart];
    }
    return prompt;
  };

  const runGrounded = async (): Promise<AskAnswerBlock> => {
    const startMs = Date.now();
    const { response, modelUsed, usedTools } = await generateWithResilience({
      contents: buildContents(true),
      lat: body.lat,
      lng: body.lng,
      jsonSchema: ASK_SCHEMA,
      enableGrounding: true,
    });

    const rawText = response.text ?? '';
    let parsed: {
      answer?: string;
      thenSummary?: string;
      nowSummary?: string;
      confidence?: 'high' | 'medium' | 'low';
    };
    try {
      parsed = parseJsonLenient(rawText);
    } catch {
      parsed = { answer: rawText.trim(), confidence: 'medium' };
    }

    const sources = extractGroundingSources(
      response.candidates?.[0]?.groundingMetadata?.groundingChunks
    );

    return {
      answer: parsed.answer?.trim() || rawText.trim(),
      thenSummary: parsed.thenSummary?.trim() || undefined,
      nowSummary: parsed.nowSummary?.trim() || undefined,
      confidence:
        parsed.confidence === 'high' || parsed.confidence === 'low' ? parsed.confidence : 'medium',
      sources,
      modelUsed,
      latencyMs: Date.now() - startMs,
      usedTools,
    };
  };

  const runUngrounded = async (): Promise<AskAnswerBlock> => {
    const startMs = Date.now();
    const { response, modelUsed } = await generateWithResilience({
      contents: buildContents(false),
      jsonSchema: ASK_SCHEMA,
      enableGrounding: false,
    });

    const rawText = response.text ?? '';
    let parsed: {
      answer?: string;
      thenSummary?: string;
      nowSummary?: string;
      confidence?: 'high' | 'medium' | 'low';
    };
    try {
      parsed = parseJsonLenient(rawText);
    } catch {
      parsed = { answer: rawText.trim(), confidence: 'low' };
    }

    return {
      answer: parsed.answer?.trim() || rawText.trim(),
      thenSummary: parsed.thenSummary?.trim() || undefined,
      nowSummary: parsed.nowSummary?.trim() || undefined,
      confidence:
        parsed.confidence === 'high' || parsed.confidence === 'medium' ? parsed.confidence : 'low',
      sources: [],
      modelUsed,
      latencyMs: Date.now() - startMs,
      usedTools: [],
    };
  };

  if (body.receiptsMode) {
    const [grounded, ungrounded] = await Promise.all([runGrounded(), runUngrounded()]);
    return { grounded, ungrounded };
  }

  const grounded = await runGrounded();
  return { grounded };
}

export interface NearbyRequestBody {
  stationId: string;
  stationName: string;
  lat: number;
  lng: number;
  radiusMeters: number;
  category: string;
  language: Language;
  customQuery?: string;
  commuterMode?: CommuterMode;
}

export interface NearbyPlaceResult {
  name: string;
  category: string;
  distanceText: string;
  walkMinutes: number;
  openStatus: string;
  whyRelevant: string;
  mapsUrl: string;
  placeId?: string;
}

export interface NearbyResultPayload {
  summary: string;
  places: NearbyPlaceResult[];
  groundingSources: GroundingSource[];
  modelUsed: string;
  latencyMs: number;
}

const NEARBY_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    summary: { type: Type.STRING },
    places: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          category: { type: Type.STRING },
          distanceText: { type: Type.STRING },
          walkMinutes: { type: Type.NUMBER },
          openStatus: { type: Type.STRING },
          whyRelevant: { type: Type.STRING },
          mapsUrl: { type: Type.STRING },
          placeId: { type: Type.STRING },
        },
        required: [
          'name',
          'category',
          'distanceText',
          'walkMinutes',
          'openStatus',
          'whyRelevant',
          'mapsUrl',
        ],
      },
    },
  },
  required: ['summary', 'places'],
};

async function optionalPlacesEnrichment(
  lat: number,
  lng: number,
  radiusMeters: number,
  keyword: string
): Promise<Array<{ name: string; placeId?: string; openNow?: boolean }>> {
  const mapsKey = process.env.GOOGLE_MAPS_API_KEY?.trim();
  if (!mapsKey) return [];

  try {
    const url = new URL('https://maps.googleapis.com/maps/api/place/nearbysearch/json');
    url.searchParams.set('location', `${lat},${lng}`);
    url.searchParams.set('radius', String(Math.min(5000, Math.max(200, radiusMeters))));
    url.searchParams.set('keyword', keyword);
    url.searchParams.set('key', mapsKey);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(url.toString(), { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return [];
    const data = (await res.json()) as {
      results?: Array<{
        name?: string;
        place_id?: string;
        opening_hours?: { open_now?: boolean };
      }>;
    };
    return (data.results ?? []).slice(0, 6).map((r) => ({
      name: r.name || '',
      placeId: r.place_id,
      openNow: r.opening_hours?.open_now,
    }));
  } catch {
    return [];
  }
}

export async function findNearbyPlaces(body: NearbyRequestBody): Promise<NearbyResultPayload> {
  const startMs = Date.now();
  const language: Language = body.language === 'hi' || body.language === 'mr' ? body.language : 'en';
  const radius = Math.min(5000, Math.max(150, Number(body.radiusMeters) || 500));
  const queryFocus = body.customQuery?.trim()
    ? `${body.category} — specifically: "${body.customQuery.trim()}"`
    : body.category;

  const placesHints = await optionalPlacesEnrichment(
    body.lat,
    body.lng,
    radius,
    body.customQuery?.trim() || body.category
  );

  const depthInstruction =
    body.commuterMode === 'daily'
      ? 'Keep orientation summary crisp (1-2 practical sentences with exit & walking minutes).'
      : 'Make the orientation summary warm and helpful (2-3 sentences blending local Pune context and walking direction from the station).';

  const prompt = `You are PETH, an accurate Pune Metro exit orientation & neighborhood discovery guide.
${languageDirective(language)}
${depthInstruction}

The rider just exited at "${body.stationName}" (ID: ${body.stationId}), located near coordinates (${body.lat.toFixed(5)}, ${body.lng.toFixed(5)}) in Pune, India.
Search radius: ${radius} meters.
Requested filter/query: ${queryFocus}.
${placesHints.length > 0 ? `Verified Google Places hints nearby: ${JSON.stringify(placesHints)}` : ''}

CRITICAL ACCURACY RULES:
- Use Google Maps & Google Search grounding to list ONLY real, existing places within ~${radius}m of ${body.stationName} in Pune.
- NEVER invent fake names, fake addresses, or fake place IDs. If fewer places exist inside ${radius}m, return only the real ones you can verify (3 to 5 places).
- For mapsUrl, use a Google Maps URL from grounding if available, or "https://www.google.com/maps/search/?api=1&query=" + URL-encoded place name & Pune.

Return strict JSON:
{
  "summary": "Short spoken-ready walking orientation summary in ${language}",
  "places": [
    {
      "name": "Real place name",
      "category": "${body.category}",
      "distanceText": "e.g. 320 m",
      "walkMinutes": 4,
      "openStatus": "e.g. Open now / Check hours",
      "whyRelevant": "Short 1-sentence note on why it matches the rider's request in ${language}",
      "mapsUrl": "https://maps.google.com/...",
      "placeId": ""
    }
  ]
}`;

  const { response, modelUsed } = await generateWithResilience({
    contents: prompt,
    lat: body.lat,
    lng: body.lng,
    jsonSchema: NEARBY_SCHEMA,
    enableGrounding: true,
  });

  const rawText = response.text ?? '';
  const parsed = parseJsonLenient<{
    summary?: string;
    places?: NearbyPlaceResult[];
  }>(rawText);

  const groundingSources = extractGroundingSources(
    response.candidates?.[0]?.groundingMetadata?.groundingChunks
  );

  const places: NearbyPlaceResult[] = Array.isArray(parsed.places)
    ? parsed.places
        .filter((p) => p && typeof p.name === 'string' && p.name.trim().length > 0)
        .map((p) => {
          const cleanName = p.name.trim();
          const matchingHint = placesHints.find(
            (h) => h.name && h.name.toLowerCase() === cleanName.toLowerCase()
          );
          const matchingMapChunk = groundingSources.find(
            (s) => s.kind === 'maps' && s.title.toLowerCase().includes(cleanName.toLowerCase())
          );
          const fallbackUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
            `${cleanName}, Pune`
          )}`;
          return {
            name: cleanName,
            category: p.category || body.category,
            distanceText: p.distanceText || `${Math.round(radius * 0.6)} m`,
            walkMinutes:
              typeof p.walkMinutes === 'number' && Number.isFinite(p.walkMinutes)
                ? Math.max(1, Math.round(p.walkMinutes))
                : 5,
            openStatus: p.openStatus || 'Check hours',
            whyRelevant: p.whyRelevant || '',
            mapsUrl:
              p.mapsUrl && p.mapsUrl.startsWith('http')
                ? p.mapsUrl
                : matchingMapChunk?.uri || fallbackUrl,
            placeId: p.placeId || matchingHint?.placeId || matchingMapChunk?.placeId || undefined,
          };
        })
    : [];

  return {
    summary: parsed.summary?.trim() || `${body.stationName} area overview`,
    places,
    groundingSources,
    modelUsed,
    latencyMs: Date.now() - startMs,
  };
}

