import { TestBankLaunchContext } from '../types';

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
    topic: string;
    questionTypes: string;
    durationMin: number;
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
      dataTable: { caption: string; headers: string[]; rows: string[][] };
    };
    task2: {
      title: string;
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
      'Newest Academic exam blueprint featuring contemporary AI/urban/climate themes, multi-trap Listening distractors, and inference-heavy Reading tasks.',
  },
  {
    id: 'cam19',
    label: 'Cambridge IELTS 19',
    year: '2024',
    badge: 'Recent Edition',
    description:
      'Authentic 2024 Academic format covering dual-chart Task 1 comparisons, Section 3 research discussions, and Yes/No/Not Given passages.',
  },
  {
    id: 'cam18',
    label: 'Cambridge IELTS 18',
    year: '2023',
    badge: 'Core Benchmark',
    description:
      'Classic high-yield Academic test patterns ideal for diagnosing baseline Listening distractors, Matching Headings, and Task 2 essay structure.',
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
      topic: 'Registering for a city bike-share and repair workshop membership with fee/schedule changes',
      questionTypes: 'Note Completion (One Word/Number) + Multiple Choice',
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
      summary: 'Task 1: Comparative Bar Data (Clean Transit) · Task 2: Public Arts vs Infrastructure',
      task1: {
        title: 'Clean Commute Modes in Four Cities (2015 vs 2025)',
        prompt:
          'The table below shows the percentage of daily commuters using four sustainable transport modes in four metropolitan cities in 2015 and 2025. Summarise the information by selecting and reporting the main features, and make comparisons where relevant.',
        dataTable: {
          caption: 'Share of Daily Commuters by Sustainable Mode (%)',
          headers: ['City', 'Cycling 2015', 'Cycling 2025', 'Metro/Rail 2015', 'Metro/Rail 2025', 'Electric Bus 2025'],
          rows: [
            ['Copenhagen', '41%', '49%', '22%', '26%', '11%'],
            ['Amsterdam', '38%', '44%', '24%', '27%', '13%'],
            ['Seoul', '5%', '12%', '46%', '54%', '19%'],
            ['Melbourne', '7%', '15%', '19%', '28%', '14%'],
          ],
        },
      },
      task2: {
        title: 'Public Museums & Cultural Spaces vs Essential Services',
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
      topic: 'Two psychology students and their tutor debating methodology flaws in an experiment on screen reading',
      questionTypes: 'Multiple Choice + Speaker Attitude Shifts',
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
      summary: 'Task 1: Corporate Energy & Remote Operations · Task 2: AI Tools in Education',
      task1: {
        title: 'Office vs Remote Workforce Distribution & Electricity Use (2019–2025)',
        prompt:
          'The table illustrates changes in employee work arrangements and average commercial building electricity consumption across five sectors between 2019 and 2025. Summarise the information by selecting and reporting the main features, and make comparisons where relevant.',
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
      topic: 'Academic lecture detailing coastal mangrove ecosystems, sediment measurements, and restoration barriers',
      questionTypes: 'Lecture Note Completion (One Word Only)',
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
      summary: 'Task 1: Aquaculture & Coastal Yield Data · Task 2: Environmental Regulation vs Growth',
      task1: {
        title: 'Global Seaweed & Shellfish Aquaculture Output (2010–2024)',
        prompt:
          'The table compares annual output (in million metric tonnes) from four coastal aquaculture categories between 2010 and 2024. Summarise the information by selecting and reporting the main features, and make comparisons where relevant.',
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
    theme: 'Ageing Societies, Heritage Preservation & Sleep Science',
    difficultyLabel: 'Exam Challenge (Band 7.0–8.5)',
    listening: {
      title: 'Section 2: Volunteer Orientation at a Historic Textile Mill Museum',
      section: 2,
      topic: 'Museum coordinator explaining gallery layouts, visitor routing updates, and safety rules to new volunteers',
      questionTypes: 'Facility Orientation + Multiple Choice Traps',
      durationMin: 11,
    },
    reading: {
      title: 'Passage: Circadian Rhythms & Shift-Work Medicine',
      topic: 'Biological clocks, timed medication dosing, and chronobiology research in hospital design',
      subType: 'Matching Headings + YNNG + Gap-Fill',
      questionTypes: 'Matching Headings · YNNG · Gap-Fill',
      durationMin: 20,
    },
    writing: {
      summary: 'Task 1: Demographic Workforce Projections · Task 2: Preserving Historic Buildings',
      task1: {
        title: 'Share of Population Aged 65+ & Workforce Participation (2005–2035)',
        prompt:
          'The table shows actual and projected percentages of the population aged 65 and over alongside older-worker employment rates in three countries from 2005 to 2035. Summarise the information by selecting and reporting the main features, and make comparisons where relevant.',
        dataTable: {
          caption: 'Age 65+ Population Share vs Labour Participation (%)',
          headers: ['Country', 'Pop 65+ (2005)', 'Pop 65+ (2035 est.)', 'Employed 65+ (2005)', 'Employed 65+ (2035 est.)'],
          rows: [
            ['Japan', '20%', '33%', '19%', '29%'],
            ['Germany', '19%', '28%', '5%', '16%'],
            ['South Korea', '9%', '29%', '30%', '39%'],
          ],
        },
      },
      task2: {
        title: 'Demolishing Old Buildings vs Modern Housing Needs',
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
      topic: 'Parent inquiring about camp dates, sibling discounts, dietary notes, and equipment rental',
      questionTypes: 'Form Completion + Distractor Corrections',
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
      summary: 'Task 1: Recreational Participation Trends · Task 2: Competition vs Cooperation in Sport',
      task1: {
        title: 'Weekly Adult Participation in Four Physical Activities (2014 vs 2024)',
        prompt:
          'The table compares the percentage of adults participating weekly in four physical activities across three age groups in 2014 and 2024. Summarise the information by selecting and reporting the main features, and make comparisons where relevant.',
        dataTable: {
          caption: 'Weekly Activity Participation by Age Group (%)',
          headers: ['Activity', '18–34 (2014)', '18–34 (2024)', '35–54 (2014)', '35–54 (2024)', '55+ (2024)'],
          rows: [
            ['Running / Jogging', '28%', '34%', '18%', '24%', '11%'],
            ['Gym / Strength Training', '31%', '45%', '20%', '31%', '16%'],
            ['Team Sports', '26%', '19%', '14%', '11%', '5%'],
            ['Swimming', '15%', '14%', '19%', '21%', '26%'],
          ],
        },
      },
      task2: {
        title: 'Success Through Hard Work vs Natural Talent in Sport & Careers',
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
    theme: 'Industrial Heritage, Vocational Training & Local Economies',
    difficultyLabel: 'Exam Standard (Band 6.5–7.5)',
    listening: {
      title: 'Section 2: Guided Tour of a Restored Ceramic Factory',
      section: 2,
      topic: 'Guide describing restoration phases, kiln rooms, and artisan studio allocations',
      questionTypes: 'Multiple Choice + Map/Feature Selection',
      durationMin: 11,
    },
    reading: {
      title: 'Passage: Apprenticeship Models in Precision Manufacturing',
      topic: 'How dual classroom-and-workshop training pipelines prevent skills shortages',
      subType: 'Matching Headings + Summary Completion',
      questionTypes: 'Matching Headings · Summary Gap-Fill · TFNG',
      durationMin: 20,
    },
    writing: {
      summary: 'Task 1: Graduate Destination Survey · Task 2: University Degrees vs Vocational Training',
      task1: {
        title: 'Employment & Earnings Outcomes of Vocational vs Academic Graduates (1 Year Post-Study)',
        prompt:
          'The table displays employment rates, median starting salaries, and employer satisfaction ratings for vocational diploma and university degree graduates across four fields. Summarise the information by selecting and reporting the main features, and make comparisons where relevant.',
        dataTable: {
          caption: 'Post-Study Outcomes (12 Months After Graduation)',
          headers: ['Field', 'Vocational Emp.', 'University Emp.', 'Vocational Salary ($k)', 'University Salary ($k)'],
          rows: [
            ['Engineering Tech', '91%', '84%', '48', '52'],
            ['Healthcare Support', '94%', '89%', '45', '50'],
            ['Digital Media', '76%', '72%', '41', '42'],
            ['Hospitality Mgmt', '85%', '79%', '38', '41'],
          ],
        },
      },
      task2: {
        title: 'Valuing Practical Trades Equally with University Degrees',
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
      topic: 'Students agreeing and disagreeing on slide structure, satellite collision data, and time limits',
      questionTypes: 'Section 3 Agreement/Attitude MCQ + Note Completion',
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
      summary: 'Task 1: Public R&D Funding Breakdown · Task 2: Space Exploration vs Earth Priorities',
      task1: {
        title: 'Government Research & Development Spending by Sector (2018 vs 2024)',
        prompt:
          'The table shows the distribution of national R&D expenditure (in billions of dollars) across five scientific sectors in 2018 and 2024. Summarise the information by selecting and reporting the main features, and make comparisons where relevant.',
        dataTable: {
          caption: 'National Public R&D Expenditure ($ Billion)',
          headers: ['Sector', '2018 ($B)', '2024 ($B)', 'Change (%)'],
          rows: [
            ['Clean Energy & Grid', '14.2', '26.8', '+88.7%'],
            ['Biomedical & Health', '22.5', '31.0', '+37.8%'],
            ['Space & Satellites', '11.8', '16.4', '+39.0%'],
            ['AI & Computing', '9.6', '24.5', '+155.2%'],
            ['Basic Agriculture', '6.4', '7.1', '+10.9%'],
          ],
        },
      },
      task2: {
        title: 'Investing in Space Science vs Immediate Social Challenges',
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
      topic: 'Lecture analyzing water efficiency, LED electricity costs, and crop suitability in vertical farms',
      questionTypes: 'Section 4 Lecture Note Completion',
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
      summary: 'Task 1: Food Waste Along Supply Chain · Task 2: Local Produce vs Imported Food',
      task1: {
        title: 'Share of Food Loss by Supply-Chain Stage Across Three Regions (%)',
        prompt:
          'The table compares the percentage of total food lost or wasted at five stages of the food supply chain in Europe, Southeast Asia, and North America. Summarise the information by selecting and reporting the main features, and make comparisons where relevant.',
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
    theme: 'Urban Farming, Forest Fires & Applied Engineering',
    difficultyLabel: 'Core Benchmark (Band 6.0–7.5)',
    listening: {
      title: 'Section 1: Joining an Urban Community Garden Plot',
      section: 1,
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
      summary: 'Task 1: Urban Population Growth Projections · Task 2: Science Education Priorities',
      task1: {
        title: 'Percentage of Population Living in Urban Areas by Region (1950–2050)',
        prompt:
          'The table shows historical and projected urban population percentages across four global regions from 1950 to 2050. Summarise the information by selecting and reporting the main features, and make comparisons where relevant.',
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
    theme: 'Maritime Archaeology, AI Decision-Making & Workforce Mobility',
    difficultyLabel: 'Core Benchmark (Band 6.0–7.5)',
    listening: {
      title: 'Section 2: Audio Guide for a Maritime History Exhibition',
      section: 2,
      topic: 'Curator introducing shipwreck preservation rooms, diving timelines, and interactive exhibits',
      questionTypes: 'MCQ + Signposting & Distractors',
      durationMin: 11,
    },
    reading: {
      title: 'Passage: Living With Algorithmic Hiring & Workplace Scoring',
      topic: 'Benefits of speed vs bias risks when organizations rely on automated screening software',
      subType: 'Matching Headings + YNNG',
      questionTypes: 'Matching Headings · YNNG · MCQ',
      durationMin: 20,
    },
    writing: {
      summary: 'Task 1: Household Tech Ownership · Task 2: Longer Working Hours & Stress',
      task1: {
        title: 'Average Weekly Hours Spent on Three Household & Digital Tasks (2000 vs 2023)',
        prompt:
          'The table compares average weekly hours spent by adults on paid work, household chores, and screen leisure in three countries in 2000 and 2023. Summarise the information by selecting and reporting the main features, and make comparisons where relevant.',
        dataTable: {
          caption: 'Weekly Adult Time Allocation (Hours / Week)',
          headers: ['Country', 'Paid Work 2000', 'Paid Work 2023', 'Chores 2000', 'Chores 2023', 'Screen Leisure 2023'],
          rows: [
            ['Country A', '39.5', '38.0', '16.0', '11.5', '21.0'],
            ['Country B', '44.0', '42.5', '14.5', '10.0', '19.5'],
            ['Country C', '36.0', '34.5', '17.0', '12.5', '23.5'],
          ],
        },
      },
      task2: {
        title: 'Why Many Workers Experience Higher Stress Despite Shorter Formal Hours',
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
      topic: 'Two architecture students comparing fire-resistance tests, structural glue-laminated timber, and costs',
      questionTypes: 'Section 3 Academic Discussion + Gap-Fill',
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
      summary: 'Task 1: Construction Materials Emissions · Task 2: Studying Abroad vs Local Universities',
      task1: {
        title: 'Embodied Carbon & Build Time Comparison for a 10-Storey Office Block',
        prompt:
          'The table compares three structural building materials—reinforced concrete, structural steel, and cross-laminated timber—across embodied carbon, structural weight, and construction duration for a standard 10-storey office building. Summarise the information by selecting and reporting the main features, and make comparisons where relevant.',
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
    theme: 'Forest Ecology, Cultural Tourism & Public Libraries',
    difficultyLabel: 'Exam Standard (Band 6.5–8.0)',
    listening: {
      title: 'Section 4: Ecology Lecture on Underground Mycorrhizal Forest Networks',
      section: 4,
      topic: 'Biology lecturer explaining nutrient sharing between mature trees and saplings alongside experimental cautions',
      questionTypes: 'Section 4 Lecture Note Completion',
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
      summary: 'Task 1: Public Library Usage Shifts · Task 2: Free Public Libraries in the Digital Age',
      task1: {
        title: 'Public Library Visits & Digital Borrowing Trends in One City (2015 vs 2023)',
        prompt:
          'The table tracks annual library activity across four service categories in a mid-sized city between 2015 and 2023. Summarise the information by selecting and reporting the main features, and make comparisons where relevant.',
        dataTable: {
          caption: 'Annual City Library Service Metrics (Thousands)',
          headers: ['Service Category', '2015', '2019', '2023'],
          rows: [
            ['Print Book Loans', '620', '510', '430'],
            ['E-Book & Audiobook Loans', '95', '260', '540'],
            ['Co-Working / Study Desk Visits', '180', '310', '490'],
            ['Free Community Workshops', '24', '48', '76'],
          ],
        },
      },
      task2: {
        title: 'Funding Public Libraries When Information Is Available Online',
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
