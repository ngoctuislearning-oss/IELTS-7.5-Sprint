import express from 'express';
import type { Request, Response } from 'express';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

export const PRIMARY_MODEL = 'gemini-3.1-flash-lite';
export const FALLBACK_MODEL = 'gemini-4-hydrogen';
const TRANSCRIBE_MODEL = 'gemini-3.5-transcribe';
const modelCooldownUntil = new Map<string, number>();
let transcribeAvailable = true;

const ALLOWED_AUDIO_MIMES = new Set([
  'audio/webm',
  'audio/webm;codecs=opus',
  'audio/wav',
  'audio/wave',
  'audio/mp3',
  'audio/mpeg',
  'audio/ogg',
  'audio/ogg;codecs=opus',
  'audio/mp4',
  'audio/aac',
]);

function getAIClient(): GoogleGenAI {
  const apiKey = (process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY || '').trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured on the server. Please add it in Settings > Secrets (or Vercel Environment Variables).');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getErrorStatus(err: unknown): number | undefined {
  if (typeof err === 'object' && err !== null) {
    const anyErr = err as { status?: number; code?: number; message?: string };
    if (typeof anyErr.status === 'number') return anyErr.status;
    if (typeof anyErr.code === 'number') return anyErr.code;
    if (typeof anyErr.message === 'string') {
      if (anyErr.message.includes('404') || anyErr.message.includes('NOT_FOUND')) return 404;
      if (anyErr.message.includes('429') || anyErr.message.includes('RESOURCE_EXHAUSTED')) return 429;
      if (anyErr.message.includes('403') || anyErr.message.includes('PERMISSION_DENIED')) return 403;
      if (anyErr.message.includes('API_KEY_INVALID')) return 400;
    }
  }
  return undefined;
}

function formatClientError(err: unknown): { status: number; message: string } {
  const status = getErrorStatus(err);
  const rawMessage = err instanceof Error ? err.message : 'Unexpected server error';

  if (status === 403 || rawMessage.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      message: 'Gemini API authentication failed. Please verify GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (status === 429) {
    return {
      status: 429,
      message: 'API rate or daily free-tier quota limit reached. Please wait a moment, or select a billing-enabled API key in Settings > Secrets to increase your quota.',
    };
  }
  if (status === 404) {
    return {
      status: 404,
      message: `Gemini model not found (404): ${rawMessage}`,
    };
  }
  if (rawMessage.includes('GEMINI_API_KEY is not configured')) {
    return { status: 500, message: rawMessage };
  }
  return {
    status: status && status >= 400 && status < 600 ? status : 500,
    message: rawMessage,
  };
}

async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function generateJsonWithGemini<T>(params: {
  contents: unknown;
  systemInstruction: string;
  responseSchema: unknown;
}): Promise<T> {
  const ai = getAIClient();
  const now = Date.now();
  const candidates = [PRIMARY_MODEL, FALLBACK_MODEL].filter(
    (m) => (modelCooldownUntil.get(m) ?? 0) <= now
  );
  const modelsToTry = candidates.length > 0 ? candidates : [PRIMARY_MODEL, FALLBACK_MODEL];

  let lastError: unknown;
  const errorTrace: string[] = [];
  for (const model of modelsToTry) {
    let useThinkingConfig = model.startsWith('gemini-3') || model.startsWith('gemini-4');
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const config: Record<string, unknown> = {
          systemInstruction: params.systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: params.responseSchema as never,
        };
        if (useThinkingConfig) {
          config.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
        }

        const response = await ai.models.generateContent({
          model,
          contents: params.contents as never,
          config: config as never,
        });
        const rawText = (response.text ?? '').trim();
        if (!rawText) {
          throw new Error('Empty response received from AI model.');
        }
        const cleaned = rawText
          .replace(/^```(?:json)?\s*/i, '')
          .replace(/\s*```$/i, '')
          .trim();
        const parsed = JSON.parse(cleaned);
        if (Array.isArray(parsed) && parsed.length === 1 && typeof parsed[0] === 'object' && parsed[0] !== null) {
          return parsed[0] as T;
        }
        if (typeof parsed !== 'object' || parsed === null) {
          throw new Error('AI returned an unexpected non-object JSON payload.');
        }
        return parsed as T;
      } catch (err) {
        lastError = err;
        const status = getErrorStatus(err);
        const msg = err instanceof Error ? err.message : '';
        errorTrace.push(`${model}(${status ?? 'err'}): ${msg.slice(0, 180)}`);

        const isDailyQuota =
          status === 429 &&
          (msg.includes('PerDay') || msg.includes('free_tier_requests'));
        if (status === 404 || isDailyQuota) {
          modelCooldownUntil.set(model, Date.now() + 15 * 60 * 1000);
          break;
        }
        if ((status === 400 || msg.includes('thinking')) && useThinkingConfig) {
          useThinkingConfig = false;
          continue;
        }
        if ((status === 429 || status === 503 || status === 500) && attempt === 0) {
          await sleep(900);
          continue;
        }
        if (status === 403) {
          throw err;
        }
        break;
      }
    }
  }
  console.error(`[Gemini Error] All models failed: ${errorTrace.join(' | ')}`);
  if (errorTrace.length > 1 && lastError instanceof Error) {
    lastError.message = errorTrace.join(' | ');
  }
  throw lastError;
}

function clampDay(day: unknown): number {
  const n = Number(day);
  if (!Number.isFinite(n) || n < 1 || n > 90) return 1;
  return Math.floor(n);
}

function clampPhase(phase: unknown): 1 | 2 | 3 {
  const n = Number(phase);
  if (n === 2) return 2;
  if (n === 3) return 3;
  return 1;
}

function phaseGuidance(phase: 1 | 2 | 3): string {
  if (phase === 1) {
    return 'Phase 1 (Days 1-30, Target Band 5.5-6.0): Focus on eliminating ending-sound drops, stabilizing word stress, fixing basic grammar slips (tenses, articles, subject-verb agreement), and building clear paragraph/answer templates.';
  }
  if (phase === 2) {
    return 'Phase 2 (Days 31-60, Target Band 6.5-7.0): Focus on upgrading everyday phrasing to Band 7+ collocations, connected speech, sustained 2-minute Part 2 monologues + Part 3 abstract reasoning, full timed essays, and Reading/Listening distractors.';
  }
  return 'Phase 3 (Days 61-90, Target Band 7.5): Focus on full exam conditioning, sharp nuanced argumentation, C1/C2 precision, error-log elimination, and rapid active recall.';
}

const sanitizeHighlights = (items: unknown) =>
  (Array.isArray(items) ? items : [])
    .filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null)
    .map((item) => ({
      original: String(item.original ?? ''),
      upgraded: String(item.upgraded ?? ''),
      reason: String(item.reason ?? ''),
      ipa: String(item.ipa ?? ''),
      synonyms: Array.isArray(item.synonyms)
        ? item.synonyms.map((s) => String(s))
        : typeof item.synonyms === 'string'
          ? item.synonyms.split(',').map((s) => s.trim()).filter(Boolean)
          : [],
      example: String(item.example ?? ''),
    }))
    .filter((h) => h.upgraded.trim().length > 0);

const sanitizeIssues = (items: unknown) =>
  (Array.isArray(items) ? items : [])
    .filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null)
    .map((item) => ({
      word: String(item.word ?? ''),
      userAttempt: String(item.userAttempt ?? ''),
      targetIPA: String(item.targetIPA ?? ''),
      tip: String(item.tip ?? ''),
    }))
    .filter((i) => i.word.trim().length > 0);

function parseSpeakingRequest(req: Request) {
  const audioBase64 = typeof req.body?.audioBase64 === 'string' ? req.body.audioBase64 : '';
  const mimeTypeRaw = typeof req.body?.mimeType === 'string' ? req.body.mimeType.toLowerCase().trim() : 'audio/webm';
  const baseMime = mimeTypeRaw.split(';')[0].trim();

  if (!audioBase64 || audioBase64.length < 100) {
    return { error: 'Recorded audio is empty or too short. Please record at least a few seconds.', status: 400 as const };
  }
  if (!ALLOWED_AUDIO_MIMES.has(mimeTypeRaw) && !ALLOWED_AUDIO_MIMES.has(baseMime)) {
    return { error: `Unsupported audio format: ${mimeTypeRaw}`, status: 400 as const };
  }

  const day = clampDay(req.body?.day);
  const phase = clampPhase(req.body?.phase);
  const part = [1, 2, 3].includes(Number(req.body?.part)) ? Number(req.body.part) : 2;
  const promptText = typeof req.body?.prompt === 'string' ? req.body.prompt.slice(0, 1200) : 'IELTS Speaking prompt';

  return {
    audioPart: {
      inlineData: {
        mimeType: baseMime,
        data: audioBase64,
      },
    },
    day,
    phase,
    part,
    promptText,
  };
}

async function transcribeAudioFast(audioPart: { inlineData: { mimeType: string; data: string } }): Promise<string> {
  if (!transcribeAvailable) return '';
  const ai = getAIClient();
  const prompt = {
    text: 'Transcribe this IELTS Speaking audio verbatim in English. Include exact words spoken without commentary. Return only the transcript text.',
  };

  try {
    const res = await ai.models.generateContent({
      model: TRANSCRIBE_MODEL,
      contents: [{ role: 'user', parts: [audioPart, prompt] }] as never,
    });
    return (res.text ?? '').trim();
  } catch (err) {
    const status = getErrorStatus(err);
    if (status === 404 || status === 400) {
      transcribeAvailable = false;
    } else if (status === 403) {
      throw err;
    }
    return '';
  }
}

async function analyzeSpeakingAudioLean(params: {
  audioPart: { inlineData: { mimeType: string; data: string } };
  part: number;
  day: number;
  phase: 1 | 2 | 3;
  promptText: string;
}) {
  const textPart = {
    text: `Evaluate this IELTS Speaking Part ${params.part} audio (Day ${params.day}, ${phaseGuidance(params.phase)}).
Prompt: "${params.promptText}"

Respond concisely in clear English (keep strings tight and high-ROI):
1. transcript: Verbatim English transcript of what the speaker said (or empty string if no speech detected).
2. Pronunciation & Delivery: catch dropped endings (/s/, /z/, /t/, /d/, /ed/, /θ/), word stress, or flat intonation. Give 2–3 key issues with IPA and a <=15-word tip.
3. Score 4 IELTS criteria realistically (4.5–9.0 in 0.5 steps) + Overall Band, with 1 concise sentence (<=22 words) per criterion.
4. Write a crisp Band 7.5–8.0 Enhanced Version keeping the learner's exact original ideas intact.
5. Give 3 high-impact phrase highlights (original -> upgraded, <=14-word reason, IPA, 2–3 synonyms, 1 concise IELTS example).
6. Provide a targeted microLesson (title, weaknessTargeted, ruleExplanation, 2 short weakOrTrap -> strongOrFix examples, quickCheckTip) addressing the single biggest grammar/lexical/fluency gap in this answer.
7. Provide pronunciationCoach: phoneticFocus (e.g. "Final /t/ & /d/ + Consonant-Vowel Linking"), pronounceVsElideRule (when to articulate endings crisply vs link/elide smoothly in connected speech), intonationPattern (rising/falling tone & content-word stress), and 2 short shadowing practiceSentences (sentence + brief focusNote).`,
  };

  return generateJsonWithGemini<Record<string, unknown>>({
    systemInstruction:
      'You are a strict, encouraging IELTS 8.5+ Speaking Examiner. Evaluate audio honestly, keep feedback crisp and concise, and never invent ideas the speaker did not express.',
    contents: [{ role: 'user', parts: [params.audioPart, textPart] }],
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        transcript: { type: Type.STRING },
        pronunciation: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            intonationAndStress: { type: Type.STRING },
            issues: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  word: { type: Type.STRING },
                  userAttempt: { type: Type.STRING },
                  targetIPA: { type: Type.STRING },
                  tip: { type: Type.STRING },
                },
                required: ['word', 'userAttempt', 'targetIPA', 'tip'],
              },
            },
          },
          required: ['summary', 'intonationAndStress', 'issues'],
        },
        scores: {
          type: Type.OBJECT,
          properties: {
            overall: { type: Type.NUMBER },
            fluencyCoherence: { type: Type.NUMBER },
            lexicalResource: { type: Type.NUMBER },
            grammaticalRange: { type: Type.NUMBER },
            pronunciation: { type: Type.NUMBER },
          },
          required: ['overall', 'fluencyCoherence', 'lexicalResource', 'grammaticalRange', 'pronunciation'],
        },
        criteriaFeedback: {
          type: Type.OBJECT,
          properties: {
            fluency: { type: Type.STRING },
            lexical: { type: Type.STRING },
            grammar: { type: Type.STRING },
            pronunciation: { type: Type.STRING },
          },
          required: ['fluency', 'lexical', 'grammar', 'pronunciation'],
        },
        enhancedVersion: {
          type: Type.OBJECT,
          properties: {
            text: { type: Type.STRING },
            highlights: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  original: { type: Type.STRING },
                  upgraded: { type: Type.STRING },
                  reason: { type: Type.STRING },
                  ipa: { type: Type.STRING },
                  synonyms: { type: Type.ARRAY, items: { type: Type.STRING } },
                  example: { type: Type.STRING },
                },
                required: ['original', 'upgraded', 'reason', 'ipa', 'synonyms', 'example'],
              },
            },
          },
          required: ['text', 'highlights'],
        },
        microLesson: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            weaknessTargeted: { type: Type.STRING },
            ruleExplanation: { type: Type.STRING },
            examples: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  label: { type: Type.STRING },
                  weakOrTrap: { type: Type.STRING },
                  strongOrFix: { type: Type.STRING },
                },
                required: ['label', 'weakOrTrap', 'strongOrFix'],
              },
            },
            quickCheckTip: { type: Type.STRING },
          },
          required: ['title', 'weaknessTargeted', 'ruleExplanation', 'examples', 'quickCheckTip'],
        },
        pronunciationCoach: {
          type: Type.OBJECT,
          properties: {
            phoneticFocus: { type: Type.STRING },
            pronounceVsElideRule: { type: Type.STRING },
            intonationPattern: { type: Type.STRING },
            practiceSentences: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  sentence: { type: Type.STRING },
                  focusNote: { type: Type.STRING },
                },
                required: ['sentence', 'focusNote'],
              },
            },
          },
          required: ['phoneticFocus', 'pronounceVsElideRule', 'intonationPattern', 'practiceSentences'],
        },
      },
      required: [
        'transcript',
        'pronunciation',
        'scores',
        'criteriaFeedback',
        'enhancedVersion',
        'microLesson',
        'pronunciationCoach',
      ],
    },
  });
}

function sanitizeMicroLesson(raw: unknown) {
  if (typeof raw !== 'object' || raw === null) return undefined;
  const obj = raw as Record<string, unknown>;
  const title = typeof obj.title === 'string' ? obj.title.trim() : '';
  const ruleExplanation = typeof obj.ruleExplanation === 'string' ? obj.ruleExplanation.trim() : '';
  if (!title && !ruleExplanation) return undefined;
  const examples = (Array.isArray(obj.examples) ? obj.examples : [])
    .filter((ex): ex is Record<string, unknown> => typeof ex === 'object' && ex !== null)
    .map((ex) => ({
      label: String(ex.label ?? 'Example'),
      weakOrTrap: String(ex.weakOrTrap ?? ''),
      strongOrFix: String(ex.strongOrFix ?? ''),
    }))
    .slice(0, 3);
  return {
    title: title || 'Targeted Grammar & Cohesion Rule',
    weaknessTargeted: typeof obj.weaknessTargeted === 'string' ? obj.weaknessTargeted : 'Accuracy Upgrade',
    ruleExplanation,
    examples,
    quickCheckTip: typeof obj.quickCheckTip === 'string' ? obj.quickCheckTip : '',
  };
}

function sanitizePronunciationCoach(raw: unknown) {
  if (typeof raw !== 'object' || raw === null) return undefined;
  const obj = raw as Record<string, unknown>;
  const phoneticFocus = typeof obj.phoneticFocus === 'string' ? obj.phoneticFocus.trim() : '';
  const pronounceVsElideRule =
    typeof obj.pronounceVsElideRule === 'string' ? obj.pronounceVsElideRule.trim() : '';
  const intonationPattern =
    typeof obj.intonationPattern === 'string' ? obj.intonationPattern.trim() : '';
  if (!phoneticFocus && !pronounceVsElideRule) return undefined;
  const practiceSentences = (Array.isArray(obj.practiceSentences) ? obj.practiceSentences : [])
    .filter((p): p is Record<string, unknown> => typeof p === 'object' && p !== null)
    .map((p) => ({
      sentence: String(p.sentence ?? '').trim(),
      focusNote: String(p.focusNote ?? '').trim(),
    }))
    .filter((p) => p.sentence.length > 0)
    .slice(0, 3);
  return {
    phoneticFocus: phoneticFocus || 'Final Consonants & Connected Speech',
    pronounceVsElideRule: String(pronounceVsElideRule || ''),
    intonationPattern,
    practiceSentences,
  };
}

function normalizeSpeakingEvaluation(transcriptText: string, raw: Record<string, unknown>) {
  const rawScores = (raw.scores ?? raw.bandScores ?? {}) as Record<string, unknown>;
  const toBand = (v: unknown, fallback = 5.5): number => {
    const n = Number(v);
    return Number.isFinite(n) && n >= 0 && n <= 9 ? n : fallback;
  };
  const fc = toBand(rawScores.fluencyCoherence ?? rawScores.fluency);
  const lr = toBand(rawScores.lexicalResource ?? rawScores.lexical);
  const gr = toBand(rawScores.grammaticalRange ?? rawScores.grammar);
  const pr = toBand(rawScores.pronunciation);
  const ov = toBand(rawScores.overall, Math.round(((fc + lr + gr + pr) / 4) * 2) / 2);

  const rawPron = (raw.pronunciation ?? {}) as Record<string, unknown>;
  const rawFeedback = (raw.criteriaFeedback ?? {}) as Record<string, unknown>;
  const rawEnhanced = (raw.enhancedVersion ?? {}) as Record<string, unknown>;
  const finalTranscript =
    transcriptText.trim() ||
    (typeof raw.transcript === 'string' ? raw.transcript.trim() : '');

  return {
    transcript: finalTranscript ? finalTranscript : '(No clear speech detected in recording.)',
    pronunciation: {
      summary: typeof rawPron.summary === 'string' ? rawPron.summary : 'Pronunciation feedback generated.',
      intonationAndStress: typeof rawPron.intonationAndStress === 'string' ? rawPron.intonationAndStress : '',
      issues: sanitizeIssues(rawPron.issues),
    },
    scores: {
      overall: ov,
      fluencyCoherence: fc,
      lexicalResource: lr,
      grammaticalRange: gr,
      pronunciation: pr,
    },
    criteriaFeedback: {
      fluency: typeof rawFeedback.fluency === 'string' ? rawFeedback.fluency : '',
      lexical: typeof rawFeedback.lexical === 'string' ? rawFeedback.lexical : '',
      grammar: typeof rawFeedback.grammar === 'string' ? rawFeedback.grammar : '',
      pronunciation: typeof rawFeedback.pronunciation === 'string' ? rawFeedback.pronunciation : '',
    },
    enhancedVersion: {
      text: typeof rawEnhanced.text === 'string' ? rawEnhanced.text : '',
      highlights: sanitizeHighlights(rawEnhanced.highlights),
    },
    microLesson: sanitizeMicroLesson(raw.microLesson),
    pronunciationCoach: sanitizePronunciationCoach(raw.pronunciationCoach),
  };
}

export function createApiRouter(): express.Router {
  const router = express.Router();

  router.get('/health', (_req: Request, res: Response) => {
    res.json({ ok: true, model: PRIMARY_MODEL });
  });

  // 1. Generate Daily Lesson Pack
  router.post('/daily-lesson', async (req: Request, res: Response) => {
    try {
      const day = clampDay(req.body?.day);
      const phase = clampPhase(req.body?.phase);
      const topic = typeof req.body?.topic === 'string' ? req.body.topic.slice(0, 160) : 'Education & Learning';
      const subTypes = Array.isArray(req.body?.subTypes)
        ? req.body.subTypes.map((s: unknown) => String(s).slice(0, 120)).join('; ')
        : '';

      const data = await generateJsonWithGemini({
        systemInstruction:
          'You are an IELTS 8.5+ Curriculum Architect. Write exclusively in crisp, natural English. Design realistic, high-ROI study material calibrated to a 2-hour daily cap.',
        contents: `Create a focused daily study pack for Day ${day} of 90.
${phaseGuidance(phase)}
Topic: "${topic}".
Scheduled Block Subtypes: ${subTypes}.
Include:
1. A concise warmupTip (1-2 sentences).
2. A grammarOrDeliveryTarget tailored to this phase (1-2 sentences).
3. Exactly 5 high-value Band 7.5+ targetExpressions (words, collocations, or sentence patterns) relevant to "${topic}", each with IPA, 2-4 natural synonyms, and an IELTS-level example sentence.
4. blockPrompts: a primaryPrompt for Block 1 and a secondaryFocus note for Block 2.`,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            warmupTip: { type: Type.STRING },
            grammarOrDeliveryTarget: { type: Type.STRING },
            targetExpressions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  term: { type: Type.STRING },
                  tag: { type: Type.STRING },
                  ipa: { type: Type.STRING },
                  synonyms: { type: Type.ARRAY, items: { type: Type.STRING } },
                  example: { type: Type.STRING },
                },
                required: ['term', 'tag', 'ipa', 'synonyms', 'example'],
              },
            },
            blockPrompts: {
              type: Type.OBJECT,
              properties: {
                primaryPrompt: { type: Type.STRING },
                secondaryFocus: { type: Type.STRING },
              },
              required: ['primaryPrompt', 'secondaryFocus'],
            },
          },
          required: ['warmupTip', 'grammarOrDeliveryTarget', 'targetExpressions', 'blockPrompts'],
        },
      });

      res.json({
        day,
        generatedAt: new Date().toISOString(),
        ...(data as object),
      });
    } catch (err) {
      const formatted = formatClientError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 2. Generate Speaking Prompt
  router.post('/speaking/generate-prompt', async (req: Request, res: Response) => {
    try {
      const day = clampDay(req.body?.day);
      const phase = clampPhase(req.body?.phase);
      const part = [1, 2, 3].includes(Number(req.body?.part)) ? Number(req.body.part) : 2;
      const topic = typeof req.body?.topic === 'string' ? req.body.topic.slice(0, 160) : 'Work & Careers';
      const defaultCount = part === 1 ? 4 : part === 2 ? 4 : 3;
      const requestedCount = Number(req.body?.questionCount);
      const count =
        Number.isFinite(requestedCount) && requestedCount >= 1 && requestedCount <= 6
          ? Math.floor(requestedCount)
          : defaultCount;
      const avoidQuestions: string[] = Array.isArray(req.body?.avoidQuestions)
        ? req.body.avoidQuestions
            .map((q: unknown) => String(q).trim().slice(0, 200))
            .filter(Boolean)
            .slice(0, 8)
        : [];
      const angle = typeof req.body?.angle === 'string' ? req.body.angle.trim().slice(0, 160) : '';

      const avoidBlock =
        avoidQuestions.length > 0
          ? `\nDo NOT repeat or closely paraphrase these previous questions:\n${avoidQuestions.map((q) => `- ${q}`).join('\n')}`
          : '';
      const angleBlock = angle ? `\nExplore this fresh angle or sub-theme: "${angle}".` : '';

      const data = await generateJsonWithGemini({
        systemInstruction:
          'You are an IELTS Speaking Examiner. Create authentic, conversational IELTS Speaking prompts in clear English calibrated to the learner phase. Output clean question strings in bullets without numbering prefixes like "1." or "Q1:".',
        contents: `Generate an IELTS Speaking Part ${part} task for Day ${day} (${phaseGuidance(phase)}).
Topic: "${topic}".${angleBlock}${avoidBlock}
If Part 1: give ${count} distinct, natural everyday interview questions in bullets (each designed for a 20–45 second individual answer) and a concise mainPrompt intro.
If Part 2: give a realistic cue card mainPrompt ("Describe ...") + 4 bullet points ("what/when/who/and explain why...") for 1-minute prep and 2-minute talk.
If Part 3: give ${count} abstract analytical discussion questions in bullets building on the topic (each designed for a 45–75 second developed answer).`,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            part: { type: Type.INTEGER },
            title: { type: Type.STRING },
            mainPrompt: { type: Type.STRING },
            bullets: { type: Type.ARRAY, items: { type: Type.STRING } },
            targetFocus: { type: Type.STRING },
          },
          required: ['part', 'title', 'mainPrompt', 'bullets', 'targetFocus'],
        },
      });

      res.json(data);
    } catch (err) {
      const formatted = formatClientError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 3. Evaluate Speaking Audio (Fast Parallel JSON)
  router.post('/speaking/evaluate', async (req: Request, res: Response) => {
    try {
      const parsed = parseSpeakingRequest(req);
      if ('error' in parsed) {
        res.status(parsed.status ?? 400).json({ error: parsed.error });
        return;
      }

      const [transcriptText, rawEval] = await Promise.all([
        transcribeAudioFast(parsed.audioPart).catch(() => ''),
        analyzeSpeakingAudioLean({
          audioPart: parsed.audioPart,
          part: parsed.part,
          day: parsed.day,
          phase: parsed.phase,
          promptText: parsed.promptText,
        }),
      ]);

      if (!rawEval.scores && !(rawEval.enhancedVersion as Record<string, unknown> | undefined)?.text) {
        res.status(502).json({
          error: 'Could not extract a complete evaluation from the audio. Please speak clearly for at least 5 seconds and try again.',
        });
        return;
      }

      res.json(normalizeSpeakingEvaluation(transcriptText, rawEval));
    } catch (err) {
      const formatted = formatClientError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 3b. Evaluate Speaking Audio (Progressive SSE Stream)
  router.post('/speaking/evaluate-stream', async (req: Request, res: Response) => {
    const parsed = parseSpeakingRequest(req);
    if ('error' in parsed) {
      res.status(parsed.status ?? 400).json({ error: parsed.error });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    let closed = false;
    res.on('close', () => {
      if (!res.writableFinished) {
        closed = true;
      }
    });

    const sendEvent = (event: string, data: unknown) => {
      if (closed || res.writableEnded) return;
      res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    };

    const heartbeat = setInterval(() => {
      if (!closed && !res.writableEnded) {
        res.write(': keepalive\n\n');
      }
    }, 8000);

    sendEvent('status', { stage: 'processing' });

    try {
      const transcribePromise = transcribeAudioFast(parsed.audioPart)
        .then((text) => {
          const clean = text.trim();
          if (clean) {
            sendEvent('transcript', { transcript: clean });
          }
          return clean;
        })
        .catch(() => '');

      const analysisPromise = analyzeSpeakingAudioLean({
        audioPart: parsed.audioPart,
        part: parsed.part,
        day: parsed.day,
        phase: parsed.phase,
        promptText: parsed.promptText,
      });

      const [transcriptText, rawEval] = await Promise.all([transcribePromise, analysisPromise]);

      if (!rawEval.scores && !(rawEval.enhancedVersion as Record<string, unknown> | undefined)?.text) {
        sendEvent('error', {
          message:
            'Could not extract a complete evaluation from the audio. Please speak clearly for at least 5 seconds and try again.',
        });
        if (!res.writableEnded) res.end();
        return;
      }

      sendEvent('evaluation', normalizeSpeakingEvaluation(transcriptText, rawEval));
      if (!res.writableEnded) res.end();
    } catch (err) {
      const formatted = formatClientError(err);
      sendEvent('error', { message: formatted.message });
      if (!res.writableEnded) res.end();
    } finally {
      clearInterval(heartbeat);
    }
  });

  // 4. Generate Writing Prompt (All 7 Task 1 Visual Formats + All 5 Task 2 Essay Types)
  router.post('/writing/generate-prompt', async (req: Request, res: Response) => {
    try {
      const day = clampDay(req.body?.day);
      const phase = clampPhase(req.body?.phase);
      const taskType = req.body?.taskType === 'task1' ? 'task1' : 'task2';
      const topic = typeof req.body?.topic === 'string' ? req.body.topic.slice(0, 160) : 'Education & Lifelong Learning';

      const task1Formats = ['line', 'bar', 'pie', 'table', 'process', 'map', 'mixed'] as const;
      const requestedT1 = typeof req.body?.task1Format === 'string' ? req.body.task1Format : 'auto';
      const chosenT1 = (task1Formats as readonly string[]).includes(requestedT1)
        ? (requestedT1 as (typeof task1Formats)[number])
        : task1Formats[(day + Math.floor(Math.random() * 7)) % task1Formats.length];

      const task2Types = ['opinion', 'discussion', 'advantages_disadvantages', 'problem_solution', 'two_part'] as const;
      const requestedT2 = typeof req.body?.task2Type === 'string' ? req.body.task2Type : 'auto';
      const chosenT2 = (task2Types as readonly string[]).includes(requestedT2)
        ? (requestedT2 as (typeof task2Types)[number])
        : task2Types[(day + Math.floor(Math.random() * 5)) % task2Types.length];

      if (taskType === 'task2') {
        const typeGuide: Record<string, string> = {
          opinion: 'Opinion (Agree/Disagree): "To what extent do you agree or disagree?"',
          discussion: 'Discussion: "Discuss both these views and give your own opinion."',
          advantages_disadvantages: 'Outweigh: "Do the advantages of this development outweigh the disadvantages?"',
          problem_solution: 'Causes/Problems & Solutions: "What are the main causes of this problem, and what solutions can be suggested?"',
          two_part: 'Two-Part Direct Questions: Ask two distinct direct questions (e.g., "Why is this happening? Is this a positive or negative development?").',
        };

        const data = await generateJsonWithGemini<Record<string, unknown>>({
          systemInstruction:
            'You are an IELTS Academic Writing Curriculum Architect. Write authentic, contemporary IELTS Task 2 prompts in crisp English.',
          contents: `Generate an IELTS Academic Writing Task 2 prompt (min 250 words, 40 min) for Day ${day}.
${phaseGuidance(phase)}
Topic: "${topic}".
Required Prompt Type: ${typeGuide[chosenT2]}
Also provide 3 concise structural tips for achieving Band 7.5+.`,
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              taskType: { type: Type.STRING },
              title: { type: Type.STRING },
              prompt: { type: Type.STRING },
              recommendedMinutes: { type: Type.INTEGER },
              minWords: { type: Type.INTEGER },
              structuralTips: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ['taskType', 'title', 'prompt', 'recommendedMinutes', 'minWords', 'structuralTips'],
          },
        });

        res.json({
          ...data,
          taskType: 'task2',
          task2Type: chosenT2,
          dataTable: { caption: '', headers: [], rows: [] },
        });
        return;
      }

      // Task 1: Build clean structured data for the selected visual format
      const formatInstructionMap: Record<(typeof task1Formats)[number], string> = {
        line: `Format: LINE GRAPH (trends over 4–5 time points across 3–4 series).
Fill chartTitle, yAxisLabel, unit (e.g. "%" or ""), labels (4-5 years/periods), and series (3-4 items with name and numeric values matching labels length). Also fill dataTable matching the exact numbers.`,
        bar: `Format: BAR CHART (grouped or stacked comparison across 4–5 categories and 2–3 series).
Set barVariant to "grouped" or "stacked". Fill chartTitle, yAxisLabel, unit, labels (4-5 categories), and series (2-3 series with numeric values matching labels length). Also fill dataTable.`,
        pie: `Format: PIE CHARTS (2 comparison pie charts, e.g., 2010 vs 2025 or Region A vs Region B, whose slices sum to 100 each).
Fill chartTitle, unit ("%" ), piePanels (2 panels with panelTitle and 4-5 slices each: label, numeric value summing to 100). Also fill dataTable.`,
        table: `Format: DATA TABLE (rich comparison table with 4–5 columns and 4–5 rows).
Fill chartTitle and dataTable (caption, headers, rows).`,
        process: `Format: PROCESS DIAGRAM (5–6 clear sequential manufacturing, infrastructure, or natural cycle stages).
Set isCyclical (true if closed-loop cycle, else false), cycleReturnNote (if cyclical), and processSteps (5–6 ordered steps with stepNumber, label <= 3 words, detail <= 10 words, stageTag <= 3 words). Leave dataTable empty.`,
        map: `Format: MAP COMPARISON (Before vs After site/town/campus transformation).
Fill chartTitle, waterLabel (optional river/harbour at top or ""), roadLabel (main central horizontal road), beforeYearLabel, afterYearLabel, beforeFeatures (4-5 non-overlapping zones with label <= 3 words, category from "building"|"green"|"water"|"road"|"facility"|"transport"|"residential", x in 6..70, y in 16..72, w in 18..34, h in 16..24), and afterFeatures (5-6 transformed zones). Leave dataTable empty.`,
        mixed: `Format: MIXED CHARTS (a primary Bar or Line chart PLUS a complementary secondary Data Table).
Fill chartTitle, yAxisLabel, unit, labels (4-5 categories), series (2 series matching labels), AND dataTable (caption, 3 columns, 4-5 rows giving a related breakdown).`,
      };

      const raw = await generateJsonWithGemini<Record<string, unknown>>({
        systemInstruction:
          'You are an IELTS Academic Writing Task 1 Exam Designer. Generate internally consistent, realistic data and crisp prompts matching the exact requested visual format.',
        contents: `Generate an IELTS Academic Writing Task 1 prompt (min 150 words, 20 min) for Day ${day}.
${phaseGuidance(phase)}
Topic: "${topic}".
${formatInstructionMap[chosenT1]}
Provide 3 concise structural tips tailored to this exact format.`,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            prompt: { type: Type.STRING },
            recommendedMinutes: { type: Type.INTEGER },
            minWords: { type: Type.INTEGER },
            structuralTips: { type: Type.ARRAY, items: { type: Type.STRING } },
            chartTitle: { type: Type.STRING },
            yAxisLabel: { type: Type.STRING },
            unit: { type: Type.STRING },
            barVariant: { type: Type.STRING },
            labels: { type: Type.ARRAY, items: { type: Type.STRING } },
            series: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  values: { type: Type.ARRAY, items: { type: Type.NUMBER } },
                },
                required: ['name', 'values'],
              },
            },
            piePanels: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  panelTitle: { type: Type.STRING },
                  slices: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        label: { type: Type.STRING },
                        value: { type: Type.NUMBER },
                      },
                      required: ['label', 'value'],
                    },
                  },
                },
                required: ['panelTitle', 'slices'],
              },
            },
            isCyclical: { type: Type.BOOLEAN },
            cycleReturnNote: { type: Type.STRING },
            processSteps: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  stepNumber: { type: Type.INTEGER },
                  label: { type: Type.STRING },
                  detail: { type: Type.STRING },
                  stageTag: { type: Type.STRING },
                },
                required: ['stepNumber', 'label', 'detail', 'stageTag'],
              },
            },
            waterLabel: { type: Type.STRING },
            roadLabel: { type: Type.STRING },
            beforeYearLabel: { type: Type.STRING },
            afterYearLabel: { type: Type.STRING },
            beforeFeatures: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  label: { type: Type.STRING },
                  category: { type: Type.STRING },
                  x: { type: Type.NUMBER },
                  y: { type: Type.NUMBER },
                  w: { type: Type.NUMBER },
                  h: { type: Type.NUMBER },
                },
                required: ['label', 'category', 'x', 'y', 'w', 'h'],
              },
            },
            afterFeatures: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  label: { type: Type.STRING },
                  category: { type: Type.STRING },
                  x: { type: Type.NUMBER },
                  y: { type: Type.NUMBER },
                  w: { type: Type.NUMBER },
                  h: { type: Type.NUMBER },
                },
                required: ['label', 'category', 'x', 'y', 'w', 'h'],
              },
            },
            dataTable: {
              type: Type.OBJECT,
              properties: {
                caption: { type: Type.STRING },
                headers: { type: Type.ARRAY, items: { type: Type.STRING } },
                rows: {
                  type: Type.ARRAY,
                  items: { type: Type.ARRAY, items: { type: Type.STRING } },
                },
              },
              required: ['caption', 'headers', 'rows'],
            },
          },
          required: ['title', 'prompt', 'recommendedMinutes', 'minWords', 'structuralTips', 'chartTitle', 'dataTable'],
        },
      });

      const chartTitle = String(raw.chartTitle || raw.title || topic);
      const yAxisLabel = String(raw.yAxisLabel || 'Value');
      const unit = String(raw.unit || '');
      const labels = Array.isArray(raw.labels) ? raw.labels.map(String) : [];
      const series = (Array.isArray(raw.series) ? raw.series : [])
        .filter((s): s is Record<string, unknown> => typeof s === 'object' && s !== null)
        .map((s) => ({
          name: String(s.name || 'Series'),
          values: Array.isArray(s.values) ? s.values.map((v) => Number(v) || 0) : [],
        }));
      const rawTable = (raw.dataTable ?? { caption: '', headers: [], rows: [] }) as {
        caption?: string;
        headers?: string[];
        rows?: string[][];
      };
      const cleanTable = {
        caption: String(rawTable.caption || chartTitle),
        headers: Array.isArray(rawTable.headers) ? rawTable.headers.map(String) : [],
        rows: Array.isArray(rawTable.rows) ? rawTable.rows.map((r) => (Array.isArray(r) ? r.map(String) : [])) : [],
      };

      const clampSlotFeatures = (items: unknown, prefix: string) => {
        const defaultSlots = [
          { x: 6, y: 18, w: 34, h: 24 },
          { x: 54, y: 18, w: 36, h: 24 },
          { x: 8, y: 68, w: 32, h: 22 },
          { x: 52, y: 68, w: 38, h: 22 },
          { x: 28, y: 42, w: 30, h: 16 },
          { x: 66, y: 42, w: 26, h: 16 },
        ];
        const allowedCats = new Set(['building', 'green', 'water', 'road', 'facility', 'transport', 'residential']);
        return (Array.isArray(items) ? items : [])
          .filter((f): f is Record<string, unknown> => typeof f === 'object' && f !== null)
          .slice(0, 6)
          .map((f, idx) => {
            const slot = defaultSlots[idx % defaultSlots.length];
            const catRaw = String(f.category || 'building');
            return {
              id: `${prefix}-${idx}`,
              label: String(f.label || `Zone ${idx + 1}`),
              category: (allowedCats.has(catRaw) ? catRaw : 'building') as
                | 'building'
                | 'green'
                | 'water'
                | 'road'
                | 'facility'
                | 'transport'
                | 'residential',
              x: Number.isFinite(Number(f.x)) ? Math.max(4, Math.min(72, Number(f.x))) : slot.x,
              y: Number.isFinite(Number(f.y)) ? Math.max(16, Math.min(74, Number(f.y))) : slot.y,
              w: Number.isFinite(Number(f.w)) ? Math.max(16, Math.min(38, Number(f.w))) : slot.w,
              h: Number.isFinite(Number(f.h)) ? Math.max(14, Math.min(26, Number(f.h))) : slot.h,
            };
          });
      };

      let visualSpec: Record<string, unknown>;
      if (chosenT1 === 'line' && labels.length > 0 && series.length > 0) {
        visualSpec = { kind: 'line', title: chartTitle, yAxisLabel, unit, xLabels: labels, series };
      } else if (chosenT1 === 'bar' && labels.length > 0 && series.length > 0) {
        visualSpec = {
          kind: 'bar',
          variant: raw.barVariant === 'stacked' ? 'stacked' : 'grouped',
          title: chartTitle,
          yAxisLabel,
          unit,
          categories: labels,
          series,
        };
      } else if (chosenT1 === 'pie' && Array.isArray(raw.piePanels) && raw.piePanels.length > 0) {
        visualSpec = {
          kind: 'pie',
          title: chartTitle,
          unit: unit || '%',
          charts: raw.piePanels.slice(0, 2).map((p: Record<string, unknown>) => ({
            panelTitle: String(p.panelTitle || 'Distribution'),
            slices: (Array.isArray(p.slices) ? p.slices : []).map((sl: Record<string, unknown>) => ({
              label: String(sl.label || 'Category'),
              value: Math.max(1, Number(sl.value) || 10),
            })),
          })),
        };
      } else if (chosenT1 === 'process' && Array.isArray(raw.processSteps) && raw.processSteps.length > 0) {
        visualSpec = {
          kind: 'process',
          title: chartTitle,
          isCyclical: Boolean(raw.isCyclical),
          cycleReturnNote: typeof raw.cycleReturnNote === 'string' ? raw.cycleReturnNote : '',
          steps: raw.processSteps.slice(0, 8).map((st: Record<string, unknown>, idx: number) => ({
            id: `step-${idx + 1}`,
            stepNumber: Number(st.stepNumber) || idx + 1,
            label: String(st.label || `Stage ${idx + 1}`),
            detail: String(st.detail || ''),
            stageTag: String(st.stageTag || ''),
          })),
        };
      } else if (chosenT1 === 'map' && Array.isArray(raw.beforeFeatures) && Array.isArray(raw.afterFeatures)) {
        visualSpec = {
          kind: 'map',
          title: chartTitle,
          compassNorth: true,
          waterStrip:
            typeof raw.waterLabel === 'string' && raw.waterLabel.trim()
              ? { position: 'top', label: raw.waterLabel.trim() }
              : undefined,
          mainRoad: {
            orientation: 'horizontal',
            position: 60,
            label: typeof raw.roadLabel === 'string' && raw.roadLabel.trim() ? raw.roadLabel.trim() : 'Main Road',
          },
          before: {
            yearLabel: String(raw.beforeYearLabel || 'Before'),
            features: clampSlotFeatures(raw.beforeFeatures, 'b'),
          },
          after: {
            yearLabel: String(raw.afterYearLabel || 'Present'),
            features: clampSlotFeatures(raw.afterFeatures, 'a'),
          },
        };
      } else if (chosenT1 === 'mixed' && labels.length > 0 && series.length > 0 && cleanTable.headers.length > 0) {
        visualSpec = {
          kind: 'mixed',
          title: chartTitle,
          primary: {
            kind: 'bar',
            variant: 'grouped',
            title: chartTitle,
            yAxisLabel,
            unit,
            categories: labels,
            series,
          },
          secondary: {
            kind: 'table',
            caption: cleanTable.caption,
            headers: cleanTable.headers,
            rows: cleanTable.rows,
          },
        };
      } else {
        visualSpec = {
          kind: 'table',
          caption: cleanTable.caption,
          headers: cleanTable.headers,
          rows: cleanTable.rows,
        };
      }

      res.json({
        taskType: 'task1',
        task1Format: chosenT1,
        title: String(raw.title || chartTitle),
        prompt: String(raw.prompt || ''),
        recommendedMinutes: Number(raw.recommendedMinutes) || 20,
        minWords: Number(raw.minWords) || 150,
        structuralTips: Array.isArray(raw.structuralTips) ? raw.structuralTips.map(String) : [],
        visualSpec,
        dataTable: cleanTable,
      });
    } catch (err) {
      const formatted = formatClientError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 5. Evaluate Writing
  router.post('/writing/evaluate', async (req: Request, res: Response) => {
    try {
      const taskType = req.body?.taskType === 'task1' ? 'task1' : 'task2';
      const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.slice(0, 2000) : '';
      const essay = typeof req.body?.essay === 'string' ? req.body.essay.trim() : '';
      const day = clampDay(req.body?.day);
      const phase = clampPhase(req.body?.phase);

      if (essay.length < 30) {
        res.status(400).json({ error: 'Please write at least a full paragraph before requesting evaluation.' });
        return;
      }

      const raw = await generateJsonWithGemini<Record<string, unknown>>({
        systemInstruction:
          'You are an IELTS 8.5+ Writing Examiner. Grade accurately against official IELTS Writing band descriptors and respond in crisp English.',
        contents: `Evaluate this IELTS Academic Writing ${taskType === 'task1' ? 'Task 1' : 'Task 2'} submission (Day ${day}, ${phaseGuidance(phase)}).

Prompt:
"${prompt}"

Learner's Draft:
"""
${essay.slice(0, 8000)}
"""

Requirements:
1. Score Task Achievement/Response, Coherence & Cohesion, Lexical Resource, Grammatical Range & Accuracy, and Overall Band (4.5 to 9.0 in 0.5 steps).
2. Provide a brief 2-sentence overall summary.
3. Identify 4-6 concrete flaws in the draft (exact excerpt, category: Grammar / Lexical / Coherence / Task Response, brief issue explanation, and exact corrected fix).
4. Write a Band 7.5–8.0 Enhanced Version that preserves the learner's original arguments/data selection while elevating cohesion, academic collocations, and complex sentence structures.
5. Provide 4-5 highlighted upgrades (original -> upgraded, reason, IPA of key term, 2-4 synonyms, IELTS example sentence) ready to save into the Vocabulary Notebook.
6. Provide a targeted microLesson tailored directly to the main recurring error/weakness in this draft (title, weaknessTargeted, ruleExplanation of the grammar/lexical/task rule, 2 contrasting examples weakOrTrap -> strongOrFix, and 1 quickCheckTip).`,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            scores: {
              type: Type.OBJECT,
              properties: {
                overall: { type: Type.NUMBER },
                taskAchievement: { type: Type.NUMBER },
                coherenceCohesion: { type: Type.NUMBER },
                lexicalResource: { type: Type.NUMBER },
                grammaticalRange: { type: Type.NUMBER },
              },
              required: ['overall', 'taskAchievement', 'coherenceCohesion', 'lexicalResource', 'grammaticalRange'],
            },
            summary: { type: Type.STRING },
            flaws: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  category: { type: Type.STRING },
                  excerpt: { type: Type.STRING },
                  issue: { type: Type.STRING },
                  fix: { type: Type.STRING },
                },
                required: ['category', 'excerpt', 'issue', 'fix'],
              },
            },
            enhancedVersion: {
              type: Type.OBJECT,
              properties: {
                text: { type: Type.STRING },
                highlights: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      original: { type: Type.STRING },
                      upgraded: { type: Type.STRING },
                      reason: { type: Type.STRING },
                      ipa: { type: Type.STRING },
                      synonyms: { type: Type.ARRAY, items: { type: Type.STRING } },
                      example: { type: Type.STRING },
                    },
                    required: ['original', 'upgraded', 'reason', 'ipa', 'synonyms', 'example'],
                  },
                },
              },
              required: ['text', 'highlights'],
            },
            microLesson: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                weaknessTargeted: { type: Type.STRING },
                ruleExplanation: { type: Type.STRING },
                examples: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      label: { type: Type.STRING },
                      weakOrTrap: { type: Type.STRING },
                      strongOrFix: { type: Type.STRING },
                    },
                    required: ['label', 'weakOrTrap', 'strongOrFix'],
                  },
                },
                quickCheckTip: { type: Type.STRING },
              },
              required: ['title', 'weaknessTargeted', 'ruleExplanation', 'examples', 'quickCheckTip'],
            },
          },
          required: ['scores', 'summary', 'flaws', 'enhancedVersion', 'microLesson'],
        },
      });

      const rawScores = (raw.scores ?? {}) as Record<string, unknown>;
      const toBand = (v: unknown, fallback = 5.5): number => {
        const n = Number(v);
        return Number.isFinite(n) && n >= 0 && n <= 9 ? n : fallback;
      };
      const ta = toBand(rawScores.taskAchievement);
      const cc = toBand(rawScores.coherenceCohesion);
      const lr = toBand(rawScores.lexicalResource);
      const gr = toBand(rawScores.grammaticalRange);
      const ov = toBand(rawScores.overall, Math.round(((ta + cc + lr + gr) / 4) * 2) / 2);
      const rawEnhanced = (raw.enhancedVersion ?? {}) as Record<string, unknown>;

      res.json({
        scores: {
          overall: ov,
          taskAchievement: ta,
          coherenceCohesion: cc,
          lexicalResource: lr,
          grammaticalRange: gr,
        },
        summary: typeof raw.summary === 'string' ? raw.summary : '',
        flaws: Array.isArray(raw.flaws) ? raw.flaws : [],
        enhancedVersion: {
          text: typeof rawEnhanced.text === 'string' ? rawEnhanced.text : '',
          highlights: Array.isArray(rawEnhanced.highlights) ? rawEnhanced.highlights : [],
        },
        microLesson: sanitizeMicroLesson(raw.microLesson),
      });
    } catch (err) {
      const formatted = formatClientError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 6. Generate Reading Passage & Questions
  router.post('/reading/generate', async (req: Request, res: Response) => {
    try {
      const day = clampDay(req.body?.day);
      const phase = clampPhase(req.body?.phase);
      const topic = typeof req.body?.topic === 'string' ? req.body.topic.slice(0, 160) : 'Science & Research';
      const subType = typeof req.body?.subType === 'string' ? req.body.subType.slice(0, 160) : 'Mixed IELTS Questions';

      const data = await generateJsonWithGemini({
        systemInstruction:
          'You are an IELTS Academic Reading Test Writer. Produce high-rigor passages with authentic paraphrase traps and unambiguous answer keys in English.',
        contents: `Create a focused IELTS Academic Reading exercise for Day ${day} (${phaseGuidance(phase)}).
Topic: "${topic}".
Skill focus: "${subType}".
Requirements:
- 4 well-structured labeled paragraphs (A, B, C, D), ~450-550 words total (calibrated to fit inside a 55-minute study block with review).
- 6 IELTS questions covering a mix of: "tfng" (True / False / Not Given), "headings" (Matching Headings for Paragraph A/B/C/D), "gap_fill" (ONE WORD ONLY from the passage), and "mcq" (Multiple Choice A/B/C/D).
- Ensure every question has an exact, unambiguous correctAnswer based strictly on the passage.
- Include 4 high-value academic vocabulary items from the passage (term, IPA, 2-4 synonyms, example).`,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            topic: { type: Type.STRING },
            estimatedMinutes: { type: Type.INTEGER },
            passageParagraphs: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  label: { type: Type.STRING },
                  text: { type: Type.STRING },
                },
                required: ['label', 'text'],
              },
            },
            questions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  type: { type: Type.STRING },
                  prompt: { type: Type.STRING },
                  options: { type: Type.ARRAY, items: { type: Type.STRING } },
                  correctAnswer: { type: Type.STRING },
                },
                required: ['id', 'type', 'prompt', 'options', 'correctAnswer'],
              },
            },
            keyVocabulary: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  term: { type: Type.STRING },
                  ipa: { type: Type.STRING },
                  synonyms: { type: Type.ARRAY, items: { type: Type.STRING } },
                  example: { type: Type.STRING },
                },
                required: ['term', 'ipa', 'synonyms', 'example'],
              },
            },
          },
          required: ['title', 'topic', 'estimatedMinutes', 'passageParagraphs', 'questions', 'keyVocabulary'],
        },
      });

      res.json(data);
    } catch (err) {
      const formatted = formatClientError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 7. Grade Reading Answers with Quoted Evidence + Micro-Lesson
  router.post('/reading/grade', async (req: Request, res: Response) => {
    try {
      const exercise = req.body?.exercise;
      const answers = req.body?.answers;

      if (!exercise || !Array.isArray(exercise.questions) || !answers || typeof answers !== 'object') {
        res.status(400).json({ error: 'Invalid reading submission payload.' });
        return;
      }

      const data = await generateJsonWithGemini<Record<string, unknown>>({
        systemInstruction:
          'You are an IELTS Reading Examiner. Grade accurately, quote verbatim evidence from the passage, and explain why right answers work and distractor traps fail.',
        contents: `Grade the learner's answers for this IELTS Reading passage.
Passage:
${JSON.stringify(exercise.passageParagraphs)}

Questions & Official Keys:
${JSON.stringify(exercise.questions)}

Learner Answers (questionId -> answer):
${JSON.stringify(answers)}

For gap_fill, accept case-insensitive exact word matches. For tfng/mcq/headings, match the exact option/label.
Return:
- score (number correct), total, estimatedBand (4.5 to 9.0 in 0.5 steps based on accuracy & difficulty).
- results array for every question: questionId, userAnswer, correctAnswer, isCorrect, evidenceQuote (exact verbatim quote from the passage, or note if Not Given), explanation (why right answer works and why distractor/trap fails).
- microLesson: explain the core IELTS Reading logic/paraphrase rule behind any missed questions (or highest-yield trap if 100%) with 2 quick mini-examples (weakOrTrap -> strongOrFix) and 1 quickCheckTip.`,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            score: { type: Type.INTEGER },
            total: { type: Type.INTEGER },
            estimatedBand: { type: Type.NUMBER },
            results: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  questionId: { type: Type.STRING },
                  userAnswer: { type: Type.STRING },
                  correctAnswer: { type: Type.STRING },
                  isCorrect: { type: Type.BOOLEAN },
                  evidenceQuote: { type: Type.STRING },
                  explanation: { type: Type.STRING },
                },
                required: ['questionId', 'userAnswer', 'correctAnswer', 'isCorrect', 'evidenceQuote', 'explanation'],
              },
            },
            microLesson: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                weaknessTargeted: { type: Type.STRING },
                ruleExplanation: { type: Type.STRING },
                examples: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      label: { type: Type.STRING },
                      weakOrTrap: { type: Type.STRING },
                      strongOrFix: { type: Type.STRING },
                    },
                    required: ['label', 'weakOrTrap', 'strongOrFix'],
                  },
                },
                quickCheckTip: { type: Type.STRING },
              },
              required: ['title', 'weaknessTargeted', 'ruleExplanation', 'examples', 'quickCheckTip'],
            },
          },
          required: ['score', 'total', 'estimatedBand', 'results', 'microLesson'],
        },
      });

      res.json({
        ...data,
        microLesson: sanitizeMicroLesson(data.microLesson),
      });
    } catch (err) {
      const formatted = formatClientError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 8. Generate Listening Exercise (All 5 Core IELTS Formats + Map Spec)
  router.post('/listening/generate', async (req: Request, res: Response) => {
    try {
      const day = clampDay(req.body?.day);
      const phase = clampPhase(req.body?.phase);
      const topic = typeof req.body?.topic === 'string' ? req.body.topic.slice(0, 160) : 'Urbanization & Housing';
      const section = [1, 2, 3, 4].includes(Number(req.body?.section))
        ? Number(req.body?.section)
        : phase === 1
          ? (day % 2 === 0 ? 1 : 2)
          : phase === 2
            ? 3
            : 4;

      const allowedFormats = ['form_note', 'mcq', 'matching', 'map_labeling', 'flowchart'] as const;
      const requestedFormat = typeof req.body?.format === 'string' ? req.body.format : 'auto';
      const defaultBySection: Record<number, (typeof allowedFormats)[number]> = {
        1: 'form_note',
        2: day % 2 === 0 ? 'map_labeling' : 'mcq',
        3: day % 2 === 0 ? 'matching' : 'mcq',
        4: 'flowchart',
      };
      const chosenFormat = (allowedFormats as readonly string[]).includes(requestedFormat)
        ? (requestedFormat as (typeof allowedFormats)[number])
        : defaultBySection[section] || 'form_note';

      const formatPromptGuide: Record<(typeof allowedFormats)[number], string> = {
        form_note: `Question Format: FORM / NOTE / SUMMARY COMPLETION.
All 6 questions must have type: "form_note", wordLimitRule: "NO MORE THAN TWO WORDS AND/OR A NUMBER" (or "ONE WORD ONLY"), maxWords: 2 (or 1), options: [], and exact correctAnswer. Include realistic number/spelling/date distractors in the audio script.`,
        mcq: `Question Format: MULTIPLE CHOICE (Single + Multi-Select).
Make Q1–Q4 single-answer "mcq" with 3–4 options and multiSelect: false, maxSelections: 1. Make Q5 a "Choose TWO" question with type: "mcq", multiSelect: true, maxSelections: 2, 5 options ("A. ...", "B. ...", ...), and correctAnswer formatted as sorted comma-separated full option strings or letters (e.g. "A, C"). Make Q6 single-answer "mcq".`,
        matching: `Question Format: MATCHING FEATURES / SPEAKERS.
Populate matchingBoxTitle (e.g. "Options A–F: Select the best feature/verdict") and matchingOptions (5–6 concise options prefixed "A. ...", "B. ...", ..., "F. ..."). All 6 questions must have type: "matching", options: [], and correctAnswer matching one exact letter "A"–"F" or exact option string.`,
        map_labeling: `Question Format: PLAN / MAP / DIAGRAM LABELING.
Include a mapSpec with title, subtitle, compassNorth: true, 3–4 landmarks (label, category: "building"|"green"|"water"|"road"|"entrance", x, y, w, h inside 0..100), and 6–7 lettered pins (letter "A".."G" placed clearly at distinct coordinates x in 12..88, y in 16..84). The audio monologue/dialogue MUST give clear spatial directions relative to the entrance/compass/landmarks, including 2 distractor location revisions ("Used to be near B, now located at E"). All 5–6 questions must have type: "map_labeling", options: ["A","B","C","D","E","F","G"], and exact letter correctAnswer.`,
        flowchart: `Question Format: FLOWCHART / PROCESS COMPLETION.
Create 5–6 sequential step-by-step questions (type: "flowchart") with stepLabel (e.g., "Step 1: Intake", "Step 2: Filtering"...), prompt containing "_____", wordLimitRule: "ONE WORD ONLY" (or "NO MORE THAN TWO WORDS"), maxWords: 1 (or 2), options: [], and exact single/two-word correctAnswer.`,
      };

      const raw = await generateJsonWithGemini<Record<string, unknown>>({
        systemInstruction:
          'You are an IELTS Listening Exam Designer. Create natural spoken dialogues or academic monologues with authentic IELTS distractors (self-corrections, qualifiers, paraphrased cues).',
        contents: `Generate an IELTS Listening Section ${section} script and questions for Day ${day} (${phaseGuidance(phase)}).
Topic: "${topic}".
Section speaker guide:
- Section 1/3: Dialogue between 2 distinct speakers (e.g., "Advisor" and "Student", or "Liam" and "Maya").
- Section 2/4: Clear host/guide or academic lecturer monologue (or brief Q&A host).
${formatPromptGuide[chosenFormat]}
Requirements:
- 8 to 12 spoken segments (~340-480 words total), natural spoken English.
- Include realistic IELTS distractors (mentioning an incorrect figure/option/location first, then correcting with "Actually...", "Hold on...", "Originally...").
- Tag each segment with keywords and distractorNote.
- Include 4 keyExpressions from the audio script with IPA, 2-4 synonyms, and an example sentence.`,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            section: { type: Type.INTEGER },
            title: { type: Type.STRING },
            context: { type: Type.STRING },
            estimatedMinutes: { type: Type.INTEGER },
            wordLimitBanner: { type: Type.STRING },
            matchingBoxTitle: { type: Type.STRING },
            matchingOptions: { type: Type.ARRAY, items: { type: Type.STRING } },
            mapSpec: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                subtitle: { type: Type.STRING },
                compassNorth: { type: Type.BOOLEAN },
                landmarks: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      label: { type: Type.STRING },
                      category: { type: Type.STRING },
                      x: { type: Type.NUMBER },
                      y: { type: Type.NUMBER },
                      w: { type: Type.NUMBER },
                      h: { type: Type.NUMBER },
                    },
                    required: ['label', 'category', 'x', 'y', 'w', 'h'],
                  },
                },
                pins: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      letter: { type: Type.STRING },
                      x: { type: Type.NUMBER },
                      y: { type: Type.NUMBER },
                    },
                    required: ['letter', 'x', 'y'],
                  },
                },
              },
              required: ['title', 'landmarks', 'pins'],
            },
            segments: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  speaker: { type: Type.STRING },
                  text: { type: Type.STRING },
                  keywords: { type: Type.ARRAY, items: { type: Type.STRING } },
                  distractorNote: { type: Type.STRING },
                },
                required: ['speaker', 'text', 'keywords', 'distractorNote'],
              },
            },
            questions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  type: { type: Type.STRING },
                  prompt: { type: Type.STRING },
                  options: { type: Type.ARRAY, items: { type: Type.STRING } },
                  correctAnswer: { type: Type.STRING },
                  wordLimitRule: { type: Type.STRING },
                  maxWords: { type: Type.INTEGER },
                  multiSelect: { type: Type.BOOLEAN },
                  maxSelections: { type: Type.INTEGER },
                  stepLabel: { type: Type.STRING },
                },
                required: ['id', 'type', 'prompt', 'options', 'correctAnswer'],
              },
            },
            keyExpressions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  term: { type: Type.STRING },
                  ipa: { type: Type.STRING },
                  synonyms: { type: Type.ARRAY, items: { type: Type.STRING } },
                  example: { type: Type.STRING },
                },
                required: ['term', 'ipa', 'synonyms', 'example'],
              },
            },
          },
          required: ['section', 'title', 'context', 'estimatedMinutes', 'segments', 'questions', 'keyExpressions'],
        },
      });

      // Sanitize mapSpec if map_labeling
      let cleanMapSpec = raw.mapSpec as Record<string, unknown> | undefined;
      if (chosenFormat === 'map_labeling') {
        const rawPins = Array.isArray(cleanMapSpec?.pins) ? cleanMapSpec.pins : [];
        const fallbackPins = [
          { letter: 'A', x: 18, y: 24 },
          { letter: 'B', x: 50, y: 20 },
          { letter: 'C', x: 82, y: 24 },
          { letter: 'D', x: 18, y: 54 },
          { letter: 'E', x: 82, y: 54 },
          { letter: 'F', x: 24, y: 78 },
          { letter: 'G', x: 78, y: 78 },
        ];
        const safePins = (rawPins.length >= 4 ? rawPins : fallbackPins).map(
          (p: Record<string, unknown>, idx: number) => ({
            letter: String(p.letter || String.fromCharCode(65 + idx)).slice(0, 2).toUpperCase(),
            x: Number.isFinite(Number(p.x)) ? Math.max(8, Math.min(92, Number(p.x))) : fallbackPins[idx % 7].x,
            y: Number.isFinite(Number(p.y)) ? Math.max(12, Math.min(88, Number(p.y))) : fallbackPins[idx % 7].y,
          })
        );
        const allowedLm = new Set(['building', 'green', 'water', 'road', 'entrance']);
        const rawLandmarks = Array.isArray(cleanMapSpec?.landmarks) ? cleanMapSpec.landmarks : [];
        const safeLandmarks = (
          rawLandmarks.length > 0
            ? rawLandmarks
            : [
                { label: 'Main Entrance', category: 'entrance', x: 38, y: 84, w: 24, h: 12 },
                { label: 'Central Courtyard', category: 'green', x: 35, y: 40, w: 30, h: 24 },
              ]
        ).map((lm: Record<string, unknown>) => ({
          label: String(lm.label || 'Landmark'),
          category: allowedLm.has(String(lm.category)) ? String(lm.category) : 'building',
          x: Number.isFinite(Number(lm.x)) ? Math.max(2, Math.min(88, Number(lm.x))) : 35,
          y: Number.isFinite(Number(lm.y)) ? Math.max(2, Math.min(88, Number(lm.y))) : 40,
          w: Number.isFinite(Number(lm.w)) ? Math.max(10, Math.min(94, Number(lm.w))) : 28,
          h: Number.isFinite(Number(lm.h)) ? Math.max(8, Math.min(70, Number(lm.h))) : 16,
        }));
        cleanMapSpec = {
          title: String(cleanMapSpec?.title || raw.title || 'Site Layout Plan'),
          subtitle: String(cleanMapSpec?.subtitle || 'Select the matching pin letter (A–G) as you listen.'),
          compassNorth: true,
          landmarks: safeLandmarks,
          pins: safePins,
        };
      } else {
        cleanMapSpec = undefined;
      }

      res.json({
        ...raw,
        section,
        format: chosenFormat,
        mapSpec: cleanMapSpec,
      });
    } catch (err) {
      const formatted = formatClientError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 9. Grade Listening (Strict Word-Limit Check + Multi-Select + Micro-Lesson)
  router.post('/listening/grade', async (req: Request, res: Response) => {
    try {
      const exercise = req.body?.exercise;
      const answers = req.body?.answers;

      if (!exercise || !Array.isArray(exercise.questions) || !answers || typeof answers !== 'object') {
        res.status(400).json({ error: 'Invalid listening submission payload.' });
        return;
      }

      // Pre-evaluate strict word-limit violations deterministically
      const wordLimitIssues: Record<string, string> = {};
      for (const q of exercise.questions as Array<{
        id: string;
        type?: string;
        maxWords?: number;
        wordLimitRule?: string;
      }>) {
        const rawAns = String((answers as Record<string, unknown>)[q.id] ?? '').trim();
        const isCompletion =
          q.type === 'form_note' || q.type === 'gap_fill' || q.type === 'flowchart';
        const maxWords = Number(q.maxWords) || (q.wordLimitRule?.includes('ONE WORD') ? 1 : 0);
        if (isCompletion && maxWords > 0 && rawAns) {
          const wordCount = rawAns.split(/\s+/).filter(Boolean).length;
          if (wordCount > maxWords) {
            wordLimitIssues[q.id] = `Exceeded limit (${wordCount} words entered; rule: ${
              q.wordLimitRule || `MAX ${maxWords} WORD(S)`
            }).`;
          }
        }
      }

      const data = await generateJsonWithGemini<Record<string, unknown>>({
        systemInstruction:
          'You are an IELTS Listening Examiner. Grade answers strictly against word-limit and spelling rules (case-insensitive exact match, UK/US spelling both accepted, zero marks if word limit exceeded), and explain distractor traps.',
        contents: `Grade the learner's IELTS Listening answers.
Script segments:
${JSON.stringify(exercise.segments)}

Questions & Official Keys:
${JSON.stringify(exercise.questions)}

Learner Answers:
${JSON.stringify(answers)}

Deterministic Word-Limit Violations (MUST be marked isCorrect: false if listed here):
${JSON.stringify(wordLimitIssues)}

Return:
- score, total, estimatedBand (4.5 to 9.0 in 0.5 steps).
- results for every question: questionId, userAnswer, correctAnswer, isCorrect, explanation, distractorTrap, and wordLimitViolation (empty string if none).
- microLesson: summarize the core listening distractor/paraphrase/spelling rule behind the learner's mistakes with 2 quick mini-examples (weakOrTrap -> strongOrFix) and 1 quickCheckTip.`,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            score: { type: Type.INTEGER },
            total: { type: Type.INTEGER },
            estimatedBand: { type: Type.NUMBER },
            results: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  questionId: { type: Type.STRING },
                  userAnswer: { type: Type.STRING },
                  correctAnswer: { type: Type.STRING },
                  isCorrect: { type: Type.BOOLEAN },
                  explanation: { type: Type.STRING },
                  distractorTrap: { type: Type.STRING },
                  wordLimitViolation: { type: Type.STRING },
                },
                required: ['questionId', 'userAnswer', 'correctAnswer', 'isCorrect', 'explanation', 'distractorTrap'],
              },
            },
            microLesson: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                weaknessTargeted: { type: Type.STRING },
                ruleExplanation: { type: Type.STRING },
                examples: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      label: { type: Type.STRING },
                      weakOrTrap: { type: Type.STRING },
                      strongOrFix: { type: Type.STRING },
                    },
                    required: ['label', 'weakOrTrap', 'strongOrFix'],
                  },
                },
                quickCheckTip: { type: Type.STRING },
              },
              required: ['title', 'weaknessTargeted', 'ruleExplanation', 'examples', 'quickCheckTip'],
            },
          },
          required: ['score', 'total', 'estimatedBand', 'results', 'microLesson'],
        },
      });

      // Enforce deterministic word-limit overrides just in case
      const rawResults = Array.isArray(data.results)
        ? (data.results as Array<Record<string, unknown>>).map((r) => {
            const qId = String(r.questionId || '');
            const violation = wordLimitIssues[qId] || (typeof r.wordLimitViolation === 'string' ? r.wordLimitViolation : '');
            return {
              ...r,
              isCorrect: violation ? false : Boolean(r.isCorrect),
              wordLimitViolation: violation,
            };
          })
        : [];
      const verifiedScore = rawResults.filter((r) => r.isCorrect).length;

      res.json({
        ...data,
        score: rawResults.length > 0 ? verifiedScore : data.score,
        results: rawResults,
        microLesson: sanitizeMicroLesson(data.microLesson),
      });
    } catch (err) {
      const formatted = formatClientError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 10. Optional Neural TTS Audio Synthesis for Listening
  router.post('/listening/tts', async (req: Request, res: Response) => {
    try {
      const segments = Array.isArray(req.body?.segments) ? req.body.segments : [];
      if (segments.length === 0) {
        res.status(400).json({ error: 'No audio segments provided.' });
        return;
      }

      const ai = getAIClient();
      const scriptText = segments
        .slice(0, 14)
        .map((s: { speaker?: string; text?: string }) => `${s.speaker || 'Speaker'}: ${s.text || ''}`)
        .join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `Read this IELTS listening transcript clearly at a natural academic pace:\n${scriptText}`,
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Kore' },
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) {
        res.status(502).json({ error: 'Neural TTS audio was unavailable. Using browser Web Speech synthesis instead.' });
        return;
      }
      res.json({ audioBase64: base64Audio, mimeType: 'audio/wav' });
    } catch (err) {
      const formatted = formatClientError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 11. Vocabulary Notebook Auto-Enrich (IPA, Synonyms, Example)
  router.post('/notebook/enrich', async (req: Request, res: Response) => {
    try {
      const term = typeof req.body?.term === 'string' ? req.body.term.trim().slice(0, 200) : '';
      const context = typeof req.body?.context === 'string' ? req.body.context.trim().slice(0, 300) : '';

      if (!term) {
        res.status(400).json({ error: 'Please enter a word, phrase, or sentence pattern first.' });
        return;
      }

      const data = await generateJsonWithGemini({
        systemInstruction:
          'You are an IELTS Lexicographer. Return accurate British/International English IPA, natural Band 7.5+ synonyms/paraphrases, and an authentic IELTS example sentence.',
        contents: `Enrich this vocabulary/phrase entry for an IELTS Band 7.5 learner:
Term / Phrase / Pattern: "${term}"
Context (if any): "${context}"

Return:
- tag: concise classification (e.g., "Collocation", "Academic Verb", "Sentence Pattern", "Idiom", "Linking Phrase").
- ipa: accurate IPA transcription (for a multi-word phrase, transcribe the key lexical words or full phrase cleanly between slashes /.../).
- synonyms: 2-4 natural Band 7.5+ synonyms or close paraphrases.
- example: 1 crisp, natural IELTS-level sentence demonstrating how to use it.`,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            tag: { type: Type.STRING },
            ipa: { type: Type.STRING },
            synonyms: { type: Type.ARRAY, items: { type: Type.STRING } },
            example: { type: Type.STRING },
          },
          required: ['tag', 'ipa', 'synonyms', 'example'],
        },
      });

      res.json(data);
    } catch (err) {
      const formatted = formatClientError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  router.all('*', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  return router;
}
