import {
  ListeningFormat,
  WritingTask1Format,
  WritingTask2Category,
} from '../types';

export interface TaskBlueprint {
  taskTypeId: string;
  timingTarget: string;
  whereToStart: string[];
  band75Toolkit: {
    expressions: string[];
    trapWarning: string;
  };
}

export function getWritingTask1Blueprint(format: WritingTask1Format): TaskBlueprint {
  switch (format) {
    case 'line':
      return {
        taskTypeId: 'Writing Task 1 · Dynamic Line Graph',
        timingTarget: '20 minutes · Minimum 150 words',
        whereToStart: [
          'Read the X-axis timeframe and Y-axis units first so you choose the exact verb tenses (past vs projected future).',
          'Scan overall trajectories (highest, lowest, crossovers, steepest climb/drop) and write a 2-sentence Overview with zero numbers.',
          'Group lines logically across 2 body paragraphs (e.g., rising curves vs declining/stable curves) and report key turning-point figures.',
        ],
        band75Toolkit: {
          expressions: [
            'experienced a steady upward trajectory from X to Y',
            'peaked at [value] before tapering off to...',
            'overtook [Category B] in [Year], widening the gap thereafter',
            'remained comparatively flat throughout the period',
            'is projected to climb markedly by [Year]',
          ],
          trapWarning:
            'Never describe every single year one by one like a shopping list—group trends and highlight intersections/extremes.',
        },
      };
    case 'bar':
      return {
        taskTypeId: 'Writing Task 1 · Bar Chart Comparison',
        timingTarget: '20 minutes · Minimum 150 words',
        whereToStart: [
          'Check whether the bar chart compares categories at one point in time (static) or across two/more years (dynamic).',
          'Identify the dominant category, the smallest outlier, and the biggest gap for your Overview paragraph.',
          'Organize body paragraphs by clear clusters (highest performers vs trailing groups) using varied comparative grammar.',
        ],
        band75Toolkit: {
          expressions: [
            'outpaced every other category by a substantial margin',
            'was roughly twice as high as that of...',
            'ranked second, accounting for just over...',
            'by stark contrast, the figure for X stood at merely...',
            'bridged much of the gap between X and Y',
          ],
          trapWarning:
            'Keep subjects accurate: compare "the percentage of adults" with "that of older residents", never "adults were 40%".',
        },
      };
    case 'pie':
      return {
        taskTypeId: 'Writing Task 1 · Pie Charts (Proportions)',
        timingTarget: '20 minutes · Minimum 150 words',
        whereToStart: [
          'Confirm whether the charts show percentage shares of a whole (total 100%) across two years or two regions.',
          'Write your Overview noting the largest single slice and whichever segment gained or lost the most share.',
          'Use fractional language ("a third", "nearly a quarter", "just under half") alongside exact percentages in body paragraphs.',
        ],
        band75Toolkit: {
          expressions: [
            'accounted for the lion’s share at X%',
            'constituted slightly over a quarter of the total',
            'saw its share nearly double from X% to Y%',
            'shrank proportionately, falling to just X%',
            'the remaining segments together made up less than...',
          ],
          trapWarning:
            'An increased percentage share does not always mean higher raw volume unless total figures are given—stick strictly to proportions.',
        },
      };
    case 'process':
      return {
        taskTypeId: 'Writing Task 1 · Process Diagram',
        timingTarget: '20 minutes · Minimum 150 words',
        whereToStart: [
          'Locate Stage 1 (raw input) and the final stage—check whether the flow is linear or cyclical.',
          'Write a crisp Overview stating the total number of stages, start/end materials, and major phase groupings.',
          'Use Present Simple Passive ("is crushed", "are sorted") for human/industrial processes and Active Voice for natural cycles.',
        ],
        band75Toolkit: {
          expressions: [
            'the process comprises [N] sequential stages, beginning with...',
            'once [material] has been washed, it is fed into...',
            'at the subsequent stage, the mixture undergoes...',
            'thereby completing the cycle before returning to...',
            'prior to being packaged and dispatched',
          ],
          trapWarning:
            'Do NOT write "I see a machine" or skip stages—every single numbered step on the diagram must appear in clear logical order.',
        },
      };
    case 'map':
      return {
        taskTypeId: 'Writing Task 1 · Before / After Map Comparison',
        timingTarget: '20 minutes · Minimum 150 words',
        whereToStart: [
          'Locate the Compass (N/S/E/W) and fixed anchor landmarks (main road, river, entrance) before comparing changes.',
          'Summarize the overarching transformation in your Overview (e.g., industrial/rural space converted into a modern commercial/leisure hub).',
          'Divide the map cleanly by spatial zone (e.g., Body 1: Northern & Western zones; Body 2: Southern & Eastern areas) using passive change verbs.',
        ],
        band75Toolkit: {
          expressions: [
            'to the north of the main road, X was demolished to make way for...',
            'the former [feature] was converted into / repurposed as...',
            'remained largely untouched in the south-western corner',
            'a brand-new pedestrian bridge was constructed across...',
            'replaced the open farmland that previously occupied the eastern flank',
          ],
          trapWarning:
            'Avoid vague words like "left/right" or "top/bottom"—use compass directions ("north-east", "to the west of") for Band 7.5+ Task Achievement.',
        },
      };
    case 'mixed':
      return {
        taskTypeId: 'Writing Task 1 · Mixed Charts (Multi-Visual)',
        timingTarget: '20 minutes · Minimum 150 words',
        whereToStart: [
          'Read both visual titles carefully to see how the two datasets relate (e.g., cause & effect or macro vs breakdown).',
          'Write one unified Overview capturing the main takeaway from Chart 1 AND Chart 2 in 2 clear sentences.',
          'Dedicate Body 1 exclusively to Visual 1 and Body 2 to Visual 2, adding 1 cross-reference sentence linking both.',
        ],
        band75Toolkit: {
          expressions: [
            'while the bar chart illustrates..., the accompanying table details...',
            'this upward shift coincided with a marked drop in...',
            'turning to the second dataset, a contrasting pattern emerges',
            'mirroring the trend shown in the first figure',
            'taken together, both visuals indicate that...',
          ],
          trapWarning:
            'Never omit one of the two visuals from your Overview—missing either chart caps Task Achievement at Band 5–6.',
        },
      };
    case 'table':
    default:
      return {
        taskTypeId: 'Writing Task 1 · Data Table Comparison',
        timingTarget: '20 minutes · Minimum 150 words',
        whereToStart: [
          'Scan column headers and row totals to spot the highest, lowest, and sharpest contrasts across categories.',
          'Write an Overview capturing 2 broad patterns without quoting every cell.',
          'Cluster rows into logical high/mid/low groups across 2 body paragraphs and cite key figures accurately.',
        ],
        band75Toolkit: {
          expressions: [
            'exhibited the most pronounced growth across all metrics',
            'stood noticeably above the multi-country average',
            'narrowed considerably over the decade',
            'registered the lowest figure in every recorded year',
            'in stark contrast to...',
          ],
          trapWarning:
            'Verify units in the table caption (thousands, %, millions, index) before citing numbers.',
        },
      };
  }
}

export function getWritingTask2Blueprint(category: WritingTask2Category): TaskBlueprint {
  switch (category) {
    case 'opinion':
      return {
        taskTypeId: 'Writing Task 2 · Opinion (Agree / Disagree)',
        timingTarget: '40 minutes · Minimum 250 words',
        whereToStart: [
          'Decide your clear stance immediately (strongly agree, strongly disagree, or nuanced partial agreement) — never sit on the fence.',
          'State your thesis directly in the final sentence of your Introduction.',
          'Build 2 focused Body paragraphs supporting your position (or 1 concession + 1 stronger rebuttal) with real-world reasoning.',
        ],
        band75Toolkit: {
          expressions: [
            'I firmly contend that... largely because...',
            'While critics occasionally point out that..., this concern is outweighed by...',
            'From a practical policy standpoint,...',
            'A compelling illustration of this can be seen in...',
            'In conclusion, although..., the evidence overwhelmingly supports...',
          ],
          trapWarning:
            'Make sure your Conclusion matches your Introduction thesis word-for-word in stance—contradicting yourself drops Coherence & Task Response.',
        },
      };
    case 'discussion':
      return {
        taskTypeId: 'Writing Task 2 · Discussion (Both Views + Opinion)',
        timingTarget: '40 minutes · Minimum 250 words',
        whereToStart: [
          'Paraphrase BOTH perspectives neutrally in your Introduction AND state which side you personally favor.',
          'Body 1: unpack why supporters hold View A fairly (even if you disagree with it).',
          'Body 2: present View B and explain clearly why you find this perspective more persuasive.',
        ],
        band75Toolkit: {
          expressions: [
            'Proponents of the former view maintain that...',
            'Conversely, advocates of the alternative approach emphasize...',
            'Admittedly, there is some merit to the argument that...',
            'Nevertheless, I am inclined to side with those who argue...',
            'Weighing both perspectives, it seems far more sustainable to...',
          ],
          trapWarning:
            'Do not spend 80% of the essay on your own opinion and 2 lines on the opposing view—give both views balanced development.',
        },
      };
    case 'advantages_disadvantages':
      return {
        taskTypeId: 'Writing Task 2 · Advantages vs Disadvantages (Outweigh)',
        timingTarget: '40 minutes · Minimum 250 words',
        whereToStart: [
          'Check if the prompt asks "Do the advantages outweigh the disadvantages?"—if yes, explicitly state which side outweighs in your Intro & Conclusion.',
          'Body 1: examine the weaker side (e.g., 1–2 genuine drawbacks with clear causation).',
          'Body 2: develop the stronger side with deeper analytical weight so your "outweigh" verdict feels earned.',
        ],
        band75Toolkit: {
          expressions: [
            'Overall, the long-term dividends far outweigh the transitional drawbacks.',
            'One notable downside of this shift is that...',
            'That said, these risks can be largely mitigated through...',
            'Far more consequential, however, is the benefit of...',
            'Taken on balance, the net impact remains decidedly positive.',
          ],
          trapWarning:
            'Listing 3 shallow bullet-style advantages without "Why?" and "So what?" caps Task Response at Band 6.0.',
        },
      };
    case 'problem_solution':
      return {
        taskTypeId: 'Writing Task 2 · Causes / Problems & Solutions',
        timingTarget: '40 minutes · Minimum 250 words',
        whereToStart: [
          'Identify whether the prompt asks for CAUSES + SOLUTIONS or PROBLEMS + SOLUTIONS (read carefully!).',
          'Body 1: analyze 2 root causes/problems with concrete mechanism chains (X triggers Y, resulting in Z).',
          'Body 2: pair each root cause with a targeted, realistic policy or behavioural solution (who acts + how it works).',
        ],
        band75Toolkit: {
          expressions: [
            'A primary driver behind this phenomenon is...',
            'This trend is further compounded by...',
            'To address this root issue effectively, authorities should...',
            'Alongside regulation, public incentives could encourage...',
            'If implemented consistently, such measures would alleviate...',
          ],
          trapWarning:
            'Avoid vague solutions like "governments should raise awareness"—specify exact mechanisms (e.g., congestion pricing, curriculum reform).',
        },
      };
    case 'two_part':
    default:
      return {
        taskTypeId: 'Writing Task 2 · Two-Part / Direct Questions',
        timingTarget: '40 minutes · Minimum 250 words',
        whereToStart: [
          'Break the prompt into Question 1 and Question 2 and answer BOTH explicitly in your Introduction.',
          'Dedicate Body 1 exclusively to answering Question 1 with 1–2 developed reasons and an example.',
          'Dedicate Body 2 exclusively to answering Question 2 so neither question is rushed.',
        ],
        band75Toolkit: {
          expressions: [
            'This essay will examine the key reasons behind X before evaluating whether...',
            'Turning first to the underlying motivations,...',
            'With respect to the second question,...',
            'A decisive factor in determining whether... is...',
            'In summary, X stems primarily from..., and overall represents a positive shift.',
          ],
          trapWarning:
            'Make sure the link between Body 1 and Body 2 feels cohesive rather than two disconnected mini-essays.',
        },
      };
  }
}

export function getListeningBlueprint(format: ListeningFormat | 'mixed', section: number): TaskBlueprint {
  switch (format) {
    case 'map_labeling':
      return {
        taskTypeId: `Listening Section ${section} · Plan / Map / Diagram Labeling`,
        timingTarget: 'Focus on spatial directions & starting point',
        whereToStart: [
          'Before pressing Play, locate the Entrance / "You are here" anchor and note the compass or corner landmarks around pins A–H.',
          'Read the numbered locations (Q1–Q6) in order—audio always follows the question order 1 → 6.',
          'Track directional signposts closely: "opposite", "just past", "head north along", "in the far corner".',
        ],
        band75Toolkit: {
          expressions: [
            'directly opposite / adjacent to / diagonally across from',
            'head straight past X and take the second turning on your left',
            'tucked away in the north-eastern corner',
            'Wait—that used to be X, but now it houses...',
          ],
          trapWarning:
            'Watch out for old vs new locations ("Originally we planned to put it at B, though now it sits at F").',
        },
      };
    case 'matching':
      return {
        taskTypeId: `Listening Section ${section} · Matching Features / Speakers`,
        timingTarget: 'Paraphrase recognition over exact word matching',
        whereToStart: [
          'Read the lettered option box (A–E) first and mentally paraphrase each short phrase into simpler synonyms.',
          'Keep your eyes fixed on the numbered items (Q1–Q6) because the speaker discusses them strictly in order.',
          'Listen for attitude shifts ("I initially thought X, yet actually Y makes it ideal") before locking a letter.',
        ],
        band75Toolkit: {
          expressions: [
            'what really sets this one apart is...',
            'unlike the others, it lacks...',
            'on second thought / come to think of it...',
            'both speakers eventually agree on...',
          ],
          trapWarning:
            'Speakers often mention 2–3 options from the box just to reject them—confirm acceptance vs rejection!',
        },
      };
    case 'mcq':
      return {
        taskTypeId: `Listening Section ${section} · Multiple Choice (Single & Multi-Select)`,
        timingTarget: 'Spot distractor qualifiers & speaker revisions',
        whereToStart: [
          'Underline the core question stem and the exact difference between options A, B, C, and D before audio starts.',
          'For "Choose TWO letters" questions, stay alert across the entire turn until both valid choices are confirmed.',
          'Eliminate traps containing exact keywords from the option if the speaker attaches a negative ("not anymore", "rarely", "too pricey").',
        ],
        band75Toolkit: {
          expressions: [
            'I was tempted by X, but in the end...',
            'the main drawback wasn’t X as expected, rather...',
            'contrary to what the brochure claims...',
            'at first glance it seems..., yet closer inspection reveals...',
          ],
          trapWarning:
            'The first option whose exact words appear in the audio is very often a distractor—wait for the full idea.',
        },
      };
    case 'flowchart':
      return {
        taskTypeId: `Listening Section ${section} · Sentence & Flowchart Completion`,
        timingTarget: 'Strict word limit · Predict part of speech',
        whereToStart: [
          'Check the bold WORD LIMIT first (e.g., ONE WORD ONLY or NO MORE THAN TWO WORDS).',
          'Inspect the grammar around each blank inside the flowchart step (singular/plural noun, verb, adjective).',
          'Track sequence words ("firstly", "subsequently", "once cooled") to stay synchronized with each step box.',
        ],
        band75Toolkit: {
          expressions: [
            'the initial step involves + [noun / -ing]',
            'once [step A] is completed, the material is...',
            'before moving on to the final stage...',
            'this triggers / prevents / filters out...',
          ],
          trapWarning:
            'Do not repeat words already printed immediately before or after the blank (e.g., if "a" is printed, check singular noun!).',
        },
      };
    case 'form_note':
    default:
      return {
        taskTypeId: `Listening Section ${section} · Form / Note / Table Completion`,
        timingTarget: 'Strict word limit · Spelling & numbers accuracy',
        whereToStart: [
          'Read the bold WORD LIMIT rule carefully before starting (exceeding the word cap automatically marks an answer wrong).',
          'Predict the exact information type for each blank (date, fee, postcode, surname, plural noun, material).',
          'Listen closely for self-corrections on numbers, dates, and double-letter spellings.',
        ],
        band75Toolkit: {
          expressions: [
            'Oh, sorry—that was last month’s rate; as of Tuesday it’s...',
            'Let me spell that surname for you...',
            'Actually, make that [corrected number] instead of...',
            'Don’t forget the plural -s when heard clearly!',
          ],
          trapWarning:
            'Singular vs plural spelling and exceeding word limits (e.g. writing "the library" when ONE WORD ONLY is stated) cost easy marks.',
        },
      };
  }
}

export function getReadingBlueprint(subType: string): TaskBlueprint {
  const lower = subType.toLowerCase();
  if (lower.includes('heading')) {
    return {
      taskTypeId: 'Academic Reading · Matching Headings & Inference',
      timingTarget: '18–20 minutes · Paragraph-first scanning',
      whereToStart: [
        'Read the headings list quickly to underline core contrasts, then read Paragraph A’s first 2 sentences and final sentence to grasp its main function.',
        'Match the overall purpose of the paragraph—not a single matching noun buried in one minor example.',
        'Cross off used headings as you go and return to tricky paragraphs last.',
      ],
      band75Toolkit: {
        expressions: [
          'Contrast words signaling main shifts: However, Yet, Despite this',
          'Paragraph purpose clues: "Early trials...", "By contrast, critics...", "Looking ahead..."',
          'Look for synonym families rather than exact heading word repeats',
        ],
        trapWarning:
          'Never pick a heading solely because one striking detail word appears in one sentence of the paragraph.',
      },
    };
  }

  return {
    taskTypeId: `Academic Reading · ${subType || 'TFNG, Gap-Fill & MCQ'}`,
    timingTarget: '18–20 minutes · Locate -> Verify -> Eliminate',
    whereToStart: [
      'Underline an unchangeable anchor word in Q1 (name, date, technical noun) and scan the passage to pinpoint the exact sentence.',
      'For True / False / Not Given: TRUE = matches meaning; FALSE = directly contradicts passage; NOT GIVEN = no evidence either way.',
      'For ONE WORD ONLY gap-fills, copy the exact word form straight from the passage without changing plural/tense.',
    ],
    band75Toolkit: {
      expressions: [
        'Qualifiers decide TFNG: "all" vs "most", "always" vs "occasionally", "only"',
        'Paraphrase signals: "dramatically" = "sharply", "cost-effective" = "affordable"',
        'Check surrounding sentences—don’t stop reading halfway through a sentence!',
      ],
      trapWarning:
        'Never use outside world knowledge for NOT GIVEN—only judge what is explicitly written in the passage.',
    },
  };
}

export function getSpeakingBlueprint(part: 1 | 2 | 3): TaskBlueprint {
  if (part === 1) {
    return {
      taskTypeId: 'Speaking Part 1 · Rapid Personal Interview',
      timingTarget: '20–40 seconds per question (2–4 sentences)',
      whereToStart: [
        'Answer directly in Sentence 1 (never stall with long silent pauses or memorized openings).',
        'Add 1 specific reason ("mainly because...") + 1 mini concrete detail or contrast ("especially on weekdays").',
        'Keep final consonants crisp (/t/, /d/, /s/, /ed/) and finish cleanly on a falling tone.',
      ],
      band75Toolkit: {
        expressions: [
          'To be honest, I lean toward... mainly because...',
          'More often than not, I tend to...',
          'Compared to a few years ago, I now...',
          'What really appeals to me about X is...',
        ],
        trapWarning:
          'Avoid giving 1-word answers ("Yes, I do.") OR 2-minute mini-essays in Part 1—stay crisp and natural.',
      },
    };
  }

  if (part === 2) {
    return {
      taskTypeId: 'Speaking Part 2 · 2-Minute Individual Long Turn',
      timingTarget: '1 min prep · 1.5–2 min uninterrupted talk',
      whereToStart: [
        'Use the 1-minute prep timer to jot down 4–5 keywords (NOT full sentences)—cover WHO/WHAT, WHEN/WHERE, DETAILS, and WHY.',
        'Open with a clear hook, tell a short vivid story (past tense accuracy!), and spend 30+ seconds on the final "And explain why..." bullet.',
        'Keep talking smoothly until the examiner/timer stops you—use comparison or reflection if you finish bullets early.',
      ],
      band75Toolkit: {
        expressions: [
          'One experience that immediately springs to mind is...',
          'What made it particularly memorable was...',
          'Looking back on it now, I realize that...',
          'If I hadn’t..., I probably wouldn’t have...',
        ],
        trapWarning:
          'Running out of material at 50 seconds hurts Fluency—expand on feelings, sensory details, and why it mattered.',
      },
    };
  }

  return {
    taskTypeId: 'Speaking Part 3 · Abstract Analytical Discussion',
    timingTarget: '45–75 seconds per question (3–5 sentences)',
    whereToStart: [
      'Zoom out from personal stories ("I") to society, generations, policy, or economics ("In general, urban residents...").',
      'Use a 3-move structure: Direct Stance → Reason/Mechanism → Nuanced Contrast or Example.',
      'Buy natural thinking time without "uhm" by using authentic discourse markers ("That’s an interesting point...").',
    ],
    band75Toolkit: {
      expressions: [
        'By and large, it depends heavily on whether...',
        'On the surface it seems..., yet in practice...',
        'From a long-term societal perspective,...',
        'A clear illustration of this trade-off is...',
      ],
      trapWarning:
        'Do not answer Part 3 purely with personal anecdotes ("My cousin did this...")—keep ideas general and analytical.',
    },
  };
}
