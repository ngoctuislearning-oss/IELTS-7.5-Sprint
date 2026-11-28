import { DayPlan, PhaseInfo, PhaseNumber } from '../types';

export const SPRINT_START_ISO = '2026-11-28';
export const SPRINT_END_ISO = '2027-02-25';
export const TOTAL_DAYS = 90;

export const PHASES: PhaseInfo[] = [
  {
    phase: 1,
    title: 'Phase 1: Foundation & Error Elimination',
    subtitle: 'Fix high-frequency pronunciation & grammar slips, build core topic vocabulary & paragraph templates',
    dayStart: 1,
    dayEnd: 30,
    dateRange: 'Nov 28 – Dec 27, 2026',
    targetBand: '5.5 – 6.0',
    focusSummary:
      'Eliminate ending-sound drops, stabilize word stress, master core verb tenses/articles, and drill foundational IELTS question templates within 2 hours/day.',
  },
  {
    phase: 2,
    title: 'Phase 2: Band 6.5–7.0 Upgrade — Depth, Cohesion & Timing',
    subtitle: 'Upgrade everyday phrasing to Band 7+ collocations, connected speech, timed essays & tricky distractors',
    dayStart: 31,
    dayEnd: 60,
    dateRange: 'Dec 28, 2026 – Jan 26, 2027',
    targetBand: '6.5 – 7.0',
    focusSummary:
      'Replace generic phrasing with natural Band 7+ lexical chunks, sustain 2-minute Part 2 monologues + Part 3 abstract reasoning, write full timed tasks, and neutralize Reading/Listening traps.',
  },
  {
    phase: 3,
    title: 'Phase 3: Band 7.5 Execution & Exam Conditioning',
    subtitle: 'Timed exam-style drills, error-log remediation, sharper argumentation & rapid active recall',
    dayStart: 61,
    dayEnd: 90,
    dateRange: 'Jan 27 – Feb 25, 2027',
    targetBand: '7.5',
    focusSummary:
      'Execute under full exam pressure, sharpen Task Response & analytical depth for 7.5+, clear recurring grammar/pronunciation slips, and lock in active recall from your Notebook.',
  },
];

const TOPICS = [
  'Education & Lifelong Learning',
  'Work, Careers & Remote Collaboration',
  'Technology, Automation & AI',
  'Environment, Energy & Climate Action',
  'Urbanization, Housing & Public Spaces',
  'Health, Nutrition & Mental Wellbeing',
  'Media, Journalism & Digital Culture',
  'Science, Research & Innovation',
  'Transport, Mobility & Infrastructure',
  'Globalization, Trade & Cultural Identity',
  'Crime, Law & Public Safety',
  'Consumerism, Advertising & Finance',
  'History, Heritage & Architecture',
  'Tourism, Travel & Conservation',
  'Family, Demographics & Ageing Societies',
];

const SPEAKING_SUBTYPES_BY_PHASE: Record<PhaseNumber, string[]> = {
  1: [
    'Part 1 Fluency + Ending Sounds (/s/, /z/, /t/, /d/, /ed/)',
    'Part 1 Extended Answers (Reason + Example) + Word Stress',
    'Part 2 Structured 90s Story + Past Tense Accuracy',
    'Part 1 & 2 Transition Linking + Vowel Clarity',
  ],
  2: [
    'Part 2 Full 2-Minute Monologue (1-min Prep) + Connected Speech',
    'Part 3 Abstract Comparison & Hedging Language',
    'Part 2 + Part 3 Follow-Up Depth & Band 7+ Collocations',
    'Part 3 Cause-Effect Reasoning + Intonation Contrast',
  ],
  3: [
    'Full Timed Speaking Simulation (Part 2 + Part 3 Rapid Fire)',
    'Part 3 Nuanced Counter-Arguments & C1/C2 Precision',
    'Error-Remediation Speaking Drill (Pronunciation & Complex Clauses)',
    'Band 7.5+ Spontaneous Abstract Defense',
  ],
};

const WRITING_SUBTYPES_BY_PHASE: Record<PhaseNumber, string[]> = {
  1: [
    'Task 2 Paragraph Blueprint (Topic Sentence + Explanation + Example)',
    'Task 1 Academic Overview + Key Trend Verbs & Prepositions',
    'Task 2 Opinion Essay: Clear Position & Cohesive Devices',
    'Task 1 Bar/Line Chart Comparisons + Eliminating Article/Plural Slips',
  ],
  2: [
    'Task 2 Discussion / Both Views Essay (40-min Timed)',
    'Task 1 Process Diagram or Map Comparison (20-min Timed)',
    'Task 2 Problem–Solution / Cause–Effect with Band 7+ Collocations',
    'Task 1 Mixed Charts: High-Precision Data Synthesis',
  ],
  3: [
    'Task 2 Full Exam Condition (40 min, 270+ words, Band 7.5+ Argumentation)',
    'Task 1 Full Exam Condition (20 min, Crisp Overview & Grouped Data)',
    'Task 2 Complex Two-Part Prompt & Concession Paragraphs',
    'Timed Essay Upgrade: Upgrading Simple Clauses to Band 8 Structures',
  ],
};

const READING_SUBTYPES_BY_PHASE: Record<PhaseNumber, string[]> = {
  1: [
    'True / False / Not Given Foundations + Keyword Scanning',
    'Gap-Fill & Summary Completion (Grammar Prediction)',
    'Multiple Choice Main Idea + Synonym Mapping',
    'Matching Paragraphs & Skimming Topic Sentences',
  ],
  2: [
    'Matching Headings (Distinguishing Main Idea vs. Supporting Detail)',
    'Tricky TFNG & Yes/No/Not Given Qualifier Traps',
    'Summary Completion Without Word Bank (Paraphrase Precision)',
    'Timed Academic Passage (18-min Pace + Distractor Analysis)',
  ],
  3: [
    'Full-Speed Section 3 Academic Passage + Inference MCQ',
    'High-Density Matching Headings + Author Attitude (YNNG)',
    'Exam-Paced Multi-Question Drill + Trap Elimination',
    'Rapid Evidence Pinpointing under Strict Time Cap',
  ],
};

const LISTENING_SUBTYPES_BY_PHASE: Record<PhaseNumber, string[]> = {
  1: [
    'Section 1 Everyday Dialogue (Numbers, Dates, Spelling & Plurals)',
    'Section 2 Monologue (Signposting & Basic Distractors)',
    'Form & Note Completion + Consonant Cluster Recognition',
    'Multiple Choice Basics + Speaker Self-Corrections',
  ],
  2: [
    'Section 3 Academic Discussion (Agreement/Disagreement & Attitude)',
    'Section 2 Map/Facility Orientation + Paraphrased Clues',
    'Distractor Mastery: Catching "Actually / Wait / Rather" Shifts',
    'Section 4 Lecture Note Completion (Academic Signposting)',
  ],
  3: [
    'Section 4 Dense Academic Lecture (Single-Play Exam Condition)',
    'Section 3 Fast Multi-Speaker Negotiation & Opinion Shifts',
    'Mixed High-Speed Gap-Fill + Complex MCQ Traps',
    'Full Listening Concentration & Spelling Accuracy Audit',
  ],
};

function addDaysISO(baseISO: string, offsetDays: number): string {
  const [year, month, day] = baseISO.split('-').map(Number);
  const d = new Date(year, month - 1, day + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
}

export function formatReadableDate(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number);
  const d = new Date(year, month - 1, day);
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function getPhaseForDay(day: number): PhaseInfo {
  if (day <= 30) return PHASES[0];
  if (day <= 60) return PHASES[1];
  return PHASES[2];
}

export function buildCurriculum(): DayPlan[] {
  const days: DayPlan[] = [];
  let studyDayCounter = 0;

  for (let day = 1; day <= TOTAL_DAYS; day++) {
    const dateISO = addDaysISO(SPRINT_START_ISO, day - 1);
    const dateFormatted = formatReadableDate(dateISO);
    const phaseInfo = getPhaseForDay(day);
    const phase = phaseInfo.phase;
    const isReviewDay = day % 7 === 0 || day === 90;

    if (isReviewDay) {
      const weekNum = Math.ceil(day / 7);
      days.push({
        day,
        dateISO,
        dateFormatted,
        phase,
        isReviewDay: true,
        topic: day === 90 ? 'Final Sprint Consolidation & Band 7.5 Readiness' : `Week ${weekNum} Review & Weak-Spot Remediation`,
        objective:
          phase === 1
            ? 'Lock in foundational grammar & pronunciation fixes and actively recall this week’s core phrases.'
            : phase === 2
              ? 'Audit recurring Writing/Speaking errors, drill tricky distractors, and upgrade notebook collocations.'
              : 'Simulate rapid exam recall, eliminate stubborn Band 7.0 bottlenecks, and finalize exam-day confidence.',
        totalMinutes: 105,
        coreFocusTags: ['Weak-Spot Drill', 'Notebook Recall', 'Error Audit'],
        blocks: [
          {
            id: `day-${day}-b1`,
            label: 'Block 1 · 55 min',
            skill: day % 14 === 0 ? 'writing' : 'speaking',
            minutes: 55,
            taskTitle:
              day % 14 === 0
                ? 'Timed Writing Remediation & Rewrite'
                : 'Speaking Pronunciation & Fluency Remediation',
            taskDetail:
              day % 14 === 0
                ? 'Re-attempt a prompt from this week, fix previous grammar/cohesion slips, and compare against Band 7.5+ structure.'
                : 'Record a fresh response focusing on ending sounds, word stress, and upgrading weak phrasing to Band 7.5+.',
            subType:
              day % 14 === 0
                ? 'Weekly Error-Log Essay Upgrade'
                : 'Weekly Pronunciation & Fluency Audit',
          },
          {
            id: `day-${day}-b2`,
            label: 'Block 2 · 50 min',
            skill: 'review',
            minutes: 50,
            taskTitle: 'Notebook Flashcard Quiz & Active Recall',
            taskDetail:
              'Complete a self-test across "Needs Review" Notebook entries: speak each phrase aloud using IPA and build 1 original IELTS sentence.',
            subType: 'Spaced Active Recall Session',
          },
        ],
      });
      continue;
    }

    const pairIndex = Math.floor(studyDayCounter / 2);
    const topic = TOPICS[pairIndex % TOPICS.length];
    const isSpeakingReadingDay = studyDayCounter % 2 === 0;
    const subIdx = pairIndex;
    studyDayCounter++;

    if (isSpeakingReadingDay) {
      const spSub = SPEAKING_SUBTYPES_BY_PHASE[phase][subIdx % SPEAKING_SUBTYPES_BY_PHASE[phase].length];
      const rdSub = READING_SUBTYPES_BY_PHASE[phase][subIdx % READING_SUBTYPES_BY_PHASE[phase].length];
      days.push({
        day,
        dateISO,
        dateFormatted,
        phase,
        isReviewDay: false,
        topic,
        objective: `Build ${phaseInfo.targetBand} fluency on "${topic}" and sharpen academic reading precision within 2 hours.`,
        totalMinutes: 115,
        coreFocusTags: ['Speaking Audio AI', 'Reading Evidence', 'Notebook'],
        blocks: [
          {
            id: `day-${day}-b1`,
            label: 'Block 1 · 60 min',
            skill: 'speaking',
            minutes: 60,
            taskTitle: `Speaking Lab: ${spSub}`,
            taskDetail: `Record your spoken answer on "${topic}", inspect the IPA & pronunciation breakdown, and save 3+ Band 7.5+ upgrades to your Notebook.`,
            subType: spSub,
          },
          {
            id: `day-${day}-b2`,
            label: 'Block 2 · 55 min',
            skill: 'reading',
            minutes: 55,
            taskTitle: `Reading Lab + Notebook: ${rdSub}`,
            taskDetail: `Complete a timed passage on "${topic}" (45 min) + 10 min active review of today's saved academic phrases.`,
            subType: rdSub,
          },
        ],
      });
    } else {
      const wrSub = WRITING_SUBTYPES_BY_PHASE[phase][subIdx % WRITING_SUBTYPES_BY_PHASE[phase].length];
      const lsSub = LISTENING_SUBTYPES_BY_PHASE[phase][subIdx % LISTENING_SUBTYPES_BY_PHASE[phase].length];
      days.push({
        day,
        dateISO,
        dateFormatted,
        phase,
        isReviewDay: false,
        topic,
        objective: `Master structured Writing on "${topic}" and train distractor resistance in Listening within 2 hours.`,
        totalMinutes: 115,
        coreFocusTags: ['Writing Evaluation', 'Listening Traps', 'Notebook'],
        blocks: [
          {
            id: `day-${day}-b1`,
            label: 'Block 1 · 60 min',
            skill: 'writing',
            minutes: 60,
            taskTitle: `Writing Lab: ${wrSub}`,
            taskDetail: `Plan, draft under timer, and evaluate your response on "${topic}". Inspect the Band 7.5+ enhanced rewrite and harvest collocations.`,
            subType: wrSub,
          },
          {
            id: `day-${day}-b2`,
            label: 'Block 2 · 55 min',
            skill: 'listening',
            minutes: 55,
            taskTitle: `Listening Lab + Notebook: ${lsSub}`,
            taskDetail: `Play audio synthesis on "${topic}", answer questions, dissect distractor traps (45 min) + 10 min Notebook recall.`,
            subType: lsSub,
          },
        ],
      });
    }
  }

  return days;
}

export const CURRICULUM_DAYS: DayPlan[] = buildCurriculum();

export function detectTodaySprintDay(now: Date = new Date()): {
  detectedDay: number;
  status: 'before_start' | 'active' | 'completed';
  localDateISO: string;
} {
  const localY = now.getFullYear();
  const localM = String(now.getMonth() + 1).padStart(2, '0');
  const localD = String(now.getDate()).padStart(2, '0');
  const localDateISO = `${localY}-${localM}-${localD}`;

  const [sy, sm, sd] = SPRINT_START_ISO.split('-').map(Number);
  const startMidnight = new Date(sy, sm - 1, sd).getTime();
  const todayMidnight = new Date(localY, now.getMonth(), now.getDate()).getTime();
  const diffDays = Math.round((todayMidnight - startMidnight) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return { detectedDay: 1, status: 'before_start', localDateISO };
  }
  if (diffDays >= TOTAL_DAYS) {
    return { detectedDay: TOTAL_DAYS, status: 'completed', localDateISO };
  }
  return { detectedDay: diffDays + 1, status: 'active', localDateISO };
}
