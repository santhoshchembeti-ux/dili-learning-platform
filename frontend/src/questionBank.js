export const subjects = ['Mathematics', 'English', 'Science', 'Social Studies']

export const questionBank = [
  {
    id: 'math-groups',
    subject: 'Mathematics',
    topic: 'Multiplication',
    level: 'Starter',
    q: 'Three baskets hold 4 apples each. How many apples are there altogether?',
    options: ['7', '10', '12', '16'],
    answer: '12',
    explain: 'There are 4 apples in each of 3 baskets. 4 + 4 + 4 = 12.',
    simpleExplain: 'Three groups of 4 make 12.',
    hint: 'Count four apples in each basket.',
    steps: ['There are 3 equal groups.', 'Add 4 + 4 + 4.', 'The total is 12 apples.'],
    visual: {
      kind: 'groups',
      groups: [['🍎', '🍎', '🍎', '🍎'], ['🍎', '🍎', '🍎', '🍎'], ['🍎', '🍎', '🍎', '🍎']],
      alt: 'Three baskets, each containing four apples.',
      caption: 'Look at the three equal groups.'
    }
  },
  {
    id: 'math-sharing',
    subject: 'Mathematics',
    topic: 'Division',
    level: 'Starter',
    q: 'Share 12 counters equally among 3 friends. How many counters does each friend get?',
    options: ['3', '4', '6', '9'],
    answer: '4',
    explain: 'Sharing 12 counters into 3 equal groups gives 4 counters in each group.',
    simpleExplain: '12 shared into 3 equal groups is 4 in each group.',
    hint: 'Make three equal groups from the 12 counters.',
    steps: ['Start with 12 counters.', 'Share them equally into 3 groups.', 'Each group has 4 counters.'],
    visual: {
      kind: 'groups',
      groups: [['🔵', '🔵', '🔵', '🔵'], ['🔵', '🔵', '🔵', '🔵'], ['🔵', '🔵', '🔵', '🔵']],
      alt: 'Twelve counters arranged in three equal groups of four.',
      caption: 'The counters are shared equally.'
    }
  },
  {
    id: 'math-fraction',
    subject: 'Mathematics',
    topic: 'Fractions',
    level: 'Growing',
    q: 'A sandwich is cut into 4 equal pieces. What fraction is one piece?',
    options: ['1/2', '1/3', '1/4', '3/4'],
    answer: '1/4',
    explain: 'One of four equal pieces is one quarter, written as 1/4.',
    simpleExplain: 'One piece out of four is 1/4.',
    hint: 'The bottom number tells how many equal pieces there are.',
    steps: ['There are 4 equal pieces.', 'Choose 1 piece.', 'One out of four is 1/4.'],
    optionImages: ['◐', '◑', '◔', '◕'],
    visual: {
      kind: 'fraction',
      segments: 4,
      filled: 1,
      alt: 'A bar split into four equal parts with one part shaded.',
      caption: 'One shaded part out of four equal parts.'
    }
  },
  {
    id: 'math-pattern',
    subject: 'Mathematics',
    topic: 'Number patterns',
    level: 'Growing',
    q: 'What number comes next in this pattern: 2, 4, 6, __?',
    options: ['7', '8', '9', '10'],
    answer: '8',
    explain: 'The pattern adds 2 each time: 2, 4, 6, then 8.',
    simpleExplain: 'Add 2 to 6. The next number is 8.',
    hint: 'Compare each number with the one before it.',
    steps: ['The numbers go up by 2.', 'Add 2 to 6.', 'The next number is 8.'],
    visual: {
      kind: 'sequence',
      items: [{ symbol: '2', label: 'two' }, { symbol: '4', label: 'four' }, { symbol: '6', label: 'six' }, { symbol: '?', label: 'next' }],
      alt: 'Number sequence 2, 4, 6, followed by a question mark.',
      caption: 'Each number increases by two.'
    }
  },
  {
    id: 'english-synonym',
    subject: 'English',
    topic: 'Word meaning',
    level: 'Starter',
    q: 'Which word means almost the same as “happy”?',
    options: ['Joyful', 'Tiny', 'Noisy', 'Cold'],
    answer: 'Joyful',
    explain: '“Joyful” and “happy” both describe feeling glad.',
    simpleExplain: 'Joyful means feeling happy.',
    hint: 'Choose the word that describes a glad feeling.',
    steps: ['Think about what happy means.', 'Look for a word about the same feeling.', 'Joyful means happy.'],
    optionImages: ['😊', '🐜', '🔔', '❄️'],
    visual: {
      kind: 'tokens',
      items: ['😊', '🌈', '⭐'],
      alt: 'A smiling face, rainbow, and star.',
      caption: 'These pictures can remind us of a joyful feeling.'
    }
  },
  {
    id: 'english-plural',
    subject: 'English',
    topic: 'Plural words',
    level: 'Starter',
    q: 'What is the plural form of “child”?',
    options: ['Children', 'Childs', 'Childes', 'Child'],
    answer: 'Children',
    explain: '“Children” is the plural form used when talking about more than one child.',
    simpleExplain: 'More than one child are children.',
    hint: 'This word changes instead of simply adding “s”.',
    steps: ['The question asks about more than one.', '“Child” has an irregular plural.', 'The plural form is “children”.'],
    optionImages: ['🧒🧒', '🧒', '📖', '1️⃣'],
    visual: {
      kind: 'tokens',
      items: ['🧒', '🧒', '🧒'],
      alt: 'Three children standing together.',
      caption: 'More than one child.'
    }
  },
  {
    id: 'english-inference',
    subject: 'English',
    topic: 'Reading clues',
    level: 'Growing',
    q: 'Mina saw dark clouds and took an umbrella. What is most likely happening?',
    options: ['It may rain', 'It is very sunny', 'It is snowing', 'It is bedtime'],
    answer: 'It may rain',
    explain: 'Dark clouds and an umbrella are clues that rain may be coming.',
    simpleExplain: 'Dark clouds can mean rain is coming.',
    hint: 'Use the clues in the sentence.',
    steps: ['Notice the dark clouds.', 'Notice Mina taking an umbrella.', 'These clues suggest it may rain.'],
    optionImages: ['🌧️', '☀️', '❄️', '🌙'],
    visual: {
      kind: 'sequence',
      items: [{ symbol: '☁️', label: 'dark clouds' }, { symbol: '☂️', label: 'umbrella' }, { symbol: '🌧️', label: 'rain may come' }],
      alt: 'Dark clouds, an umbrella, and rain.',
      caption: 'Use the picture clues to make a sensible guess.'
    }
  },
  {
    id: 'english-punctuation',
    subject: 'English',
    topic: 'Punctuation',
    level: 'Growing',
    q: 'Which mark belongs at the end of this question: “Where is the library”',
    options: ['.', '?', '!', ','],
    answer: '?',
    explain: 'A question mark goes at the end of a sentence that asks a question.',
    simpleExplain: 'Questions end with a question mark: ?',
    hint: 'The sentence asks where something is.',
    steps: ['Read the sentence aloud.', 'It asks for information.', 'Put a question mark at the end.'],
    optionImages: ['✏️', '❓', '❗', '➗'],
    visual: {
      kind: 'tokens',
      items: ['📍', '🏫', '❓'],
      alt: 'A location pin, a school building, and a question mark.',
      caption: 'The sentence is asking for a place.'
    }
  },
  {
    id: 'science-plants',
    subject: 'Science',
    topic: 'Plant growth',
    level: 'Starter',
    q: 'Which pair helps most plants grow?',
    options: ['Sunlight and water', 'Toys and books', 'Darkness and plastic', 'Music and stones'],
    answer: 'Sunlight and water',
    explain: 'Most plants need light and water to grow, along with air and suitable soil.',
    simpleExplain: 'Plants need light and water to grow.',
    hint: 'Think about what a plant gets from the sun and rain.',
    steps: ['Plants need light for making food.', 'Plants also need water.', 'Sunlight and water help plants grow.'],
    optionImages: ['☀️💧', '🧸📚', '🌑🧴', '🎵🪨'],
    visual: {
      kind: 'sequence',
      items: [{ symbol: '☀️', label: 'light' }, { symbol: '💧', label: 'water' }, { symbol: '🌱', label: 'growing plant' }],
      alt: 'Sunlight and water helping a small plant grow.',
      caption: 'Light and water support plant growth.'
    }
  },
  {
    id: 'science-freezing',
    subject: 'Science',
    topic: 'States of water',
    level: 'Starter',
    q: 'At what temperature in Celsius does pure water freeze?',
    options: ['0°C', '10°C', '50°C', '100°C'],
    answer: '0°C',
    explain: 'At standard air pressure, pure water freezes at 0 degrees Celsius.',
    simpleExplain: 'Water freezes at 0°C.',
    hint: 'This temperature is the same number as zero.',
    steps: ['Water changes from liquid to solid as it cools.', 'Think of the freezing point on a Celsius scale.', 'Pure water freezes at 0°C.'],
    optionImages: ['🧊', '🌤️', '🔥', '♨️'],
    visual: {
      kind: 'sequence',
      items: [{ symbol: '💧', label: 'liquid water' }, { symbol: '❄️', label: 'cold' }, { symbol: '🧊', label: 'ice' }],
      alt: 'Liquid water cooling and becoming ice.',
      caption: 'Cooling can change liquid water into solid ice.'
    }
  },
  {
    id: 'science-magnet',
    subject: 'Science',
    topic: 'Magnets',
    level: 'Growing',
    q: 'Which material is attracted to a common magnet?',
    options: ['Iron', 'Paper', 'Wood', 'Glass'],
    answer: 'Iron',
    explain: 'Iron is a magnetic material. Paper, wood, and glass are not attracted to a common magnet.',
    simpleExplain: 'A magnet can attract iron.',
    hint: 'Look for the metal used in many steel objects.',
    steps: ['A magnet attracts some metals.', 'Iron is one magnetic metal.', 'The answer is iron.'],
    optionImages: ['🧲', '📄', '🪵', '🥛'],
    visual: {
      kind: 'sequence',
      items: [{ symbol: '🧲', label: 'magnet' }, { symbol: '➜', label: 'pulls' }, { symbol: '🔩', label: 'iron object' }],
      alt: 'A magnet attracting an iron object.',
      caption: 'A magnet can pull some iron objects.'
    }
  },
  {
    id: 'science-day-night',
    subject: 'Science',
    topic: 'Earth and space',
    level: 'Growing',
    q: 'What causes day and night on Earth?',
    options: ['Earth rotating', 'The Moon changing size', 'The Sun orbiting Earth', 'Clouds moving'],
    answer: 'Earth rotating',
    explain: 'Earth spins on its axis. Places facing the Sun have day; places turned away have night.',
    simpleExplain: 'Earth spins. The side facing the Sun has daytime.',
    hint: 'Think about Earth turning like a slowly spinning ball.',
    steps: ['Earth is a sphere that spins.', 'One side faces the Sun at a time.', 'This rotation causes day and night.'],
    optionImages: ['🌍', '🌙', '☀️', '☁️'],
    visual: {
      kind: 'sequence',
      items: [{ symbol: '☀️', label: 'Sun' }, { symbol: '🌍', label: 'Earth turning' }, { symbol: '🌗', label: 'day and night' }],
      alt: 'The Sun shining on one side of a turning Earth.',
      caption: 'Earth turns as it travels through space.'
    }
  },
  {
    id: 'social-north',
    subject: 'Social Studies',
    topic: 'Maps and directions',
    level: 'Starter',
    q: 'Which direction is usually at the top of a map?',
    options: ['North', 'South', 'East', 'West'],
    answer: 'North',
    explain: 'Many maps are drawn with north at the top, though a compass or map key can show orientation.',
    simpleExplain: 'On many maps, north is at the top.',
    hint: 'A compass helps people find this direction.',
    steps: ['Look for the compass symbol or map key.', 'Many maps place north at the top.', 'The answer is north.'],
    optionImages: ['⬆️', '⬇️', '➡️', '⬅️'],
    visual: {
      kind: 'compass',
      items: [{ symbol: '⬆️', label: 'N' }, { symbol: '➡️', label: 'E' }, { symbol: '⬇️', label: 'S' }, { symbol: '⬅️', label: 'W' }],
      alt: 'A compass showing north, east, south, and west.',
      caption: 'Use a compass rose to find directions.'
    }
  },
  {
    id: 'social-library',
    subject: 'Social Studies',
    topic: 'Community places',
    level: 'Starter',
    q: 'Where can people borrow books and use a quiet study space?',
    options: ['Library', 'Airport runway', 'Fire station garage', 'Sports field'],
    answer: 'Library',
    explain: 'A library lends books and often provides places to read or study.',
    simpleExplain: 'A library is a place to borrow books.',
    hint: 'Think of a public place with shelves of books.',
    steps: ['People visit community places for different reasons.', 'Look for the place connected to books.', 'The answer is a library.'],
    optionImages: ['📚', '✈️', '🚒', '⚽'],
    visual: {
      kind: 'tokens',
      items: ['🏘️', '📚', '🤝'],
      alt: 'A neighborhood, books, and people helping one another.',
      caption: 'Libraries are one kind of community resource.'
    }
  },
  {
    id: 'social-globe',
    subject: 'Social Studies',
    topic: 'The world around us',
    level: 'Growing',
    q: 'What does a globe model?',
    options: ['Earth', 'The Moon only', 'A single country', 'The ocean only'],
    answer: 'Earth',
    explain: 'A globe is a small round model of Earth, including its land and oceans.',
    simpleExplain: 'A globe is a model of Earth.',
    hint: 'It is the round planet where we live.',
    steps: ['A globe is round like a planet.', 'It shows land and water around the world.', 'A globe models Earth.'],
    optionImages: ['🌍', '🌙', '🏳️', '🌊'],
    visual: {
      kind: 'tokens',
      items: ['🌎', '🗺️', '🌊'],
      alt: 'A globe, a map, and an ocean.',
      caption: 'A globe shows a model of our planet.'
    }
  },
  {
    id: 'social-recycle',
    subject: 'Social Studies',
    topic: 'Caring for shared places',
    level: 'Growing',
    q: 'Why do communities recycle materials?',
    options: ['To reduce waste', 'To make more litter', 'To waste clean water', 'To block sidewalks'],
    answer: 'To reduce waste',
    explain: 'Recycling can reduce the amount of waste and help materials be used again.',
    simpleExplain: 'Recycling helps use some materials again and reduces waste.',
    hint: 'Think about what happens to a bottle or can after it is recycled.',
    steps: ['Some materials can be collected and processed again.', 'Using them again can reduce waste.', 'Recycling helps reduce waste.'],
    optionImages: ['♻️', '🗑️', '💧', '🚧'],
    visual: {
      kind: 'sequence',
      items: [{ symbol: '🥫', label: 'used can' }, { symbol: '♻️', label: 'recycling' }, { symbol: '🧰', label: 'material used again' }],
      alt: 'A can going through recycling and becoming useful material again.',
      caption: 'Some materials can be used again after recycling.'
    }
  }
]

export const learningVideos = [
  {
    subject: 'Mathematics',
    title: 'Math video lessons',
    description: 'Short lessons and worked examples across math topics.',
    url: 'https://www.khanacademy.org/math'
  },
  {
    subject: 'English',
    title: 'Grammar and language',
    description: 'Video lessons for grammar, reading, and language skills.',
    url: 'https://www.khanacademy.org/humanities/grammar'
  },
  {
    subject: 'Science',
    title: 'Science video lessons',
    description: 'Explore biology, chemistry, physics, and Earth science.',
    url: 'https://www.khanacademy.org/science'
  },
  {
    subject: 'Social Studies',
    title: 'History and humanities',
    description: 'Video lessons about people, places, history, and communities.',
    url: 'https://www.khanacademy.org/humanities'
  }
]

export function getPracticeQuestions(subject, difficulty) {
  const subjectQuestions = questionBank.filter((question) => question.subject === subject)
  if (difficulty === 'supported') return subjectQuestions
  if (difficulty === 'next_step') {
    const growing = subjectQuestions.filter((question) => question.level === 'Growing')
    if (growing.length) return growing
  }
  const starter = subjectQuestions.filter((question) => question.level === 'Starter')
  return starter.length ? starter : subjectQuestions
}
