import { GoogleGenAI, Type } from '@google/genai';
import type { Request, Response } from 'express';
import {
  AiBeatArrangementSchema,
  GenerateBeatRequestSchema,
} from '../src/schemas/music.ts';

const MODE_DIRECTIVES: Record<string, string> = {
  generate: 'Compose a fresh, cohesive 16-step musical arrangement matching the prompt.',
  regenerate: 'Reimagine the same vibe with new rhythmic syncopation and melodic phrasing.',
  surprise: 'Create an unexpected, crowd-pleasing genre crossover groove (e.g., Desi Fusion meets Cyberpunk or Afro House).',
  energy_up: 'Increase energy, tighten the kick/hat drive, boost BPM slightly, and add punchier synth accents.',
  chill: 'Lower BPM into a relaxed 78–102 BPM groove, soften percussion density, and warm up low-pass filtering.',
  add_bass: 'Emphasize a rich, syncopated sub-bass line locking tightly with the kick drum.',
  simplify: 'Strip back busy percussive hits into a clean, spacious pocket groove.',
  remix: 'Keep the core key/tempo spirit while flipping the rhythmic feel and melodic hook.',
};

const SYSTEM_INSTRUCTION = `You are VibeSync 360's AI Vibe Architect, a master electronic and South Asian fusion music producer.
Return ONLY valid JSON matching the exact schema.
Rules:
- Every pattern array (kick, snare, hihat, clap, perc, bass, piano, synth) MUST have exactly 16 boolean elements.
- Every velocity array MUST have exactly 16 numbers between 0.1 and 1.0.
- bassNotes MUST have exactly 16 scientific pitch strings in octave 1 or 2 (e.g. "C2", "G1", "D#2").
- melodyNotes MUST have exactly 16 scientific pitch strings in octave 3, 4, or 5 (e.g. "C4", "E4", "G4").
- BPM must be between 60 and 180.
- For Desi Fusion / Karachi / South Asian prompts, prefer soundPack "desi", scale "bhairav" or "phrygian", syncopated tabla/dhol perc hits, and visualTheme "karachi-gold" or "neon-magenta".
- Make rhythms genuinely musical, groovy, and danceable—never random noise.`;

const boolArray16Schema = {
  type: Type.ARRAY,
  items: { type: Type.BOOLEAN },
};

const numArray16Schema = {
  type: Type.ARRAY,
  items: { type: Type.NUMBER },
};

const strArray16Schema = {
  type: Type.ARRAY,
  items: { type: Type.STRING },
};

const RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    projectTitle: { type: Type.STRING },
    genre: { type: Type.STRING },
    bpm: { type: Type.NUMBER },
    key: { type: Type.STRING },
    scale: { type: Type.STRING },
    soundPack: { type: Type.STRING },
    swing: { type: Type.NUMBER },
    visualTheme: { type: Type.STRING },
    energyLevel: { type: Type.INTEGER },
    explanation: { type: Type.STRING },
    patterns: {
      type: Type.OBJECT,
      properties: {
        kick: boolArray16Schema,
        snare: boolArray16Schema,
        hihat: boolArray16Schema,
        clap: boolArray16Schema,
        perc: boolArray16Schema,
        bass: boolArray16Schema,
        piano: boolArray16Schema,
        synth: boolArray16Schema,
      },
      required: ['kick', 'snare', 'hihat', 'clap', 'perc', 'bass', 'piano', 'synth'],
    },
    velocities: {
      type: Type.OBJECT,
      properties: {
        kick: numArray16Schema,
        snare: numArray16Schema,
        hihat: numArray16Schema,
        clap: numArray16Schema,
        perc: numArray16Schema,
        bass: numArray16Schema,
        piano: numArray16Schema,
        synth: numArray16Schema,
      },
      required: ['kick', 'snare', 'hihat', 'clap', 'perc', 'bass', 'piano', 'synth'],
    },
    bassNotes: strArray16Schema,
    melodyNotes: strArray16Schema,
    effects: {
      type: Type.OBJECT,
      properties: {
        reverbWet: { type: Type.NUMBER },
        delayWet: { type: Type.NUMBER },
        distortion: { type: Type.NUMBER },
        lowpassHz: { type: Type.NUMBER },
        highpassHz: { type: Type.NUMBER },
      },
      required: ['reverbWet', 'delayWet', 'distortion', 'lowpassHz', 'highpassHz'],
    },
  },
  required: [
    'projectTitle',
    'genre',
    'bpm',
    'key',
    'scale',
    'soundPack',
    'swing',
    'visualTheme',
    'energyLevel',
    'explanation',
    'patterns',
    'velocities',
    'bassNotes',
    'melodyNotes',
    'effects',
  ],
};

export async function handleGenerateBeat(req: Request, res: Response): Promise<void> {
  const parsedBody = GenerateBeatRequestSchema.safeParse(req.body);
  if (!parsedBody.success) {
    res.status(400).json({
      ok: false,
      code: 'BAD_REQUEST',
      error: parsedBody.error.issues[0]?.message ?? 'Invalid request payload',
    });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    res.status(503).json({
      ok: false,
      code: 'NO_API_KEY',
      error:
        'GEMINI_API_KEY is not configured in environment secrets. You can apply a local preset fallback instead.',
    });
    return;
  }

  const { prompt, mode, currentContext } = parsedBody.data;
  const model = process.env.GEMINI_MODEL?.trim() || 'gemini-4-hydrogen';

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const userMessage = [
    `Action Mode: ${mode} (${MODE_DIRECTIVES[mode] ?? MODE_DIRECTIVES.generate})`,
    `User Prompt: ${prompt || 'Create a high-energy DevFest groove'}`,
    currentContext
      ? `Current Context: title="${currentContext.title ?? ''}", genre="${currentContext.genre ?? ''}", bpm=${currentContext.bpm ?? 120}, key=${currentContext.key ?? 'C'}, scale=${currentContext.scale ?? 'minor'}, energy=${currentContext.energyLevel ?? 7}`
      : '',
  ]
    .filter(Boolean)
    .join('\n');

  try {
    const response = await ai.models.generateContent({
      model,
      contents: userMessage,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: 'application/json',
        responseSchema: RESPONSE_SCHEMA,
      },
    });

    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      res.status(502).json({
        ok: false,
        code: 'AI_EMPTY_RESPONSE',
        error: 'Gemini returned an empty response.',
      });
      return;
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(rawText);
    } catch {
      res.status(502).json({
        ok: false,
        code: 'INVALID_JSON',
        error: 'Gemini output could not be parsed as JSON.',
      });
      return;
    }

    const validated = AiBeatArrangementSchema.safeParse(parsedJson);
    if (!validated.success) {
      res.status(422).json({
        ok: false,
        code: 'INVALID_SCHEMA',
        error: `AI response failed musical validation: ${validated.error.issues[0]?.message ?? 'schema mismatch'}`,
      });
      return;
    }

    res.json({
      ok: true,
      source: 'gemini',
      model,
      arrangement: validated.data,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Upstream Gemini request failed';
    res.status(502).json({
      ok: false,
      code: 'AI_UPSTREAM_ERROR',
      error: message,
    });
  }
}
