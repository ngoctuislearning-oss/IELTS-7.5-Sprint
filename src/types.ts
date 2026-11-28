export type SkillId = 'speaking' | 'writing' | 'reading' | 'listening' | 'review';

export type PhaseNumber = 1 | 2 | 3;

export interface PhaseInfo {
  phase: PhaseNumber;
  title: string;
  subtitle: string;
  dayStart: number;
  dayEnd: number;
  dateRange: string;
  targetBand: string;
  focusSummary: string;
}

export interface StudyBlock {
  id: string;
  label: string;
  skill: SkillId;
  minutes: number;
  taskTitle: string;
  taskDetail: string;
  subType: string;
}

export interface DayPlan {
  day: number;
  dateISO: string;
  dateFormatted: string;
  phase: PhaseNumber;
  isReviewDay: boolean;
  topic: string;
  objective: string;
  totalMinutes: number;
  blocks: StudyBlock[];
  coreFocusTags: string[];
}

export interface DailyLessonPack {
  day: number;
  generatedAt: string;
  warmupTip: string;
  grammarOrDeliveryTarget: string;
  targetExpressions: {
    term: string;
    tag: string;
    ipa: string;
    synonyms: string[];
    example: string;
  }[];
  blockPrompts: {
    primaryPrompt: string;
    secondaryFocus: string;
  };
}

export interface NotebookEntry {
  id: string;
  term: string;
  tag: string;
  ipa: string;
  synonyms: string[];
  example: string;
  lessonContext?: string;
  status: 'needs_review' | 'mastered';
  createdAt: string;
  lastReviewedAt?: string;
}

export interface PronunciationIssue {
  word: string;
  userAttempt: string;
  targetIPA: string;
  tip: string;
}

export interface EnhancedHighlight {
  original: string;
  upgraded: string;
  reason: string;
  ipa: string;
  synonyms: string[];
  example: string;
}

export interface SpeakingEvaluation {
  transcript: string;
  pronunciation: {
    summary: string;
    intonationAndStress: string;
    issues: PronunciationIssue[];
  };
  scores: {
    overall: number;
    fluencyCoherence: number;
    lexicalResource: number;
    grammaticalRange: number;
    pronunciation: number;
  };
  criteriaFeedback: {
    fluency: string;
    lexical: string;
    grammar: string;
    pronunciation: string;
  };
  enhancedVersion: {
    text: string;
    highlights: EnhancedHighlight[];
  };
}

export interface WritingFlaw {
  category: string;
  excerpt: string;
  issue: string;
  fix: string;
}

export interface WritingEvaluation {
  scores: {
    overall: number;
    taskAchievement: number;
    coherenceCohesion: number;
    lexicalResource: number;
    grammaticalRange: number;
  };
  summary: string;
  flaws: WritingFlaw[];
  enhancedVersion: {
    text: string;
    highlights: EnhancedHighlight[];
  };
}

export interface ReadingQuestion {
  id: string;
  type: 'tfng' | 'headings' | 'gap_fill' | 'mcq';
  prompt: string;
  options?: string[];
  correctAnswer: string;
}

export interface ReadingExercise {
  title: string;
  topic: string;
  estimatedMinutes: number;
  passageParagraphs: { label: string; text: string }[];
  questions: ReadingQuestion[];
  keyVocabulary: {
    term: string;
    ipa: string;
    synonyms: string[];
    example: string;
  }[];
}

export interface ReadingGradeResult {
  score: number;
  total: number;
  estimatedBand: number;
  results: {
    questionId: string;
    userAnswer: string;
    correctAnswer: string;
    isCorrect: boolean;
    evidenceQuote: string;
    explanation: string;
  }[];
}

export interface ListeningQuestion {
  id: string;
  type: 'gap_fill' | 'mcq';
  prompt: string;
  options?: string[];
  correctAnswer: string;
}

export interface ListeningSegment {
  speaker: string;
  text: string;
  keywords: string[];
  distractorNote?: string;
}

export interface ListeningExercise {
  section: number;
  title: string;
  context: string;
  estimatedMinutes: number;
  segments: ListeningSegment[];
  questions: ListeningQuestion[];
  keyExpressions: {
    term: string;
    ipa: string;
    synonyms: string[];
    example: string;
  }[];
}

export interface ListeningGradeResult {
  score: number;
  total: number;
  estimatedBand: number;
  results: {
    questionId: string;
    userAnswer: string;
    correctAnswer: string;
    isCorrect: boolean;
    explanation: string;
    distractorTrap: string;
  }[];
}

export interface AttemptRecord {
  id: string;
  day: number;
  skill: 'speaking' | 'writing' | 'reading' | 'listening';
  title: string;
  estimatedBand: number;
  timestamp: string;
  summary: string;
  testBankKey?: string;
}

export interface TestBankLaunchContext {
  testId: string;
  moduleKey: string;
  editionLabel: string;
  testTitle: string;
  skill: 'speaking' | 'writing' | 'reading' | 'listening';
  topic: string;
  readingSubType?: string;
  listeningSection?: number;
  writingTask1?: {
    title: string;
    prompt: string;
    dataTable: { caption: string; headers: string[]; rows: string[][] };
  };
  writingTask2?: {
    title: string;
    prompt: string;
  };
  speakingParts?: {
    part1Topic: string;
    part1Questions: string[];
    part2Prompt: string;
    part2Bullets: string[];
    part3Topic: string;
    part3Questions: string[];
  };
}

export interface DayCompletion {
  completedBlockIds: string[];
  completedAt?: string;
  busyModeCompletedAt?: string;
  busyModeOption?: 'speaking_part1' | 'notebook_10';
  minutesLogged: number;
}

export interface StreakState {
  currentStreak: number;
  longestStreak: number;
  activeDates: string[];
  frozenDates: string[];
  weekStartISO: string;
  freezesRemaining: number;
  lastEvaluatedDateISO: string;
}

export interface SprintBackupData {
  version: number;
  exportedAt: string;
  completedDays: Record<number, DayCompletion>;
  attempts: AttemptRecord[];
  notebook: NotebookEntry[];
  dailyPacks: Record<number, DailyLessonPack>;
  streak?: StreakState;
}

