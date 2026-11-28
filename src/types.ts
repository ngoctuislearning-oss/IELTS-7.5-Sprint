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

export interface MicroLessonExample {
  label: string;
  weakOrTrap: string;
  strongOrFix: string;
}

export interface MicroLesson {
  title: string;
  weaknessTargeted: string;
  ruleExplanation: string;
  examples: MicroLessonExample[];
  quickCheckTip: string;
}

export interface PronunciationDeliveryCoach {
  phoneticFocus: string;
  pronounceVsElideRule: string;
  intonationPattern: string;
  practiceSentences: {
    sentence: string;
    focusNote: string;
  }[];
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
  microLesson?: MicroLesson;
  pronunciationCoach?: PronunciationDeliveryCoach;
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
  microLesson?: MicroLesson;
}

// ---------- Writing Task 1 Visual Specs (All 7 IELTS Formats) ----------
export type WritingTask1Format =
  | 'line'
  | 'bar'
  | 'pie'
  | 'table'
  | 'process'
  | 'map'
  | 'mixed';

export type WritingTask2Category =
  | 'opinion'
  | 'discussion'
  | 'advantages_disadvantages'
  | 'problem_solution'
  | 'two_part';

export interface ChartSeries {
  name: string;
  values: number[];
  color?: string;
}

export interface LineChartVisual {
  kind: 'line';
  title: string;
  subtitle?: string;
  yAxisLabel: string;
  unit?: string;
  xLabels: string[];
  series: ChartSeries[];
}

export interface BarChartVisual {
  kind: 'bar';
  title: string;
  subtitle?: string;
  variant: 'grouped' | 'stacked';
  yAxisLabel: string;
  unit?: string;
  categories: string[];
  series: ChartSeries[];
}

export interface PieSlice {
  label: string;
  value: number;
  color?: string;
}

export interface PiePanel {
  panelTitle: string;
  slices: PieSlice[];
}

export interface PieChartsVisual {
  kind: 'pie';
  title: string;
  subtitle?: string;
  unit?: string;
  charts: PiePanel[];
}

export interface TableVisual {
  kind: 'table';
  caption: string;
  headers: string[];
  rows: string[][];
}

export interface ProcessStep {
  id: string;
  stepNumber: number;
  label: string;
  detail: string;
  stageTag?: string;
}

export interface ProcessDiagramVisual {
  kind: 'process';
  title: string;
  subtitle?: string;
  isCyclical: boolean;
  steps: ProcessStep[];
  cycleReturnNote?: string;
}

export interface MapFeature {
  id: string;
  label: string;
  category: 'building' | 'green' | 'water' | 'road' | 'facility' | 'transport' | 'residential';
  x: number; // 0-100 SVG viewBox percent
  y: number; // 0-100 SVG viewBox percent
  w: number; // width in 0-100 units
  h: number; // height in 0-100 units
  shape?: 'rect' | 'circle' | 'pill';
}

export interface MapPanel {
  yearLabel: string;
  features: MapFeature[];
  roadNotes?: string;
}

export interface MapComparisonVisual {
  kind: 'map';
  title: string;
  subtitle?: string;
  compassNorth?: boolean;
  waterStrip?: { position: 'top' | 'bottom' | 'left' | 'right'; label: string };
  mainRoad?: { orientation: 'horizontal' | 'vertical'; position: number; label: string };
  before: MapPanel;
  after: MapPanel;
}

export type SingleVisualPanel =
  | LineChartVisual
  | BarChartVisual
  | PieChartsVisual
  | TableVisual;

export interface MixedChartVisual {
  kind: 'mixed';
  title: string;
  subtitle?: string;
  primary: SingleVisualPanel;
  secondary: SingleVisualPanel;
}

export type WritingTask1VisualSpec =
  | LineChartVisual
  | BarChartVisual
  | PieChartsVisual
  | TableVisual
  | ProcessDiagramVisual
  | MapComparisonVisual
  | MixedChartVisual;

// ---------- Reading Types ----------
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
  microLesson?: MicroLesson;
}

// ---------- Listening Types (All Core IELTS Exam Formats) ----------
export type ListeningFormat =
  | 'form_note'
  | 'mcq'
  | 'matching'
  | 'map_labeling'
  | 'flowchart';

export type ListeningQuestionType =
  | 'form_note'
  | 'gap_fill'
  | 'mcq'
  | 'matching'
  | 'map_labeling'
  | 'flowchart';

export interface ListeningQuestion {
  id: string;
  type: ListeningQuestionType;
  prompt: string;
  options?: string[];
  correctAnswer: string;
  wordLimitRule?: string;
  maxWords?: number;
  multiSelect?: boolean;
  maxSelections?: number;
  stepLabel?: string;
}

export interface ListeningMapPin {
  letter: string; // e.g., 'A'..'H'
  x: number; // 0-100
  y: number; // 0-100
  hintLabel?: string;
}

export interface ListeningMapLandmark {
  label: string;
  category: 'building' | 'green' | 'water' | 'road' | 'entrance';
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ListeningMapSpec {
  title: string;
  subtitle?: string;
  compassNorth?: boolean;
  landmarks: ListeningMapLandmark[];
  pins: ListeningMapPin[];
}

export interface ListeningSegment {
  speaker: string;
  text: string;
  keywords: string[];
  distractorNote?: string;
}

export interface ListeningExercise {
  section: number;
  format?: ListeningFormat | 'mixed';
  title: string;
  context: string;
  estimatedMinutes: number;
  wordLimitBanner?: string;
  matchingBoxTitle?: string;
  matchingOptions?: string[];
  mapSpec?: ListeningMapSpec;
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
    wordLimitViolation?: string;
  }[];
  microLesson?: MicroLesson;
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
  listeningFormat?: ListeningFormat;
  listeningMapSpec?: ListeningMapSpec;
  writingTask1?: {
    title: string;
    prompt: string;
    task1Format?: WritingTask1Format;
    visualSpec?: WritingTask1VisualSpec;
    dataTable: { caption: string; headers: string[]; rows: string[][] };
  };
  writingTask2?: {
    title: string;
    prompt: string;
    task2Type?: WritingTask2Category;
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
