import {
  ListeningFormat,
  ListeningMapSpec,
  TestBankLaunchContext,
  WritingTask1Format,
  WritingTask1VisualSpec,
  WritingTask2Category,
} from '../types';

export type CambridgeEditionId = 'cam20' | 'cam19' | 'cam18';

export interface CambridgeTestItem {
  id: string;
  edition: CambridgeEditionId;
  editionLabel: string;
  year: string;
  testNumber: 1 | 2 | 3 | 4;
  title: string;
  theme: string;
  difficultyLabel: string;
  listening: {
    title: string;
    section: number;
    format: ListeningFormat;
    topic: string;
    questionTypes: string;
    durationMin: number;
    mapSpec?: ListeningMapSpec;
  };
  reading: {
    title: string;
    topic: string;
    subType: string;
    questionTypes: string;
    durationMin: number;
  };
  writing: {
    summary: string;
    task1: {
      title: string;
      prompt: string;
      task1Format: WritingTask1Format;
      visualSpec: WritingTask1VisualSpec;
      dataTable: { caption: string; headers: string[]; rows: string[][] };
    };
    task2: {
      title: string;
      task2Type: WritingTask2Category;
      prompt: string;
    };
  };
  speaking: {
    summary: string;
    part1Topic: string;
    part1Questions: string[];
    part2Prompt: string;
    part2Bullets: string[];
    part3Topic: string;
    part3Questions: string[];
  };
}

export const CAMBRIDGE_EDITIONS: {
  id: CambridgeEditionId;
  label: string;
  year: string;
  badge: string;
  description: string;
}[] = [
  {
    id: 'cam20',
    label: 'Cambridge IELTS 20',
    year: '2025',
    badge: 'Latest Series',
    description:
      'Newest Academic exam blueprint featuring Bar Charts, Mixed Charts, Line Graphs, Before/After Maps, Map-Labeling Listening, and contemporary Task 2 prompts.',
  },
  {
    id: 'cam19',
    label: 'Cambridge IELTS 19',
    year: '2024',
    badge: 'Recent Edition',
    description:
      'Authentic 2024 Academic format covering Process Diagrams, Dual Pie Charts, Tables, Section 3 Matching/MCQ, and Yes/No/Not Given passages.',
  },
  {
    id: 'cam18',
    label: 'Cambridge IELTS 18',
    year: '2023',
    badge: 'Core Benchmark',
    description:
      'Classic high-yield Academic test patterns ideal for diagnosing Line Graphs, Floor-Plan Maps, Flowchart Listening, and Cause-Solution Task 2 essays.',
  },
];

export const CAMBRIDGE_TEST_BANK: CambridgeTestItem[] = [
  // ================= CAMBRIDGE 20 (2025) =================
  {
    id: 'cam20-t1',
    edition: 'cam20',
    editionLabel: 'Cambridge IELTS 20 (Academic)',
    year: '2025',
    testNumber: 1,
    title: 'Cambridge 20 · Academic Test 1',
    theme: 'Urban Sustainability, Acoustic Ecology & Public Funding',
    difficultyLabel: 'Exam Standard (Band 6.5–8.0)',
    listening: {
      title: 'Section 1: Community Bike-Share & Repair Membership',
      section: 1,
      format: 'form_note',
      topic: 'Registering for a city bike-share and repair workshop membership with fee/schedule changes',
      questionTypes: 'Form / Note Completion (One Word/Number) + Multiple Choice',
      durationMin: 10,
    },
    reading: {
      title: 'Passage: Rewilding Urban Soundscapes & Quiet Cities',
      topic: 'How urban planners reduce traffic noise and restore natural acoustic ecology in dense cities',
      subType: 'True / False / Not Given + Summary Completion (Paraphrase Traps)',
      questionTypes: 'TFNG · Summary Gap-Fill · Multiple Choice',
      durationMin: 20,
    },
    writing: {
      summary: 'Task 1: Grouped Bar Chart (Clean Transit) · Task 2: Opinion (Public Funding)',
      task1: {
        title: 'Clean Commute Modes in Four Cities (2015 vs 2025)',
        task1Format: 'bar',
        prompt:
          'The bar chart below compares the percentage of daily commuters using sustainable transport (cycling and metro/rail) in four metropolitan cities in 2015 and 2025. Summarise the information by selecting and reporting the main features, and make comparisons where relevant.',
        visualSpec: {
          kind: 'bar',
          variant: 'grouped',
          title: 'Daily Commuters Using Cycling & Metro/Rail (%)',
          subtitle: 'Four Metropolitan Cities · 2015 vs 2025',
          yAxisLabel: 'Share of Commuters (%)',
          unit: '%',
          categories: ['Copenhagen', 'Amsterdam', 'Seoul', 'Melbourne'],
          series: [
            { name: 'Cycling 2015', values: [41, 38, 5, 7], color: '#93c5fd' },
            { name: 'Cycling 2025', values: [49, 44, 12, 15], color: '#1d4ed8' },
            { name: 'Metro/Rail 2015', values: [22, 24, 46, 19], color: '#5eead4' },
            { name: 'Metro/Rail 2025', values: [26, 27, 54, 28], color: '#0f766e' },
          ],
        },
        dataTable: {
          caption: 'Share of Daily Commuters by Sustainable Mode (%)',
          headers: ['City', 'Cycling 2015', 'Cycling 2025', 'Metro/Rail 2015', 'Metro/Rail 2025'],
          rows: [
            ['Copenhagen', '41%', '49%', '22%', '26%'],
            ['Amsterdam', '38%', '44%', '24%', '27%'],
            ['Seoul', '5%', '12%', '46%', '54%'],
            ['Melbourne', '7%', '15%', '19%', '28%'],
          ],
        },
      },
      task2: {
        title: 'Public Museums & Cultural Spaces vs Essential Services',
        task2Type: 'opinion',
        prompt:
          'Some people argue that local governments should allocate public funds exclusively to essential infrastructure such as hospitals and public transport, rather than spending money on museums and cultural festivals. To what extent do you agree or disagree?',
      },
    },
    speaking: {
      summary: 'Part 1: Neighbourhoods · Part 2: A quiet place you enjoy · Part 3: Noise & city design',
      part1Topic: 'Your Neighbourhood & Local Facilities',
      part1Questions: [
        'What do you like most about the area where you live right now?',
        'Are there any green spaces or quiet parks near your home?',
        'How has your neighbourhood changed over the past few years?',
      ],
      part2Prompt: 'Describe a quiet place in a busy city or town where you like to spend time.',
      part2Bullets: [
        'Where this place is located',
        'How you first discovered it',
        'What you usually do when you go there',
        'And explain why you find this place peaceful compared to the rest of the city',
      ],
      part3Topic: 'Urban Noise, Architecture & Quality of Life',
      part3Questions: [
        'Why do modern cities often feel noisier and more stressful than smaller towns?',
        'Should city planners prioritize quiet zones even if it restricts traffic flow?',
        'How might remote work change the design of city centres over the next 20 years?',
      ],
    },
  },
  {
    id: 'cam20-t2',
    edition: 'cam20',
    editionLabel: 'Cambridge IELTS 20 (Academic)',
    year: '2025',
    testNumber: 2,
    title: 'Cambridge 20 · Academic Test 2',
    theme: 'AI Literacy, Cognitive Attention & Remote Work',
    difficultyLabel: 'Exam Standard (Band 6.5–8.0)',
    listening: {
      title: 'Section 3: University Research Project on Deep Reading vs Skimming',
      section: 3,
      format: 'mcq',
      topic: 'Two psychology students and their tutor debating methodology flaws in an experiment on screen reading',
      questionTypes: 'Multiple Choice (Single & Choose TWO) + Attitude Shifts',
      durationMin: 12,
    },
    reading: {
      title: 'Passage: The Economics of Attention in Digital Workplaces',
      topic: 'Cognitive switching costs, asynchronous communication, and deep-work policies in modern firms',
      subType: 'Matching Headings + Yes / No / Not Given',
      questionTypes: 'Matching Headings · YNNG · Gap-Fill',
      durationMin: 20,
    },
    writing: {
      summary: 'Task 1: Mixed Chart (Bar + Table) · Task 2: Discussion (AI in Universities)',
      task1: {
        title: 'Office vs Remote Workforce Adoption & Commercial Electricity Use (2019–2025)',
        task1Format: 'mixed',
        prompt:
          'The bar chart shows the percentage of employees working remotely or in hybrid roles across five sectors in 2019 and 2025, while the table details the corresponding 2025 commercial office electricity index (2019 = 100) and average weekly office occupancy. Summarise the information by selecting and reporting the main features, and make comparisons where relevant.',
        visualSpec: {
          kind: 'mixed',
          title: 'Remote Adoption & Office Energy Demand Across Five Sectors',
          subtitle: 'Combined Bar Chart (2019 vs 2025) & Energy Index Table (2025)',
          primary: {
            kind: 'bar',
            variant: 'grouped',
            title: 'Remote / Hybrid Workforce Share (%)',
            yAxisLabel: 'Employees (%)',
            unit: '%',
            categories: ['Software & IT', 'Finance', 'Higher Ed', 'Media', 'Healthcare'],
            series: [
              { name: '2019 Share', values: [24, 14, 9, 19, 6], color: '#94a3b8' },
              { name: '2025 Share', values: [78, 62, 38, 69, 29], color: '#1d4ed8' },
            ],
          },
          secondary: {
            kind: 'table',
            caption: '2025 Office Electricity Index (2019 = 100) & Days On-Site',
            headers: ['Sector', 'Energy Index (2025)', 'Avg. Days On-Site / Week'],
            rows: [
              ['Software & IT', '61', '1.6'],
              ['Finance', '74', '2.8'],
              ['Higher Ed', '88', '3.7'],
              ['Media', '68', '2.1'],
              ['Healthcare', '93', '4.3'],
            ],
          },
        },
        dataTable: {
          caption: 'Hybrid/Remote Adoption & Office Energy Use (Index 2019 = 100)',
          headers: ['Sector', 'Remote/Hybrid 2019', 'Remote/Hybrid 2025', 'Energy Index 2025'],
          rows: [
            ['Software & IT', '24%', '78%', '61'],
            ['Financial Services', '14%', '62%', '74'],
            ['Higher Education', '9%', '38%', '88'],
            ['Media & Publishing', '19%', '69%', '68'],
            ['Healthcare Admin', '6%', '29%', '93'],
          ],
        },
      },
      task2: {
        title: 'Generative AI Assistants in University Assignments',
        task2Type: 'discussion',
        prompt:
          'As artificial intelligence tools become capable of drafting essays and solving complex problems, some educators believe universities should ban them completely, while others think students must learn to collaborate with AI responsibly. Discuss both views and give your own opinion.',
      },
    },
    speaking: {
      summary: 'Part 1: Reading habits · Part 2: A skill you learned online · Part 3: Technology & focus',
      part1Topic: 'Reading & Digital Habits',
      part1Questions: [
        'Do you prefer reading long articles on paper or on a digital screen?',
        'What kinds of online content do you read or watch most during the week?',
        'Do you find it easy or difficult to stay focused without checking your phone?',
      ],
      part2Prompt: 'Describe a useful practical skill that you learned using online videos or digital resources.',
      part2Bullets: [
        'What skill you decided to learn',
        'Why you wanted to learn it at that time',
        'How you practiced and tracked your progress',
        'And explain how learning this skill has helped you in daily life or work',
      ],
      part3Topic: 'Digital Distraction & Lifelong Learning',
      part3Questions: [
        'Why do many adults struggle to stick to self-directed online courses?',
        'Are schools doing enough to teach critical evaluation of online information?',
        'Do you think deep reading skills will become rarer in the next generation?',
      ],
    },
  },
  {
    id: 'cam20-t3',
    edition: 'cam20',
    editionLabel: 'Cambridge IELTS 20 (Academic)',
    year: '2025',
    testNumber: 3,
    title: 'Cambridge 20 · Academic Test 3',
    theme: 'Coastal Restoration, Marine Biology & Global Supply Chains',
    difficultyLabel: 'Exam Challenge (Band 7.0–8.5)',
    listening: {
      title: 'Section 4: Marine Biologist Lecture on Mangrove Carbon Storage',
      section: 4,
      format: 'flowchart',
      topic: 'Academic lecture detailing coastal mangrove restoration stages, sediment traps, and carbon-measurement workflow',
      questionTypes: 'Flowchart / Note Completion (One Word Only)',
      durationMin: 12,
    },
    reading: {
      title: 'Passage: Kelp Farming and Ocean Alkalinity Enhancement',
      topic: 'Emerging marine carbon-capture methods, ecological trade-offs, and regulatory uncertainty',
      subType: 'Inference Multiple Choice + Summary Without Word Bank',
      questionTypes: 'Inference MCQ · Summary Completion · TFNG',
      durationMin: 20,
    },
    writing: {
      summary: 'Task 1: Line Graph (Aquaculture Output) · Task 2: Discussion (Climate Responsibility)',
      task1: {
        title: 'Global Seaweed & Shellfish Aquaculture Output (2010–2024)',
        task1Format: 'line',
        prompt:
          'The line graph tracks annual production (in million metric tonnes) from four coastal aquaculture categories between 2010 and 2024. Summarise the information by selecting and reporting the main features, and make comparisons where relevant.',
        visualSpec: {
          kind: 'line',
          title: 'Annual Coastal Aquaculture Production (2010–2024)',
          subtitle: 'Four Marine Farming Categories',
          yAxisLabel: 'Million Metric Tonnes',
          xLabels: ['2010', '2015', '2020', '2024'],
          series: [
            { name: 'Red Seaweed', values: [9.1, 14.2, 17.4, 20.5], color: '#be123c' },
            { name: 'Brown Kelp', values: [8.4, 11.9, 15.6, 19.8], color: '#1d4ed8' },
            { name: 'Bivalve Shellfish', values: [13.2, 15.8, 17.9, 19.1], color: '#0f766e' },
            { name: 'Finfish Mariculture', values: [4.6, 6.1, 7.8, 8.9], color: '#d97706' },
          ],
        },
        dataTable: {
          caption: 'Annual Coastal Aquaculture Production (Million Metric Tonnes)',
          headers: ['Category', '2010', '2015', '2020', '2024'],
          rows: [
            ['Brown Kelp', '8.4', '11.9', '15.6', '19.8'],
            ['Red Seaweed', '9.1', '14.2', '17.4', '20.5'],
            ['Bivalve Shellfish', '13.2', '15.8', '17.9', '19.1'],
            ['Finfish Mariculture', '4.6', '6.1', '7.8', '8.9'],
          ],
        },
      },
      task2: {
        title: 'Individual Lifestyle Changes vs Corporate Climate Regulation',
        task2Type: 'discussion',
        prompt:
          'Many people believe that individual consumers have the main responsibility for slowing climate change through their daily habits, while others argue that strict government regulation of major industries is the only effective solution. Discuss both views and give your opinion.',
      },
    },
    speaking: {
      summary: 'Part 1: Water & Outdoors · Part 2: A trip near the sea/river · Part 3: Conservation',
      part1Topic: 'Water, Weather & Outdoor Time',
      part1Questions: [
        'Do you enjoy spending time near rivers, lakes, or the sea?',
        'What kind of weather makes you feel most energetic?',
        'Is water conservation widely talked about in your country?',
      ],
      part2Prompt: 'Describe a memorable trip you took to a coastal area, lake, or natural park.',
      part2Bullets: [
        'Where you went and who accompanied you',
        'What the natural scenery looked like',
        'What activities you did there',
        'And explain why this trip stands out in your memory',
      ],
      part3Topic: 'Eco-Tourism & Environmental Responsibility',
      part3Questions: [
        'How can popular tourist destinations avoid damaging local ecosystems?',
        'Should governments charge higher taxes on flights to fund environmental restoration?',
        'Why do some communities resist new conservation rules even when they protect nature?',
      ],
    },
  },
  {
    id: 'cam20-t4',
    edition: 'cam20',
    editionLabel: 'Cambridge IELTS 20 (Academic)',
    year: '2025',
    testNumber: 4,
    title: 'Cambridge 20 · Academic Test 4',
    theme: 'Heritage Redevelopment, Urban Maps & Public Spaces',
    difficultyLabel: 'Exam Challenge (Band 7.0–8.5)',
    listening: {
      title: 'Section 2: Volunteer Orientation at a Historic Textile Mill Museum',
      section: 2,
      format: 'map_labeling',
      topic: 'Museum coordinator explaining gallery locations (Pins A–G), courtyard café, restored loom hall, and visitor routing',
      questionTypes: 'Plan / Map Labeling (Pins A–G) + Multiple Choice',
      durationMin: 11,
      mapSpec: {
        title: 'Ashwood Historic Textile Mill Museum — Ground Plan',
        subtitle: 'Listen to the coordinator and match each facility (Q1–Q5) to Pins A–G.',
        compassNorth: true,
        landmarks: [
          { label: 'Mill Canal (North)', category: 'water', x: 3, y: 3, w: 94, h: 11 },
          { label: 'Main Reception', category: 'entrance', x: 38, y: 84, w: 24, h: 12 },
          { label: 'Central Courtyard', category: 'green', x: 35, y: 40, w: 30, h: 26 },
          { label: 'Mill Road (South)', category: 'road', x: 3, y: 86, w: 32, h: 9 },
        ],
        pins: [
          { letter: 'A', x: 14, y: 26 },
          { letter: 'B', x: 48, y: 22 },
          { letter: 'C', x: 84, y: 26 },
          { letter: 'D', x: 16, y: 54 },
          { letter: 'E', x: 84, y: 54 },
          { letter: 'F', x: 18, y: 76 },
          { letter: 'G', x: 82, y: 78 },
        ],
      },
    },
    reading: {
      title: 'Passage: Circadian Rhythms & Shift-Work Medicine',
      topic: 'Biological clocks, timed medication dosing, and chronobiology research in hospital design',
      subType: 'Matching Headings + YNNG + Gap-Fill',
      questionTypes: 'Matching Headings · YNNG · Gap-Fill',
      durationMin: 20,
    },
    writing: {
      summary: 'Task 1: Before/After Map (Harbour Redevelopment) · Task 2: Adv/Disadv (Historic Buildings)',
      task1: {
        title: 'Redevelopment of Northgate Harbour & Textile Mill Quarter (2005 vs 2025)',
        task1Format: 'map',
        prompt:
          'The two maps illustrate the layout of Northgate Harbour and its surrounding waterfront district in 2005 and after redevelopment in 2025. Summarise the information by selecting and reporting the main features, and make comparisons where relevant.',
        visualSpec: {
          kind: 'map',
          title: 'Northgate Harbour District (2005 vs 2025)',
          subtitle: 'Industrial Docklands Transformed into Cultural & Mixed-Use Waterfront',
          compassNorth: true,
          waterStrip: { position: 'top', label: 'Northgate River & Harbour' },
          mainRoad: { orientation: 'horizontal', position: 62, label: 'Harbour Road' },
          before: {
            yearLabel: '2005 (Before)',
            roadNotes: 'Two-lane freight access along Harbour Road',
            features: [
              { id: 'b1', label: 'Cargo Warehouses', category: 'building', x: 6, y: 18, w: 34, h: 24 },
              { id: 'b2', label: 'Old Timber Pier', category: 'transport', x: 52, y: 16, w: 28, h: 16 },
              { id: 'b3', label: 'Textile Mill', category: 'building', x: 10, y: 70, w: 30, h: 22 },
              { id: 'b4', label: 'Open Farmland', category: 'green', x: 55, y: 70, w: 36, h: 22 },
              { id: 'b5', label: 'Freight Car Park', category: 'road', x: 74, y: 36, w: 20, h: 16 },
            ],
          },
          after: {
            yearLabel: '2025 (Present)',
            roadNotes: 'Harbour Road pedestrianized in central zone; new tram stop added',
            features: [
              { id: 'a1', label: 'Waterfront Park', category: 'green', x: 6, y: 18, w: 34, h: 24 },
              { id: 'a2', label: 'Ferry & Kayak Pier', category: 'water', x: 52, y: 16, w: 28, h: 16 },
              { id: 'a3', label: 'Mill Art Museum', category: 'facility', x: 10, y: 70, w: 30, h: 22 },
              { id: 'a4', label: 'Apartments & Shops', category: 'residential', x: 52, y: 70, w: 24, h: 22 },
              { id: 'a5', label: 'Tram Station', category: 'transport', x: 80, y: 72, w: 16, h: 18 },
              { id: 'a6', label: 'Public Library', category: 'facility', x: 74, y: 34, w: 20, h: 18 },
            ],
          },
        },
        dataTable: { caption: '', headers: [], rows: [] },
      },
      task2: {
        title: 'Demolishing Old Buildings vs Modern Housing Needs',
        task2Type: 'advantages_disadvantages',
        prompt:
          'In many rapidly growing cities, historic buildings are being replaced by modern high-rise apartments and offices. Do the advantages of replacing old buildings outweigh the disadvantages?',
      },
    },
    speaking: {
      summary: 'Part 1: Sleep & Mornings · Part 2: An older person you admire · Part 3: Ageing & heritage',
      part1Topic: 'Daily Routines & Sleep',
      part1Questions: [
        'Are you naturally a morning person or a night owl?',
        'How do you usually unwind before going to sleep on busy weekdays?',
        'Has your daily schedule changed much over the last two years?',
      ],
      part2Prompt: 'Describe an older person you know who has inspired you with their energy or attitude.',
      part2Bullets: [
        'Who this person is and how you know them',
        'What kind of lifestyle or hobbies they have',
        'What advice or example they have shared with you',
        'And explain why you admire their approach to life',
      ],
      part3Topic: 'Ageing Populations & Intergenerational Living',
      part3Questions: [
        'What challenges do countries face when a larger proportion of citizens retire?',
        'How can companies make workplaces more welcoming for older employees?',
        'Why is it valuable for younger and older generations to share community spaces?',
      ],
    },
  },

  // ================= CAMBRIDGE 19 (2024) =================
  {
    id: 'cam19-t1',
    edition: 'cam19',
    editionLabel: 'Cambridge IELTS 19 (Academic)',
    year: '2024',
    testNumber: 1,
    title: 'Cambridge 19 · Academic Test 1',
    theme: 'Sports Science, Material Innovation & Youth Leisure',
    difficultyLabel: 'Exam Standard (Band 6.0–7.5)',
    listening: {
      title: 'Section 1: Booking a Multi-Sport Youth Summer Camp',
      section: 1,
      format: 'form_note',
      topic: 'Parent inquiring about camp dates, sibling discounts, dietary notes, and equipment rental',
      questionTypes: 'Form Completion (NO MORE THAN TWO WORDS/NUMBER) + Corrections',
      durationMin: 10,
    },
    reading: {
      title: 'Passage: How Carbon-Plate Footwear Changed Distance Running',
      topic: 'Biomechanics of running shoes, fairness debates in athletics, and governing body rules',
      subType: 'TFNG + Short Gap-Fill',
      questionTypes: 'TFNG · Gap-Fill · MCQ',
      durationMin: 20,
    },
    writing: {
      summary: 'Task 1: Stacked Bar Chart (Fitness by Age) · Task 2: Discussion (Talent vs Practice)',
      task1: {
        title: 'Weekly Adult Participation in Physical Activities by Age Group (2024)',
        task1Format: 'bar',
        prompt:
          'The stacked bar chart illustrates the breakdown of weekly adult participation across four physical activities within three age brackets in 2024 (measured as cumulative participation points). Summarise the information by selecting and reporting the main features, and make comparisons where relevant.',
        visualSpec: {
          kind: 'bar',
          variant: 'stacked',
          title: 'Weekly Physical Activity Mix by Age Bracket (2024)',
          subtitle: 'Percentage Points of Active Adults Participating Weekly',
          yAxisLabel: 'Participation (%)',
          unit: '%',
          categories: ['Ages 18–34', 'Ages 35–54', 'Ages 55+'],
          series: [
            { name: 'Gym / Strength', values: [45, 31, 16], color: '#1d4ed8' },
            { name: 'Running / Jogging', values: [34, 24, 11], color: '#0f766e' },
            { name: 'Team Sports', values: [19, 11, 5], color: '#d97706' },
            { name: 'Swimming', values: [14, 21, 26], color: '#4f46e5' },
          ],
        },
        dataTable: {
          caption: 'Weekly Activity Participation by Age Group (%)',
          headers: ['Activity', '18–34 (2024)', '35–54 (2024)', '55+ (2024)'],
          rows: [
            ['Gym / Strength Training', '45%', '31%', '16%'],
            ['Running / Jogging', '34%', '24%', '11%'],
            ['Team Sports', '19%', '11%', '5%'],
            ['Swimming', '14%', '21%', '26%'],
          ],
        },
      },
      task2: {
        title: 'Success Through Hard Work vs Natural Talent in Sport & Careers',
        task2Type: 'discussion',
        prompt:
          'Some people believe that achieving top performance in sports and creative fields depends mainly on natural talent, while others argue that consistent practice and resilience matter far more. Discuss both views and give your own opinion.',
      },
    },
    speaking: {
      summary: 'Part 1: Sports & Exercise · Part 2: A sport/game you tried · Part 3: Public fitness',
      part1Topic: 'Sports & Keeping Active',
      part1Questions: [
        'What kinds of physical activities or sports are most popular in your city?',
        'Did you enjoy PE or sports classes when you were at school?',
        'Do you prefer exercising alone or with friends?',
      ],
      part2Prompt: 'Describe a physical activity or sport you tried for the first time.',
      part2Bullets: [
        'What activity it was and where you tried it',
        'Who taught or practiced with you',
        'What difficulties you faced at the beginning',
        'And explain how you felt after completing the session',
      ],
      part3Topic: 'Public Health & Competitive Sport',
      part3Questions: [
        'Why have solo fitness activities like gym training grown faster than team sports among young adults?',
        'Should governments subsidize community sports centres to lower healthcare costs?',
        'Does heavy media coverage of elite athletes motivate ordinary people or discourage them?',
      ],
    },
  },
  {
    id: 'cam19-t2',
    edition: 'cam19',
    editionLabel: 'Cambridge IELTS 19 (Academic)',
    year: '2024',
    testNumber: 2,
    title: 'Cambridge 19 · Academic Test 2',
    theme: 'Industrial Recycling, Factory Tours & Vocational Skills',
    difficultyLabel: 'Exam Standard (Band 6.5–7.5)',
    listening: {
      title: 'Section 2: Guided Tour of a Restored Ceramic Factory',
      section: 2,
      format: 'map_labeling',
      topic: 'Guide describing restoration workshops, kiln galleries, clay courtyard, and gift shop locations across Pins A–F',
      questionTypes: 'Factory Plan Labeling (Pins A–F) + Multiple Choice',
      durationMin: 11,
      mapSpec: {
        title: 'Heritage Ceramic Factory Site Plan',
        subtitle: 'Match each exhibition stop (Q1–Q5) to Pins A–F while listening.',
        compassNorth: true,
        landmarks: [
          { label: 'Visitor Gate (West)', category: 'entrance', x: 3, y: 40, w: 12, h: 20 },
          { label: 'Central Kiln Chimney', category: 'building', x: 42, y: 40, w: 18, h: 20 },
          { label: 'Sculpture Garden', category: 'green', x: 40, y: 8, w: 28, h: 20 },
          { label: 'River Walkway (South)', category: 'water', x: 4, y: 86, w: 92, h: 10 },
        ],
        pins: [
          { letter: 'A', x: 24, y: 20 },
          { letter: 'B', x: 78, y: 20 },
          { letter: 'C', x: 25, y: 68 },
          { letter: 'D', x: 52, y: 74 },
          { letter: 'E', x: 80, y: 50 },
          { letter: 'F', x: 82, y: 74 },
        ],
      },
    },
    reading: {
      title: 'Passage: Apprenticeship Models in Precision Manufacturing',
      topic: 'How dual classroom-and-workshop training pipelines prevent skills shortages',
      subType: 'Matching Headings + Summary Completion',
      questionTypes: 'Matching Headings · Summary Gap-Fill · TFNG',
      durationMin: 20,
    },
    writing: {
      summary: 'Task 1: Process Diagram (Glass Recycling) · Task 2: Two-Part (Vocational vs Degrees)',
      task1: {
        title: 'Closed-Loop Glass Bottle Recycling & Remanufacturing Process',
        task1Format: 'process',
        prompt:
          'The diagram illustrates the closed-loop process by which used glass bottles are collected, processed, and remanufactured into new bottles for retail sale. Summarise the information by selecting and reporting the main features, and make comparisons where relevant.',
        visualSpec: {
          kind: 'process',
          title: 'Closed-Loop Glass Bottle Recycling Process',
          subtitle: 'Six Industrial Remanufacturing Stages',
          isCyclical: true,
          cycleReturnNote: 'Filled & purchased bottles re-enter collection banks after consumer use',
          steps: [
            {
              id: 's1',
              stepNumber: 1,
              label: 'Collection & Sorting',
              detail: 'Used bottles collected from street banks & separated by colour',
              stageTag: 'Clear / Green / Amber',
            },
            {
              id: 's2',
              stepNumber: 2,
              label: 'High-Pressure Washing',
              detail: 'Bottles washed in hot water to remove labels & residue',
              stageTag: 'Cleaning Stage',
            },
            {
              id: 's3',
              stepNumber: 3,
              label: 'Crushing into Cullet',
              detail: 'Clean glass crushed into small pieces called cullet',
              stageTag: 'Screening & Magnet',
            },
            {
              id: 's4',
              stepNumber: 4,
              label: 'Furnace Melting',
              detail: 'Cullet heated at 1,500°C with sand & soda ash',
              stageTag: '1,500°C Molten Glass',
            },
            {
              id: 's5',
              stepNumber: 5,
              label: 'Moulding & Cooling',
              detail: 'Molten glass blown into moulds & cooled slowly',
              stageTag: 'Annealing Oven',
            },
            {
              id: 's6',
              stepNumber: 6,
              label: 'Filling & Retail',
              detail: 'New bottles quality-checked, filled & shipped to supermarkets',
              stageTag: 'Consumer Delivery',
            },
          ],
        },
        dataTable: { caption: '', headers: [], rows: [] },
      },
      task2: {
        title: 'Valuing Practical Trades Equally with University Degrees',
        task2Type: 'two_part',
        prompt:
          'In many countries, high-school students are strongly encouraged to pursue university degrees rather than vocational trades. Why is this the case, and what problems can it create for society?',
      },
    },
    speaking: {
      summary: 'Part 1: Handmade items · Part 2: Something made by hand · Part 3: Craftsmanship vs mass production',
      part1Topic: 'Handmade Objects & Shopping',
      part1Questions: [
        'Have you ever bought or received a handmade gift?',
        'Do people in your country still value traditional crafts?',
        'Would you like to try making pottery, woodwork, or clothing yourself?',
      ],
      part2Prompt: 'Describe a handmade item you own or gave to someone as a gift.',
      part2Bullets: [
        'What the item is and what material it is made from',
        'Where you bought it or who created it',
        'Why it was special compared to a factory-made item',
        'And explain how you or the recipient felt about it',
      ],
      part3Topic: 'Vocational Skills & Local Artisans',
      part3Questions: [
        'Why are many young people hesitant to enter skilled manual trades?',
        'Can handcrafted products survive competition from cheap mass-produced goods?',
        'How should schools introduce practical making skills alongside academic subjects?',
      ],
    },
  },
  {
    id: 'cam19-t3',
    edition: 'cam19',
    editionLabel: 'Cambridge IELTS 19 (Academic)',
    year: '2024',
    testNumber: 3,
    title: 'Cambridge 19 · Academic Test 3',
    theme: 'Astronomy, Space Debris & Global Scientific Cooperation',
    difficultyLabel: 'Exam Challenge (Band 7.0–8.0)',
    listening: {
      title: 'Section 3: Astrophysics Students Preparing an Orbital Debris Presentation',
      section: 3,
      format: 'matching',
      topic: 'Students deciding which presentation sections belong to which visualization/reference category',
      questionTypes: 'Matching Features / Speakers + Multiple Choice',
      durationMin: 12,
    },
    reading: {
      title: 'Passage: Dark Skies & Satellite Constellation Interference',
      topic: 'Balancing global satellite internet access with ground-based astronomical observation',
      subType: 'Yes / No / Not Given + Inference MCQ',
      questionTypes: 'YNNG · Inference MCQ · Summary Completion',
      durationMin: 20,
    },
    writing: {
      summary: 'Task 1: Dual Pie Charts (R&D Budget Share) · Task 2: Opinion (Space Science Funding)',
      task1: {
        title: 'Share of National R&D Budget by Sector (2018 vs 2024)',
        task1Format: 'pie',
        prompt:
          'The two pie charts compare the percentage distribution of a country’s public research and development (R&D) budget across five scientific sectors in 2018 and 2024. Summarise the information by selecting and reporting the main features, and make comparisons where relevant.',
        visualSpec: {
          kind: 'pie',
          title: 'Public Research & Development Budget Share (2018 vs 2024)',
          subtitle: 'Percentage of Total Annual Public R&D Funding',
          unit: '%',
          charts: [
            {
              panelTitle: '2018 (Total: $64.5B)',
              slices: [
                { label: 'Biomedical & Health', value: 35 },
                { label: 'Clean Energy & Grid', value: 22 },
                { label: 'Space & Satellites', value: 18 },
                { label: 'AI & Computing', value: 15 },
                { label: 'Basic Agriculture', value: 10 },
              ],
            },
            {
              panelTitle: '2024 (Total: $105.8B)',
              slices: [
                { label: 'Biomedical & Health', value: 29 },
                { label: 'Clean Energy & Grid', value: 25 },
                { label: 'Space & Satellites', value: 16 },
                { label: 'AI & Computing', value: 23 },
                { label: 'Basic Agriculture', value: 7 },
              ],
            },
          ],
        },
        dataTable: {
          caption: 'Public R&D Budget Allocation (%)',
          headers: ['Sector', '2018 Share', '2024 Share'],
          rows: [
            ['Biomedical & Health', '35%', '29%'],
            ['Clean Energy & Grid', '22%', '25%'],
            ['Space & Satellites', '18%', '16%'],
            ['AI & Computing', '15%', '23%'],
            ['Basic Agriculture', '10%', '7%'],
          ],
        },
      },
      task2: {
        title: 'Investing in Space Science vs Immediate Social Challenges',
        task2Type: 'opinion',
        prompt:
          'Some critics claim that billions spent on space exploration and satellite networks would be better used to solve poverty and healthcare challenges on Earth. To what extent do you agree or disagree?',
      },
    },
    speaking: {
      summary: 'Part 1: Stars & Night Sky · Part 2: A science documentary · Part 3: Global science',
      part1Topic: 'Science & Stargazing',
      part1Questions: [
        'Have you ever visited a science museum or planetarium?',
        'Can you see many stars from where you live at night?',
        'Did you enjoy science subjects when you were in high school?',
      ],
      part2Prompt: 'Describe a science documentary, museum exhibit, or article that changed how you saw the world.',
      part2Bullets: [
        'What topic it covered and where you encountered it',
        'What surprising fact or idea stood out to you',
        'How clearly the complex science was explained',
        'And explain why it sparked your curiosity',
      ],
      part3Topic: 'Scientific Collaboration & Public Trust',
      part3Questions: [
        'Why is international cooperation essential for large projects like space telescopes or climate monitoring?',
        'How can scientists communicate complex findings without oversimplifying them?',
        'Should private companies be allowed to commercialize space exploration with minimal regulation?',
      ],
    },
  },
  {
    id: 'cam19-t4',
    edition: 'cam19',
    editionLabel: 'Cambridge IELTS 19 (Academic)',
    year: '2024',
    testNumber: 4,
    title: 'Cambridge 19 · Academic Test 4',
    theme: 'Global Trade, Food Security & Vertical Agriculture',
    difficultyLabel: 'Exam Standard (Band 6.5–8.0)',
    listening: {
      title: 'Section 4: Agricultural Economist Lecture on Hydroponic City Farms',
      section: 4,
      format: 'form_note',
      topic: 'Lecture analyzing water efficiency, LED electricity costs, and crop suitability in vertical farms',
      questionTypes: 'Section 4 Lecture Note Completion (ONE WORD ONLY)',
      durationMin: 12,
    },
    reading: {
      title: 'Passage: Seed Vaults & Crop Biodiversity Preservation',
      topic: 'Why heirloom crop varieties matter for climate resilience and global food supply stability',
      subType: 'TFNG + Matching Headings + Gap-Fill',
      questionTypes: 'TFNG · Matching Headings · Gap-Fill',
      durationMin: 20,
    },
    writing: {
      summary: 'Task 1: Data Table (Food Loss by Stage) · Task 2: Adv/Disadv (Imported Produce)',
      task1: {
        title: 'Share of Food Loss by Supply-Chain Stage Across Three Regions (%)',
        task1Format: 'table',
        prompt:
          'The table compares the percentage of total food lost or wasted at five stages of the food supply chain in Europe, Southeast Asia, and North America. Summarise the information by selecting and reporting the main features, and make comparisons where relevant.',
        visualSpec: {
          kind: 'table',
          caption: 'Food Loss & Waste by Stage (% of Regional Total)',
          headers: ['Stage', 'Europe', 'Southeast Asia', 'North America'],
          rows: [
            ['Farm Harvest', '14%', '28%', '12%'],
            ['Storage & Cold Chain', '11%', '31%', '9%'],
            ['Processing & Packaging', '16%', '12%', '14%'],
            ['Retail & Supermarkets', '15%', '11%', '18%'],
            ['Household Kitchens', '44%', '18%', '47%'],
          ],
        },
        dataTable: {
          caption: 'Food Loss & Waste by Stage (% of Regional Total)',
          headers: ['Stage', 'Europe', 'Southeast Asia', 'North America'],
          rows: [
            ['Farm Harvest', '14%', '28%', '12%'],
            ['Storage & Cold Chain', '11%', '31%', '9%'],
            ['Processing & Packaging', '16%', '12%', '14%'],
            ['Retail & Supermarkets', '15%', '11%', '18%'],
            ['Household Kitchens', '44%', '18%', '47%'],
          ],
        },
      },
      task2: {
        title: 'Year-Round Imported Produce vs Seasonal Local Food',
        task2Type: 'advantages_disadvantages',
        prompt:
          'Supermarkets in many countries now offer imported fruits and vegetables year-round rather than relying on seasonal local produce. Do the benefits of this trend outweigh the drawbacks?',
      },
    },
    speaking: {
      summary: 'Part 1: Cooking & Markets · Part 2: A local market meal · Part 3: Food waste & farming',
      part1Topic: 'Cooking & Food Markets',
      part1Questions: [
        'Do you prefer shopping at large supermarkets or small local street markets?',
        'How often do you cook meals at home during a busy week?',
        'Is reducing food waste something people pay attention to in your family?',
      ],
      part2Prompt: 'Describe a memorable meal or dish made with fresh local ingredients.',
      part2Bullets: [
        'What the dish was and where you ate it',
        'Who prepared it and what ingredients made it special',
        'What the atmosphere of the place was like',
        'And explain why you would recommend this dish to a visitor',
      ],
      part3Topic: 'Sustainable Agriculture & Consumer Habits',
      part3Questions: [
        'Why do wealthier cities tend to waste more food at the household level than at farms?',
        'Would higher prices on packaged food encourage people to waste less?',
        'How realistic is it for megacities to grow a meaningful share of their own vegetables locally?',
      ],
    },
  },

  // ================= CAMBRIDGE 18 (2023) =================
  {
    id: 'cam18-t1',
    edition: 'cam18',
    editionLabel: 'Cambridge IELTS 18 (Academic)',
    year: '2023',
    testNumber: 1,
    title: 'Cambridge 18 · Academic Test 1',
    theme: 'Urban Farming, Population Projections & Applied Science',
    difficultyLabel: 'Core Benchmark (Band 6.0–7.5)',
    listening: {
      title: 'Section 1: Joining an Urban Community Garden Plot',
      section: 1,
      format: 'form_note',
      topic: 'Resident asking a coordinator about plot sizes, water fees, tool storage, and weekend workshops',
      questionTypes: 'Note Completion (Numbers, Dates & Spelling)',
      durationMin: 10,
    },
    reading: {
      title: 'Passage: Rooftop Agriculture in High-Density Metropolises',
      topic: 'Structural loads, soil alternatives, and supply savings in urban rooftop farms',
      subType: 'TFNG + Gap-Fill Foundations',
      questionTypes: 'TFNG · Gap-Fill · Short Answer',
      durationMin: 18,
    },
    writing: {
      summary: 'Task 1: Line Graph (Urban Population 1950–2050) · Task 2: Opinion (Aim of Science)',
      task1: {
        title: 'Percentage of Population Living in Urban Areas by Region (1950–2050)',
        task1Format: 'line',
        prompt:
          'The line graph shows historical and projected urban population percentages across four global regions from 1950 to 2050. Summarise the information by selecting and reporting the main features, and make comparisons where relevant.',
        visualSpec: {
          kind: 'line',
          title: 'Urban Share of Total Population by Region (1950–2050 proj.)',
          subtitle: 'Historical Measurements & UN Projections',
          yAxisLabel: 'Urban Population (%)',
          unit: '%',
          xLabels: ['1950', '2000', '2025', '2050 (proj.)'],
          series: [
            { name: 'North America', values: [64, 79, 83, 89], color: '#1d4ed8' },
            { name: 'Latin America', values: [41, 75, 82, 88], color: '#0f766e' },
            { name: 'Asia', values: [17, 37, 53, 66], color: '#d97706' },
            { name: 'Africa', values: [14, 35, 45, 59], color: '#be123c' },
          ],
        },
        dataTable: {
          caption: 'Urban Share of Total Population (%)',
          headers: ['Region', '1950', '2000', '2025', '2050 (proj.)'],
          rows: [
            ['North America', '64%', '79%', '83%', '89%'],
            ['Latin America', '41%', '75%', '82%', '88%'],
            ['Asia', '17%', '37%', '53%', '66%'],
            ['Africa', '14%', '35%', '45%', '59%'],
          ],
        },
      },
      task2: {
        title: 'Improving People’s Lives as the Primary Aim of Science',
        task2Type: 'opinion',
        prompt:
          'The most important aim of science ought to be to improve people’s daily lives rather than pursuing theoretical knowledge with no immediate practical use. To what extent do you agree or disagree?',
      },
    },
    speaking: {
      summary: 'Part 1: Plants & Parks · Part 2: A city park you visited · Part 3: Green architecture',
      part1Topic: 'Plants, Gardens & Green Spaces',
      part1Questions: [
        'Do you have any houseplants or a balcony garden at home?',
        'Were there many parks in the town or neighbourhood where you grew up?',
        'Why do you think indoor plants have become so popular in offices?',
      ],
      part2Prompt: 'Describe a public park, botanical garden, or green space in your city that people enjoy visiting.',
      part2Bullets: [
        'Where it is and how easy it is to reach',
        'What facilities or natural features it has',
        'What kinds of people usually visit it',
        'And explain why this space is valuable for the local community',
      ],
      part3Topic: 'Urban Density & Green Infrastructure',
      part3Questions: [
        'How can crowded cities create green spaces when land is extremely expensive?',
        'Do rooftop gardens make a real difference to city temperatures or are they mainly decorative?',
        'Should developers be legally required to include green areas in every new apartment block?',
      ],
    },
  },
  {
    id: 'cam18-t2',
    edition: 'cam18',
    editionLabel: 'Cambridge IELTS 18 (Academic)',
    year: '2023',
    testNumber: 2,
    title: 'Cambridge 18 · Academic Test 2',
    theme: 'Maritime Archaeology, Floor-Plan Maps & Workplace Stress',
    difficultyLabel: 'Core Benchmark (Band 6.0–7.5)',
    listening: {
      title: 'Section 2: Audio Guide for a Maritime History Exhibition',
      section: 2,
      format: 'map_labeling',
      topic: 'Curator introducing shipwreck galleries, diving bells, navigation instruments, and restoration lab across Pins A–F',
      questionTypes: 'Exhibition Plan Labeling (Pins A–F) + MCQ',
      durationMin: 11,
      mapSpec: {
        title: 'Maritime Exhibition — West Wing Floor Plan',
        subtitle: 'Select the matching pin letter (A–F) as the curator walks through the wing.',
        compassNorth: true,
        landmarks: [
          { label: 'Ticket Entrance (South)', category: 'entrance', x: 36, y: 84, w: 28, h: 12 },
          { label: 'Shipwreck Hull Atrium', category: 'water', x: 34, y: 38, w: 32, h: 26 },
          { label: 'Main Corridor', category: 'road', x: 14, y: 70, w: 72, h: 9 },
        ],
        pins: [
          { letter: 'A', x: 15, y: 20 },
          { letter: 'B', x: 50, y: 18 },
          { letter: 'C', x: 84, y: 20 },
          { letter: 'D', x: 15, y: 50 },
          { letter: 'E', x: 84, y: 50 },
          { letter: 'F', x: 84, y: 84 },
        ],
      },
    },
    reading: {
      title: 'Passage: Living With Algorithmic Hiring & Workplace Scoring',
      topic: 'Benefits of speed vs bias risks when organizations rely on automated screening software',
      subType: 'Matching Headings + YNNG',
      questionTypes: 'Matching Headings · YNNG · MCQ',
      durationMin: 20,
    },
    writing: {
      summary: 'Task 1: Floor Plan Map (Library Redesign) · Task 2: Problem & Solution (Work Stress)',
      task1: {
        title: 'Transformation of Meadowbrook Campus Library Ground Floor (2010 vs Present)',
        task1Format: 'map',
        prompt:
          'The two floor plans compare the ground-floor layout of Meadowbrook Campus Library in 2010 and at present. Summarise the information by selecting and reporting the main features, and make comparisons where relevant.',
        visualSpec: {
          kind: 'map',
          title: 'Meadowbrook Campus Library Floor Plan (2010 vs Present)',
          subtitle: 'Shift from Physical Reference Stacks to Collaborative Digital Hubs',
          compassNorth: false,
          mainRoad: { orientation: 'horizontal', position: 76, label: 'Main Walkway' },
          before: {
            yearLabel: '2010 Floor Plan',
            roadNotes: 'Single central service counter opposite South Entrance',
            features: [
              { id: 'lb1', label: 'Reference Books', category: 'building', x: 6, y: 10, w: 38, h: 30 },
              { id: 'lb2', label: 'Silent Reading Hall', category: 'facility', x: 52, y: 10, w: 42, h: 30 },
              { id: 'lb3', label: 'Desktop PC Lab', category: 'transport', x: 8, y: 46, w: 28, h: 20 },
              { id: 'lb4', label: 'Librarian Desk', category: 'residential', x: 42, y: 48, w: 22, h: 16 },
              { id: 'lb5', label: 'Periodicals Area', category: 'building', x: 70, y: 46, w: 24, h: 20 },
              { id: 'lb6', label: 'Main Entrance', category: 'green', x: 38, y: 84, w: 24, h: 12 },
            ],
          },
          after: {
            yearLabel: 'Present Floor Plan',
            roadNotes: 'Self-checkout kiosks & bookable acoustic pods added',
            features: [
              { id: 'la1', label: 'Group Study Rooms', category: 'facility', x: 6, y: 10, w: 38, h: 30 },
              { id: 'la2', label: 'Media & Podcast Studio', category: 'transport', x: 52, y: 10, w: 42, h: 30 },
              { id: 'la3', label: 'Laptop Bar & Charging', category: 'facility', x: 8, y: 46, w: 28, h: 20 },
              { id: 'la4', label: 'Self-Check Kiosks', category: 'residential', x: 42, y: 48, w: 22, h: 16 },
              { id: 'la5', label: 'Campus Café Lounge', category: 'green', x: 70, y: 46, w: 24, h: 20 },
              { id: 'la6', label: 'Main Entrance', category: 'green', x: 38, y: 84, w: 24, h: 12 },
            ],
          },
        },
        dataTable: { caption: '', headers: [], rows: [] },
      },
      task2: {
        title: 'Why Many Workers Experience Higher Stress Despite Shorter Formal Hours',
        task2Type: 'problem_solution',
        prompt:
          'Although modern technology has made many jobs faster and reduced physical labour, workers today often report higher levels of stress than previous generations. What are the main causes of this, and what solutions can help?',
      },
    },
    speaking: {
      summary: 'Part 1: Time management · Part 2: A busy week you handled well · Part 3: Work-life balance',
      part1Topic: 'Time Management & Weekends',
      part1Questions: [
        'Are you good at managing your daily schedule or do you prefer keeping things flexible?',
        'What is the busiest part of your typical week?',
        'Do you use any apps or notebooks to organize your tasks?',
      ],
      part2Prompt: 'Describe a busy period when you had to organize your time very carefully.',
      part2Bullets: [
        'When this happened and why you were so busy',
        'How you planned your tasks day by day',
        'What unexpected challenge came up',
        'And explain how you felt once you finished everything on time',
      ],
      part3Topic: 'Modern Work Culture & Burnout',
      part3Questions: [
        'Why do smartphone notifications make it harder for employees to switch off after work?',
        'Would a four-day workweek improve productivity or hurt small businesses?',
        'Who holds more responsibility for preventing burnout: employers or individual workers?',
      ],
    },
  },
  {
    id: 'cam18-t3',
    edition: 'cam18',
    editionLabel: 'Cambridge IELTS 18 (Academic)',
    year: '2023',
    testNumber: 3,
    title: 'Cambridge 18 · Academic Test 3',
    theme: 'Timber Architecture, Language Evolution & Creative Risk',
    difficultyLabel: 'Exam Standard (Band 6.5–7.5)',
    listening: {
      title: 'Section 3: Architecture Students Reviewing Sustainable Timber Towers',
      section: 3,
      format: 'matching',
      topic: 'Two architecture students matching timber building case studies to structural traits and cost drawbacks',
      questionTypes: 'Matching Features + Academic Discussion MCQ',
      durationMin: 11,
    },
    reading: {
      title: 'Passage: Engineered Mass Timber in Modern Skyscrapers',
      topic: 'How cross-laminated timber lowers embodied carbon while meeting structural building codes',
      subType: 'Summary Completion + TFNG',
      questionTypes: 'Summary Completion · TFNG · MCQ',
      durationMin: 20,
    },
    writing: {
      summary: 'Task 1: Data Table (Building Materials) · Task 2: Adv/Disadv (Studying Abroad)',
      task1: {
        title: 'Embodied Carbon & Build Time Comparison for a 10-Storey Office Block',
        task1Format: 'table',
        prompt:
          'The table compares three structural building materials—reinforced concrete, structural steel, and cross-laminated timber—across embodied carbon, structural weight, and construction duration for a standard 10-storey office building. Summarise the information by selecting and reporting the main features, and make comparisons where relevant.',
        visualSpec: {
          kind: 'table',
          caption: '10-Storey Office Structure Benchmark',
          headers: ['Material', 'Embodied Carbon (kg CO2/m²)', 'Structural Weight (t)', 'Build Time (Months)'],
          rows: [
            ['Reinforced Concrete', '410', '9,800', '16'],
            ['Structural Steel', '355', '6,400', '13'],
            ['Cross-Laminated Timber', '145', '3,900', '10'],
          ],
        },
        dataTable: {
          caption: '10-Storey Office Structure Benchmark',
          headers: ['Material', 'Embodied Carbon (kg CO2/m²)', 'Structural Weight (t)', 'Build Time (Months)'],
          rows: [
            ['Reinforced Concrete', '410', '9,800', '16'],
            ['Structural Steel', '355', '6,400', '13'],
            ['Cross-Laminated Timber', '145', '3,900', '10'],
          ],
        },
      },
      task2: {
        title: 'Studying Abroad vs Attending Local Universities',
        task2Type: 'advantages_disadvantages',
        prompt:
          'More students than ever are choosing to study at universities abroad rather than in their home countries. Do the advantages of studying overseas outweigh the disadvantages for young people?',
      },
    },
    speaking: {
      summary: 'Part 1: Buildings & Design · Part 2: An impressive modern building · Part 3: City skylines',
      part1Topic: 'Buildings & Architecture',
      part1Questions: [
        'Do you prefer the look of traditional architecture or modern glass buildings?',
        'Is there a famous landmark or building in your hometown?',
        'What makes an indoor space comfortable to study or work in?',
      ],
      part2Prompt: 'Describe an unusual or impressive building you have seen in person or in photos.',
      part2Bullets: [
        'Where the building is located',
        'What its exterior and interior look like',
        'What the building is used for',
        'And explain why its design stood out to you',
      ],
      part3Topic: 'Sustainable Design & Cultural Identity in Cities',
      part3Questions: [
        'Why do modern skyscrapers in different countries often look almost identical?',
        'Should governments offer tax incentives to builders who use low-carbon materials?',
        'How important is natural sunlight in the design of public schools and hospitals?',
      ],
    },
  },
  {
    id: 'cam18-t4',
    edition: 'cam18',
    editionLabel: 'Cambridge IELTS 18 (Academic)',
    year: '2023',
    testNumber: 4,
    title: 'Cambridge 18 · Academic Test 4',
    theme: 'Forest Ecology, Geothermal Energy & Public Libraries',
    difficultyLabel: 'Exam Standard (Band 6.5–8.0)',
    listening: {
      title: 'Section 4: Ecology Lecture on Underground Mycorrhizal Forest Networks',
      section: 4,
      format: 'flowchart',
      topic: 'Biology lecturer explaining the step-by-step nutrient sharing cycle between mature trees and saplings',
      questionTypes: 'Section 4 Flowchart & Lecture Note Completion',
      durationMin: 12,
    },
    reading: {
      title: 'Passage: Reimagining Public Libraries as Civic Innovation Hubs',
      topic: 'How modern libraries evolved beyond lending books to offer maker labs, language clubs, and digital access',
      subType: 'Matching Headings + YNNG',
      questionTypes: 'Matching Headings · YNNG · Gap-Fill',
      durationMin: 20,
    },
    writing: {
      summary: 'Task 1: Process Diagram (Geothermal Power) · Task 2: Opinion (Public Libraries)',
      task1: {
        title: 'How a Geothermal Power Plant Generates Electricity',
        task1Format: 'process',
        prompt:
          'The diagram illustrates the closed-loop process by which geothermal energy from underground hot rock is used to generate electricity for the national grid. Summarise the information by selecting and reporting the main features, and make comparisons where relevant.',
        visualSpec: {
          kind: 'process',
          title: 'Geothermal Electricity Generation Cycle',
          subtitle: 'Six-Stage Subsurface & Turbine Loop',
          isCyclical: true,
          cycleReturnNote: 'Condensed cool water pumped back down into injection well',
          steps: [
            {
              id: 'g1',
              stepNumber: 1,
              label: 'Cold Water Injection',
              detail: 'Cold surface water pumped down 4.5 km injection well',
              stageTag: 'Depth: 4.5 km',
            },
            {
              id: 'g2',
              stepNumber: 2,
              label: 'Geothermal Heating',
              detail: 'Water flows through fractured hot rock zone and heats up',
              stageTag: 'Hot Dry Rock Zone',
            },
            {
              id: 'g3',
              stepNumber: 3,
              label: 'Production Extraction',
              detail: 'Superheated water rises up the production well',
              stageTag: 'Pressurized Flow',
            },
            {
              id: 'g4',
              stepNumber: 4,
              label: 'Flash Steam Condenser',
              detail: 'Hot water converts to high-pressure steam in tank',
              stageTag: 'Steam Separation',
            },
            {
              id: 'g5',
              stepNumber: 5,
              label: 'Turbine & Generator',
              detail: 'Rising steam spins turbine blades to power generator',
              stageTag: 'Electricity Output',
            },
            {
              id: 'g6',
              stepNumber: 6,
              label: 'Grid & Cooling Tower',
              detail: 'Electricity sent to grid while cooled water cycles back',
              stageTag: 'Closed Loop',
            },
          ],
        },
        dataTable: { caption: '', headers: [], rows: [] },
      },
      task2: {
        title: 'Funding Public Libraries When Information Is Available Online',
        task2Type: 'opinion',
        prompt:
          'With nearly every book, journal, and course now accessible online, some argue that spending tax money on physical public libraries is no longer necessary. To what extent do you agree or disagree?',
      },
    },
    speaking: {
      summary: 'Part 1: Libraries & Studying · Part 2: A helpful public space · Part 3: Free access to knowledge',
      part1Topic: 'Libraries & Study Spots',
      part1Questions: [
        'Where do you usually go when you need a quiet place to focus and study?',
        'Did you borrow books from a school or public library when you were younger?',
        'Do you prefer studying in complete silence or with light background noise like a café?',
      ],
      part2Prompt: 'Describe a public library, café, or community space where you learned or discovered something useful.',
      part2Bullets: [
        'Where this space is and what it looks like',
        'How often you go or used to go there',
        'What resources or atmosphere it provides',
        'And explain why it is a good environment for learning',
      ],
      part3Topic: 'Digital Access & Community Spaces',
      part3Questions: [
        'What role do physical libraries still play for people who already own smartphones and laptops?',
        'Why do many people struggle to concentrate when studying alone in their bedrooms?',
        'Should governments guarantee free high-speed internet and study spaces in every neighbourhood?',
      ],
    },
  },
];

export function buildLaunchContextFromTest(
  test: CambridgeTestItem,
  skill: 'speaking' | 'writing' | 'reading' | 'listening'
): TestBankLaunchContext {
  return {
    testId: test.id,
    moduleKey: `${test.id}-${skill}`,
    editionLabel: test.editionLabel,
    testTitle: test.title,
    skill,
    topic:
      skill === 'listening'
        ? test.listening.topic
        : skill === 'reading'
          ? test.reading.topic
          : test.theme,
    readingSubType: test.reading.subType,
    listeningSection: test.listening.section,
    listeningFormat: test.listening.format,
    listeningMapSpec: test.listening.mapSpec,
    writingTask1: test.writing.task1,
    writingTask2: test.writing.task2,
    speakingParts: {
      part1Topic: test.speaking.part1Topic,
      part1Questions: test.speaking.part1Questions,
      part2Prompt: test.speaking.part2Prompt,
      part2Bullets: test.speaking.part2Bullets,
      part3Topic: test.speaking.part3Topic,
      part3Questions: test.speaking.part3Questions,
    },
  };
}
