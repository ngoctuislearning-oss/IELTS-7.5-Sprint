export interface SpeakingTopicSeed {
  id: string;
  topic: string;
  part1Questions: string[];
  part2CueCard: {
    prompt: string;
    bullets: string[];
  };
  part3Questions: string[];
}

export const DIVERSE_IELTS_SPEAKING_TOPICS: SpeakingTopicSeed[] = [
  {
    id: 'technology',
    topic: 'Technology & Digital Habits',
    part1Questions: [
      'Which app or digital tool do you rely on most during an ordinary day?',
      'How do you decide when to put your phone away and take a screen break?',
      'Do you prefer learning new software by watching tutorials or experimenting on your own?',
      'Has technology changed the way you keep in touch with close friends?',
    ],
    part2CueCard: {
      prompt: 'Describe a piece of technology or digital tool that genuinely improved your daily routine.',
      bullets: [
        'What the tool or device is',
        'How you first started using it',
        'What specific problem it helped you solve',
        'And explain why you would recommend it to others',
      ],
    },
    part3Questions: [
      'Why do some people become overly dependent on smartphones while others manage them effortlessly?',
      'Should schools restrict personal devices during lessons or teach students how to use them responsibly?',
    ],
  },
  {
    id: 'environment',
    topic: 'Environment & Climate Responsibility',
    part1Questions: [
      'What small eco-friendly habit do you already practice in your daily life?',
      'Is recycling easy and convenient in the neighborhood where you live?',
      'Do you enjoy spending time in parks, forests, or natural areas on weekends?',
      'Have weather patterns in your city felt noticeably different in recent years?',
    ],
    part2CueCard: {
      prompt: 'Describe a local environmental issue or green initiative you have noticed in your city.',
      bullets: [
        'What the issue or initiative involves',
        'Where you saw or learned about it',
        'How local residents reacted to it',
        'And explain what long-term impact it could have',
      ],
    },
    part3Questions: [
      'Who carries greater responsibility for cutting pollution: individual consumers or large corporations?',
      'Why do governments sometimes struggle to pass strict environmental laws even when citizens support them?',
    ],
  },
  {
    id: 'work_life_balance',
    topic: 'Work-Life Balance & Career Paths',
    part1Questions: [
      'What part of the day do you feel most focused and productive?',
      'How do you usually unwind after a demanding workday or study session?',
      'Would you rather have a predictable daily schedule or flexible working hours?',
      'Do you think checking work messages in the evening is ever helpful?',
    ],
    part2CueCard: {
      prompt: 'Describe a busy period in your work or studies that taught you how to manage your time better.',
      bullets: [
        'When this busy period happened',
        'Why your workload was unusually heavy',
        'What practical steps you took to cope',
        'And explain what you learned about balancing effort and rest',
      ],
    },
    part3Questions: [
      'Why has remote and hybrid work made it harder for many professionals to switch off mentally?',
      'Do shorter workweeks actually improve productivity, or do they only benefit certain industries?',
    ],
  },
  {
    id: 'culture',
    topic: 'Culture, Traditions & Festivals',
    part1Questions: [
      'Which traditional holiday or celebration do people in your country look forward to most?',
      'Are traditional customs still popular among young people where you live?',
      'Have you ever attended a cultural event or festival from a different region?',
      'What kind of traditional food or craft best represents your hometown?',
    ],
    part2CueCard: {
      prompt: 'Describe a cultural tradition or local celebration that you find meaningful.',
      bullets: [
        'What the tradition or celebration is',
        'When and how people usually observe it',
        'Who you typically share it with',
        'And explain why it remains important in modern society',
      ],
    },
    part3Questions: [
      'How does globalization threaten or revitalize local traditions among younger generations?',
      'Should public funds be spent preserving historic customs when cities face urgent modern needs?',
    ],
  },
  {
    id: 'urbanization',
    topic: 'Urbanization, Cities & Neighbourhoods',
    part1Questions: [
      'What do you like most about the neighborhood you currently live in?',
      'Do you prefer living in a lively city center or a quieter residential suburb?',
      'What kind of public space, like a café or park, do you visit most often?',
      'If you could change one thing about streets or buildings in your city, what would it be?',
    ],
    part2CueCard: {
      prompt: 'Describe a public space in your city—such as a park, library, or square—where people love to gather.',
      bullets: [
        'Where this place is located',
        'What it looks like and what facilities it offers',
        'What kinds of people spend time there',
        'And explain why this space makes the city more livable',
      ],
    },
    part3Questions: [
      'What problems arise when major cities grow faster than their housing and transport systems?',
      'How can urban planners design high-density neighborhoods without making residents feel isolated?',
    ],
  },
  {
    id: 'media',
    topic: 'Media, News & Social Platforms',
    part1Questions: [
      'How do you usually catch up on current events or news stories?',
      'Do you prefer reading detailed articles or watching short video summaries?',
      'Have you ever unfollowed an account or stopped reading a news source? Why?',
      'Do you think social media helps people discover useful ideas or mostly wastes time?',
    ],
    part2CueCard: {
      prompt: 'Describe a podcast, documentary, or article that changed the way you thought about a topic.',
      bullets: [
        'What it was about and where you found it',
        'Why you decided to listen to or read it',
        'What key insight surprised you most',
        'And explain how it influenced your perspective afterward',
      ],
    },
    part3Questions: [
      'Why does sensational or misleading news often spread faster online than verified reporting?',
      'Should social media platforms be legally responsible for fact-checking viral content?',
    ],
  },
  {
    id: 'travel',
    topic: 'Travel, Tourism & Cultural Exchange',
    part1Questions: [
      'Do you enjoy planning every detail of a trip, or do you prefer spontaneous travel?',
      'What kind of place do you find most relaxing for a short weekend getaway?',
      'Do you like buying souvenirs or taking photos when visiting somewhere new?',
      'Is there a region or country you hope to explore in the next few years?',
    ],
    part2CueCard: {
      prompt: 'Describe a memorable journey or trip that did not go entirely according to plan.',
      bullets: [
        'Where you were traveling and who was with you',
        'What unexpected change or problem happened',
        'How you handled the situation',
        'And explain why the experience turned out to be memorable',
      ],
    },
    part3Questions: [
      'How can popular tourist destinations protect local culture and housing from overtourism?',
      'Do people gain deeper cultural understanding from traveling abroad or from interacting with diverse communities at home?',
    ],
  },
  {
    id: 'psychology',
    topic: 'Psychology, Habits & Decision-Making',
    part1Questions: [
      'Are you the kind of person who makes decisions quickly or weighs every option carefully?',
      'What daily habit has been easiest for you to stick with over time?',
      'Do you usually ask friends for advice before making a major choice?',
      'When you feel stressed, what helps you reset your mood fastest?',
    ],
    part2CueCard: {
      prompt: 'Describe a positive habit you built or a difficult decision you made that paid off.',
      bullets: [
        'What the habit or decision was',
        'What motivated you to start or choose it',
        'What obstacles made it challenging at first',
        'And explain how it has benefited you since then',
      ],
    },
    part3Questions: [
      'Why do people often struggle to stick to long-term goals even when they know the benefits?',
      'How much do advertising and social norms shape choices we believe are purely personal?',
    ],
  },
  {
    id: 'health',
    topic: 'Health, Sleep & Mental Wellbeing',
    part1Questions: [
      'What kind of physical activity do you enjoy doing to stay active?',
      'Do you usually get enough sleep during the week, or do you catch up on weekends?',
      'Has your attitude toward healthy eating changed over the past few years?',
      'Do you think walking outdoors helps your concentration more than staying indoors?',
    ],
    part2CueCard: {
      prompt: 'Describe something you do regularly to protect your physical or mental wellbeing.',
      bullets: [
        'What the activity or routine is',
        'When and how often you do it',
        'How it makes you feel afterward',
        'And explain why it is an essential part of your week',
      ],
    },
    part3Questions: [
      'Why do modern office jobs make it harder for adults to maintain good physical health?',
      'Should healthcare systems focus more on preventing lifestyle illnesses rather than only treating them?',
    ],
  },
  {
    id: 'consumerism',
    topic: 'Consumerism, Shopping & Minimalism',
    part1Questions: [
      'Do you prefer shopping in physical stores or ordering items online?',
      'Before buying something expensive, do you read customer reviews carefully?',
      'Have you ever regretted buying something on impulse?',
      'Do you think owning fewer things makes daily life calmer?',
    ],
    part2CueCard: {
      prompt: 'Describe an item you bought that turned out to be much more useful than you expected.',
      bullets: [
        'What the item is and where you bought it',
        'Why you originally decided to purchase it',
        'How you use it in your daily life',
        'And explain why it feels worth every penny',
      ],
    },
    part3Questions: [
      'How do online algorithms and influencer marketing encourage unnecessary impulse buying?',
      'Is minimalism a realistic lifestyle for ordinary families, or mainly a trend for affluent consumers?',
    ],
  },
  {
    id: 'transport',
    topic: 'Public Transport & Daily Commutes',
    part1Questions: [
      'How do you usually travel around your city on weekdays?',
      'Do you use commute time to listen to audio, read, or simply rest?',
      'Is public transport reliable and affordable where you live?',
      'What frustrates you most about rush-hour traffic in busy cities?',
    ],
    part2CueCard: {
      prompt: 'Describe a pleasant or unusually smooth journey you had on public transport.',
      bullets: [
        'Where you were going and which transport you took',
        'What made the trip stand out from normal commutes',
        'Who or what you noticed during the journey',
        'And explain how better transit affects quality of life',
      ],
    },
    part3Questions: [
      'What incentives actually persuade commuters to switch from private cars to buses or trains?',
      'How will electric vehicles and autonomous transit reshape cities over the next twenty years?',
    ],
  },
  {
    id: 'food_culture',
    topic: 'Food Culture, Cooking & Dining',
    part1Questions: [
      'Do you enjoy cooking meals from scratch or prefer quick, simple dishes?',
      'What is a street food or home-cooked dish you never get tired of eating?',
      'Do you like trying unfamiliar international cuisines when eating out?',
      'Who taught you most of what you know about preparing food?',
    ],
    part2CueCard: {
      prompt: 'Describe a memorable meal you shared with friends or family.',
      bullets: [
        'Where you had the meal and what the occasion was',
        'What dishes were served',
        'Who was there and what you talked about',
        'And explain why that meal stayed in your memory',
      ],
    },
    part3Questions: [
      'Why has food delivery become so dominant in cities despite being more expensive than home cooking?',
      'Does fast-food convenience erode traditional culinary skills among younger adults?',
    ],
  },
  {
    id: 'arts_creativity',
    topic: 'Art, Music & Creativity',
    part1Questions: [
      'What kind of music helps you concentrate or lifts your mood?',
      'Did you enjoy drawing, painting, or music classes when you were at school?',
      'Do you think everyday objects—like furniture or websites—count as art?',
      'Have you visited a museum, gallery, or live performance recently?',
    ],
    part2CueCard: {
      prompt: 'Describe a song, film, or piece of art that left a lasting impression on you.',
      bullets: [
        'What the artwork or performance is',
        'When and where you first encountered it',
        'What emotions or ideas it conveyed',
        'And explain why it still resonates with you today',
      ],
    },
    part3Questions: [
      'Why do creative subjects often receive less school funding than science and mathematics?',
      'Can AI-generated music or art ever carry the same emotional value as human-made work?',
    ],
  },
  {
    id: 'learning_skills',
    topic: 'Self-Study, Languages & Lifelong Skills',
    part1Questions: [
      'What practical skill outside your main job or major would you love to master?',
      'Do you remember new English words better by writing them down or saying them aloud?',
      'Do you enjoy studying alone in quiet spaces or alongside other people?',
      'What keeps you motivated when progress in a new skill feels slow?',
    ],
    part2CueCard: {
      prompt: 'Describe a practical skill you learned on your own outside a formal classroom.',
      bullets: [
        'What the skill is and why you wanted to learn it',
        'What resources or methods you used',
        'What mistakes or difficulties you overcame',
        'And explain how this skill helps you today',
      ],
    },
    part3Questions: [
      'Are university degrees becoming less decisive now that practical skills can be learned online?',
      'Why do adults often feel more self-conscious than children when practicing a second language?',
    ],
  },
  {
    id: 'community',
    topic: 'Friendship, Neighbors & Community',
    part1Questions: [
      'Do you know many of your neighbors, or do people mostly keep to themselves?',
      'What qualities do you value most in a close friend?',
      'Do you prefer catching up one-on-one or in a lively group?',
      'Have you ever taken part in a local club, team, or volunteer activity?',
    ],
    part2CueCard: {
      prompt: 'Describe a time when a neighbor, friend, or stranger helped you unexpectedly.',
      bullets: [
        'Who helped you and where you were',
        'What situation you were facing',
        'Exactly what they did to help',
        'And explain how that gesture affected your view of community',
      ],
    },
    part3Questions: [
      'Why do residents in modern apartment buildings often interact less than people in older towns?',
      'What role do local clubs and volunteering play in reducing loneliness among older adults?',
    ],
  },
  {
    id: 'childhood_memory',
    topic: 'Childhood, Memory & Nostalgia',
    part1Questions: [
      'What outdoor game or hobby did you spend hours doing as a child?',
      'Are you good at remembering names and faces, or do you forget them easily?',
      'Do old photographs or certain smells bring back vivid childhood memories for you?',
      'Is there a childhood routine you actually miss as an adult?',
    ],
    part2CueCard: {
      prompt: 'Describe a favorite place from your childhood that you still remember clearly.',
      bullets: [
        'Where this place was and how often you went there',
        'What you used to do there',
        'Who usually accompanied you',
        'And explain why that place feels special looking back',
      ],
    },
    part3Questions: [
      'How has childhood playtime changed between previous generations and children growing up with tablets today?',
      'Why do adults often remember their childhoods more fondly than they actually felt at the time?',
    ],
  },
];

function normalizeTopic(t: string): string {
  return t.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function isTopicSimilar(a: string, b: string): boolean {
  const na = normalizeTopic(a);
  const nb = normalizeTopic(b);
  if (!na || !nb) return false;
  if (na === nb || na.includes(nb) || nb.includes(na)) return true;
  const wordsA = new Set(na.split(' ').filter((w) => w.length > 3));
  const wordsB = nb.split(' ').filter((w) => w.length > 3);
  return wordsB.some((w) => wordsA.has(w));
}

export function pickBusyModeTopicsForDay(day: number, fullSessionTopic: string): [SpeakingTopicSeed, SpeakingTopicSeed] {
  const eligible = DIVERSE_IELTS_SPEAKING_TOPICS.filter(
    (item) => !isTopicSimilar(item.topic, fullSessionTopic)
  );
  const pool = eligible.length >= 2 ? eligible : DIVERSE_IELTS_SPEAKING_TOPICS;

  // Deterministic prime-step spread across the 90 days so consecutive days explore genuinely varied themes
  const idx1 = ((Math.max(1, day) - 1) * 5) % pool.length;
  let idx2 = (idx1 + 7) % pool.length;
  if (idx2 === idx1) {
    idx2 = (idx1 + 1) % pool.length;
  }
  return [pool[idx1], pool[idx2]];
}

export function pickNextDiverseTopic(excludeTopics: string[]): SpeakingTopicSeed {
  const eligible = DIVERSE_IELTS_SPEAKING_TOPICS.filter(
    (item) => !excludeTopics.some((ex) => isTopicSimilar(item.topic, ex))
  );
  const pool = eligible.length > 0 ? eligible : DIVERSE_IELTS_SPEAKING_TOPICS;
  const randIdx = Math.floor(Math.random() * pool.length);
  return pool[randIdx];
}
