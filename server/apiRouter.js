import express from 'express';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
export const PRIMARY_MODEL = 'gemini-3.1-flash-lite';
export const FALLBACK_MODEL = 'gemini-4-hydrogen';
const TRANSCRIBE_MODEL = 'gemini-3.5-transcribe';
const modelCooldownUntil = new Map();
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
function getAIClient() {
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
function getErrorStatus(err) {
    if (typeof err === 'object' && err !== null) {
        const anyErr = err;
        if (typeof anyErr.status === 'number')
            return anyErr.status;
        if (typeof anyErr.code === 'number')
            return anyErr.code;
        if (typeof anyErr.message === 'string') {
            if (anyErr.message.includes('404') || anyErr.message.includes('NOT_FOUND'))
                return 404;
            if (anyErr.message.includes('429') || anyErr.message.includes('RESOURCE_EXHAUSTED'))
                return 429;
            if (anyErr.message.includes('403') || anyErr.message.includes('PERMISSION_DENIED'))
                return 403;
            if (anyErr.message.includes('API_KEY_INVALID'))
                return 400;
        }
    }
    return undefined;
}
function formatClientError(err) {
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
async function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}
async function generateJsonWithGemini(params) {
    const ai = getAIClient();
    const now = Date.now();
    const candidates = [PRIMARY_MODEL, FALLBACK_MODEL].filter((m) => (modelCooldownUntil.get(m) ?? 0) <= now);
    const modelsToTry = candidates.length > 0 ? candidates : [PRIMARY_MODEL, FALLBACK_MODEL];
    let lastError;
    const errorTrace = [];
    for (const model of modelsToTry) {
        let useThinkingConfig = model.startsWith('gemini-3') || model.startsWith('gemini-4');
        for (let attempt = 0; attempt < 2; attempt++) {
            try {
                const config = {
                    systemInstruction: params.systemInstruction,
                    responseMimeType: 'application/json',
                    responseSchema: params.responseSchema,
                };
                if (useThinkingConfig) {
                    config.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
                }
                const response = await ai.models.generateContent({
                    model,
                    contents: params.contents,
                    config: config,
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
                    return parsed[0];
                }
                if (typeof parsed !== 'object' || parsed === null) {
                    throw new Error('AI returned an unexpected non-object JSON payload.');
                }
                return parsed;
            }
            catch (err) {
                lastError = err;
                const status = getErrorStatus(err);
                const msg = err instanceof Error ? err.message : '';
                errorTrace.push(`${model}(${status ?? 'err'}): ${msg.slice(0, 180)}`);
                const isDailyQuota = status === 429 &&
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
function clampDay(day) {
    const n = Number(day);
    if (!Number.isFinite(n) || n < 1 || n > 90)
        return 1;
    return Math.floor(n);
}
function clampPhase(phase) {
    const n = Number(phase);
    if (n === 2)
        return 2;
    if (n === 3)
        return 3;
    return 1;
}
function phaseGuidance(phase) {
    if (phase === 1) {
        return 'Phase 1 (Days 1-30, Target Band 5.5-6.0): Focus on eliminating ending-sound drops, stabilizing word stress, fixing basic grammar slips (tenses, articles, subject-verb agreement), and building clear paragraph/answer templates.';
    }
    if (phase === 2) {
        return 'Phase 2 (Days 31-60, Target Band 6.5-7.0): Focus on upgrading everyday phrasing to Band 7+ collocations, connected speech, sustained 2-minute Part 2 monologues + Part 3 abstract reasoning, full timed essays, and Reading/Listening distractors.';
    }
    return 'Phase 3 (Days 61-90, Target Band 7.5): Focus on full exam conditioning, sharp nuanced argumentation, C1/C2 precision, error-log elimination, and rapid active recall.';
}
const sanitizeHighlights = (items) => (Array.isArray(items) ? items : [])
    .filter((item) => typeof item === 'object' && item !== null)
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
const sanitizeIssues = (items) => (Array.isArray(items) ? items : [])
    .filter((item) => typeof item === 'object' && item !== null)
    .map((item) => ({
    word: String(item.word ?? ''),
    userAttempt: String(item.userAttempt ?? ''),
    targetIPA: String(item.targetIPA ?? ''),
    tip: String(item.tip ?? ''),
}))
    .filter((i) => i.word.trim().length > 0);
function parseSpeakingRequest(req) {
    const audioBase64 = typeof req.body?.audioBase64 === 'string' ? req.body.audioBase64 : '';
    const mimeTypeRaw = typeof req.body?.mimeType === 'string' ? req.body.mimeType.toLowerCase().trim() : 'audio/webm';
    const baseMime = mimeTypeRaw.split(';')[0].trim();
    if (!audioBase64 || audioBase64.length < 100) {
        return { error: 'Recorded audio is empty or too short. Please record at least a few seconds.', status: 400 };
    }
    if (!ALLOWED_AUDIO_MIMES.has(mimeTypeRaw) && !ALLOWED_AUDIO_MIMES.has(baseMime)) {
        return { error: `Unsupported audio format: ${mimeTypeRaw}`, status: 400 };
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
async function transcribeAudioFast(audioPart) {
    if (!transcribeAvailable)
        return '';
    const ai = getAIClient();
    const prompt = {
        text: 'Transcribe this IELTS Speaking audio verbatim in English. Include exact words spoken without commentary. Return only the transcript text.',
    };
    try {
        const res = await ai.models.generateContent({
            model: TRANSCRIBE_MODEL,
            contents: [{ role: 'user', parts: [audioPart, prompt] }],
        });
        return (res.text ?? '').trim();
    }
    catch (err) {
        const status = getErrorStatus(err);
        if (status === 404 || status === 400) {
            transcribeAvailable = false;
        }
        else if (status === 403) {
            throw err;
        }
        return '';
    }
}
async function analyzeSpeakingAudioLean(params) {
    const textPart = {
        text: `Evaluate this IELTS Speaking Part ${params.part} audio (Day ${params.day}, ${phaseGuidance(params.phase)}).
Prompt: "${params.promptText}"

Respond concisely in clear English (keep strings tight and high-ROI):
1. transcript: Verbatim English transcript of what the speaker said (or empty string if no speech detected).
2. Pronunciation & Delivery: catch dropped endings (/s/, /z/, /t/, /d/, /ed/), word stress, or flat intonation. Give 2–3 key issues with IPA and a <=15-word tip.
3. Score 4 IELTS criteria realistically (4.5–9.0 in 0.5 steps) + Overall Band, with 1 concise sentence (<=22 words) per criterion.
4. Write a crisp Band 7.5–8.0 Enhanced Version keeping the learner's exact original ideas intact.
5. Give 3 high-impact phrase highlights (original -> upgraded, <=14-word reason, IPA, 2–3 synonyms, 1 concise IELTS example).`,
    };
    return generateJsonWithGemini({
        systemInstruction: 'You are a strict, encouraging IELTS 8.5+ Speaking Examiner. Evaluate audio honestly, keep feedback crisp and concise, and never invent ideas the speaker did not express.',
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
            },
            required: ['transcript', 'pronunciation', 'scores', 'criteriaFeedback', 'enhancedVersion'],
        },
    });
}
function normalizeSpeakingEvaluation(transcriptText, raw) {
    const rawScores = (raw.scores ?? raw.bandScores ?? {});
    const toBand = (v, fallback = 5.5) => {
        const n = Number(v);
        return Number.isFinite(n) && n >= 0 && n <= 9 ? n : fallback;
    };
    const fc = toBand(rawScores.fluencyCoherence ?? rawScores.fluency);
    const lr = toBand(rawScores.lexicalResource ?? rawScores.lexical);
    const gr = toBand(rawScores.grammaticalRange ?? rawScores.grammar);
    const pr = toBand(rawScores.pronunciation);
    const ov = toBand(rawScores.overall, Math.round(((fc + lr + gr + pr) / 4) * 2) / 2);
    const rawPron = (raw.pronunciation ?? {});
    const rawFeedback = (raw.criteriaFeedback ?? {});
    const rawEnhanced = (raw.enhancedVersion ?? {});
    const finalTranscript = transcriptText.trim() ||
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
    };
}
export function createApiRouter() {
    const router = express.Router();
    router.get('/health', (_req, res) => {
        res.json({ ok: true, model: PRIMARY_MODEL });
    });
    // 1. Generate Daily Lesson Pack
    router.post('/daily-lesson', async (req, res) => {
        try {
            const day = clampDay(req.body?.day);
            const phase = clampPhase(req.body?.phase);
            const topic = typeof req.body?.topic === 'string' ? req.body.topic.slice(0, 160) : 'Education & Learning';
            const subTypes = Array.isArray(req.body?.subTypes)
                ? req.body.subTypes.map((s) => String(s).slice(0, 120)).join('; ')
                : '';
            const data = await generateJsonWithGemini({
                systemInstruction: 'You are an IELTS 8.5+ Curriculum Architect. Write exclusively in crisp, natural English. Design realistic, high-ROI study material calibrated to a 2-hour daily cap.',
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
                ...data,
            });
        }
        catch (err) {
            const formatted = formatClientError(err);
            res.status(formatted.status).json({ error: formatted.message });
        }
    });
    // 2. Generate Speaking Prompt
    router.post('/speaking/generate-prompt', async (req, res) => {
        try {
            const day = clampDay(req.body?.day);
            const phase = clampPhase(req.body?.phase);
            const part = [1, 2, 3].includes(Number(req.body?.part)) ? Number(req.body.part) : 2;
            const topic = typeof req.body?.topic === 'string' ? req.body.topic.slice(0, 160) : 'Work & Careers';
            const data = await generateJsonWithGemini({
                systemInstruction: 'You are an IELTS Speaking Examiner. Create authentic IELTS Speaking prompts in clear English calibrated to the learner phase.',
                contents: `Generate an IELTS Speaking Part ${part} task for Day ${day} (${phaseGuidance(phase)}).
Topic: "${topic}".
If Part 1: give 3 connected interview questions and a brief focus tip.
If Part 2: give a realistic cue card main prompt + 4 bullet points ("You should say: ...") for 1-minute prep and 2-minute talk.
If Part 3: give 3 abstract analytical discussion questions building on the topic.`,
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
        }
        catch (err) {
            const formatted = formatClientError(err);
            res.status(formatted.status).json({ error: formatted.message });
        }
    });
    // 3. Evaluate Speaking Audio (Fast Parallel JSON)
    router.post('/speaking/evaluate', async (req, res) => {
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
            if (!rawEval.scores && !rawEval.enhancedVersion?.text) {
                res.status(502).json({
                    error: 'Could not extract a complete evaluation from the audio. Please speak clearly for at least 5 seconds and try again.',
                });
                return;
            }
            res.json(normalizeSpeakingEvaluation(transcriptText, rawEval));
        }
        catch (err) {
            const formatted = formatClientError(err);
            res.status(formatted.status).json({ error: formatted.message });
        }
    });
    // 3b. Evaluate Speaking Audio (Progressive SSE Stream)
    router.post('/speaking/evaluate-stream', async (req, res) => {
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
        const sendEvent = (event, data) => {
            if (closed || res.writableEnded)
                return;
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
            if (!rawEval.scores && !rawEval.enhancedVersion?.text) {
                sendEvent('error', {
                    message: 'Could not extract a complete evaluation from the audio. Please speak clearly for at least 5 seconds and try again.',
                });
                if (!res.writableEnded)
                    res.end();
                return;
            }
            sendEvent('evaluation', normalizeSpeakingEvaluation(transcriptText, rawEval));
            if (!res.writableEnded)
                res.end();
        }
        catch (err) {
            const formatted = formatClientError(err);
            sendEvent('error', { message: formatted.message });
            if (!res.writableEnded)
                res.end();
        }
        finally {
            clearInterval(heartbeat);
        }
    });
    // 4. Generate Writing Prompt
    router.post('/writing/generate-prompt', async (req, res) => {
        try {
            const day = clampDay(req.body?.day);
            const phase = clampPhase(req.body?.phase);
            const taskType = req.body?.taskType === 'task1' ? 'task1' : 'task2';
            const topic = typeof req.body?.topic === 'string' ? req.body.topic.slice(0, 160) : 'Education & Lifelong Learning';
            const data = await generateJsonWithGemini({
                systemInstruction: 'You are an IELTS Academic Writing Curriculum Architect. Write clear, authentic prompts in English.',
                contents: `Generate an IELTS Academic Writing ${taskType === 'task1' ? 'Task 1 (min 150 words, 20 min)' : 'Task 2 (min 250 words, 40 min)'} prompt for Day ${day}.
${phaseGuidance(phase)}
Topic: "${topic}".
If Task 1: include a crisp, realistic structured data table (columns + 4-5 rows of numbers/percentages) in dataTable so the learner can analyze real figures without needing an image.
If Task 2: leave dataTable empty (headers: [], rows: []).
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
                        dataTable: {
                            type: Type.OBJECT,
                            properties: {
                                caption: { type: Type.STRING },
                                headers: { type: Type.ARRAY, items: { type: Type.STRING } },
                                rows: {
                                    type: Type.ARRAY,
                                    items: {
                                        type: Type.ARRAY,
                                        items: { type: Type.STRING },
                                    },
                                },
                            },
                            required: ['caption', 'headers', 'rows'],
                        },
                    },
                    required: ['taskType', 'title', 'prompt', 'recommendedMinutes', 'minWords', 'structuralTips', 'dataTable'],
                },
            });
            res.json(data);
        }
        catch (err) {
            const formatted = formatClientError(err);
            res.status(formatted.status).json({ error: formatted.message });
        }
    });
    // 5. Evaluate Writing
    router.post('/writing/evaluate', async (req, res) => {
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
            const raw = await generateJsonWithGemini({
                systemInstruction: 'You are an IELTS 8.5+ Writing Examiner. Grade accurately against official IELTS Writing band descriptors and respond in crisp English.',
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
5. Provide 4-5 highlighted upgrades (original -> upgraded, reason, IPA of key term, 2-4 synonyms, IELTS example sentence) ready to save into the Vocabulary Notebook.`,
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
                    },
                    required: ['scores', 'summary', 'flaws', 'enhancedVersion'],
                },
            });
            const rawScores = (raw.scores ?? {});
            const toBand = (v, fallback = 5.5) => {
                const n = Number(v);
                return Number.isFinite(n) && n >= 0 && n <= 9 ? n : fallback;
            };
            const ta = toBand(rawScores.taskAchievement);
            const cc = toBand(rawScores.coherenceCohesion);
            const lr = toBand(rawScores.lexicalResource);
            const gr = toBand(rawScores.grammaticalRange);
            const ov = toBand(rawScores.overall, Math.round(((ta + cc + lr + gr) / 4) * 2) / 2);
            const rawEnhanced = (raw.enhancedVersion ?? {});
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
            });
        }
        catch (err) {
            const formatted = formatClientError(err);
            res.status(formatted.status).json({ error: formatted.message });
        }
    });
    // 6. Generate Reading Passage & Questions
    router.post('/reading/generate', async (req, res) => {
        try {
            const day = clampDay(req.body?.day);
            const phase = clampPhase(req.body?.phase);
            const topic = typeof req.body?.topic === 'string' ? req.body.topic.slice(0, 160) : 'Science & Research';
            const subType = typeof req.body?.subType === 'string' ? req.body.subType.slice(0, 160) : 'Mixed IELTS Questions';
            const data = await generateJsonWithGemini({
                systemInstruction: 'You are an IELTS Academic Reading Test Writer. Produce high-rigor passages with authentic paraphrase traps and unambiguous answer keys in English.',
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
        }
        catch (err) {
            const formatted = formatClientError(err);
            res.status(formatted.status).json({ error: formatted.message });
        }
    });
    // 7. Grade Reading Answers with Quoted Evidence
    router.post('/reading/grade', async (req, res) => {
        try {
            const exercise = req.body?.exercise;
            const answers = req.body?.answers;
            if (!exercise || !Array.isArray(exercise.questions) || !answers || typeof answers !== 'object') {
                res.status(400).json({ error: 'Invalid reading submission payload.' });
                return;
            }
            const data = await generateJsonWithGemini({
                systemInstruction: 'You are an IELTS Reading Examiner. Grade accurately, quote verbatim evidence from the passage, and explain why right answers work and distractor traps fail.',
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
- results array for every question: questionId, userAnswer, correctAnswer, isCorrect, evidenceQuote (exact verbatim quote from the passage, or note if Not Given), explanation (why right answer works and why distractor/trap fails).`,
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
                    },
                    required: ['score', 'total', 'estimatedBand', 'results'],
                },
            });
            res.json(data);
        }
        catch (err) {
            const formatted = formatClientError(err);
            res.status(formatted.status).json({ error: formatted.message });
        }
    });
    // 8. Generate Listening Exercise
    router.post('/listening/generate', async (req, res) => {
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
            const data = await generateJsonWithGemini({
                systemInstruction: 'You are an IELTS Listening Exam Designer. Create natural spoken dialogues or academic monologues with realistic IELTS distractors (self-corrections, qualifiers, paraphrased cues).',
                contents: `Generate an IELTS Listening Section ${section} script and questions for Day ${day} (${phaseGuidance(phase)}).
Topic: "${topic}".
Section guide:
- Section 1/3: Dialogue between 2 speakers (e.g., "Advisor" and "Student", or "Liam" and "Maya").
- Section 2/4: Monologue by 1 speaker (e.g., "Host" or "Lecturer").
Requirements:
- 8 to 12 spoken segments (~320-450 words total), natural spoken English.
- Include realistic IELTS distractors (e.g., mentioning a wrong number/date/option first then correcting it with "Actually...", "Wait, no...", "That used to be...").
- Tag each segment with keywords and optional distractorNote.
- 6 IELTS Listening questions (mix of "gap_fill" ONE WORD AND/OR A NUMBER, and "mcq" A/B/C/D).
- Include 4 keyExpressions from the audio script with IPA, 2-4 synonyms, and an example sentence.`,
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        section: { type: Type.INTEGER },
                        title: { type: Type.STRING },
                        context: { type: Type.STRING },
                        estimatedMinutes: { type: Type.INTEGER },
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
            res.json(data);
        }
        catch (err) {
            const formatted = formatClientError(err);
            res.status(formatted.status).json({ error: formatted.message });
        }
    });
    // 9. Grade Listening
    router.post('/listening/grade', async (req, res) => {
        try {
            const exercise = req.body?.exercise;
            const answers = req.body?.answers;
            if (!exercise || !Array.isArray(exercise.questions) || !answers || typeof answers !== 'object') {
                res.status(400).json({ error: 'Invalid listening submission payload.' });
                return;
            }
            const data = await generateJsonWithGemini({
                systemInstruction: 'You are an IELTS Listening Examiner. Grade answers fairly (case-insensitive for gap-fills) and pinpoint the exact distractor traps in the transcript.',
                contents: `Grade the learner's IELTS Listening answers.
Script segments:
${JSON.stringify(exercise.segments)}

Questions & Official Keys:
${JSON.stringify(exercise.questions)}

Learner Answers:
${JSON.stringify(answers)}

Return score, total, estimatedBand (4.5 to 9.0 in 0.5 steps), and per-question explanation + distractorTrap (what trap the speaker set and how to spot it).`,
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
                                },
                                required: ['questionId', 'userAnswer', 'correctAnswer', 'isCorrect', 'explanation', 'distractorTrap'],
                            },
                        },
                    },
                    required: ['score', 'total', 'estimatedBand', 'results'],
                },
            });
            res.json(data);
        }
        catch (err) {
            const formatted = formatClientError(err);
            res.status(formatted.status).json({ error: formatted.message });
        }
    });
    // 10. Optional Neural TTS Audio Synthesis for Listening
    router.post('/listening/tts', async (req, res) => {
        try {
            const segments = Array.isArray(req.body?.segments) ? req.body.segments : [];
            if (segments.length === 0) {
                res.status(400).json({ error: 'No audio segments provided.' });
                return;
            }
            const ai = getAIClient();
            const scriptText = segments
                .slice(0, 14)
                .map((s) => `${s.speaker || 'Speaker'}: ${s.text || ''}`)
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
        }
        catch (err) {
            const formatted = formatClientError(err);
            res.status(formatted.status).json({ error: formatted.message });
        }
    });
    // 11. Vocabulary Notebook Auto-Enrich (IPA, Synonyms, Example)
    router.post('/notebook/enrich', async (req, res) => {
        try {
            const term = typeof req.body?.term === 'string' ? req.body.term.trim().slice(0, 200) : '';
            const context = typeof req.body?.context === 'string' ? req.body.context.trim().slice(0, 300) : '';
            if (!term) {
                res.status(400).json({ error: 'Please enter a word, phrase, or sentence pattern first.' });
                return;
            }
            const data = await generateJsonWithGemini({
                systemInstruction: 'You are an IELTS Lexicographer. Return accurate British/International English IPA, natural Band 7.5+ synonyms/paraphrases, and an authentic IELTS example sentence.',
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
        }
        catch (err) {
            const formatted = formatClientError(err);
            res.status(formatted.status).json({ error: formatted.message });
        }
    });
    router.all('*', (_req, res) => {
        res.status(404).json({ error: 'API endpoint not found.' });
    });
    return router;
}
