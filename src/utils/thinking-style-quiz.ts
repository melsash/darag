// Thinking style quiz logic for Dara ID system

interface ThinkingStyleQuestion {
  id: number;
  text: string;
  answers: string[];
  points: Record<string, number>;
}

export interface ThinkingStyleResult {
  creative: number;
  analytical: number;
  practical: number;
  philosophical: number;
  dominantStyle: 'creative' | 'analytical' | 'practical' | 'philosophical';
  avatarType: 'creative-dreamer' | 'logical-explorer' | 'practical-experimenter' | 'philosopher-thinker';
}

export type AvatarType = 'creative-dreamer' | 'logical-explorer' | 'practical-experimenter' | 'philosopher-thinker';

// Thinking style questions (13 questions)
export const THINKING_STYLE_QUESTIONS: ThinkingStyleQuestion[] = [
  {
    id: 1,
    text: "Когда вы сталкиваетесь с новой проблемой, вы:",
    answers: [
      "Ищете творческие и нестандартные решения",
      "Анализируете проблему логически и систематично",
      "Пробуете практические решения на основе опыта",
      "Размышляете о глубинных причинах проблемы"
    ],
    points: {
      creative: 3, analytical: 0, practical: 1, philosophical: 2
    }
  },
  {
    id: 2,
    text: "В группе проектов вы предпочитаете:",
    answers: [
      "Генерировать новые идеи и концепции",
      "Планировать и организовывать работу",
      "Воплощать идеи в жизнь",
      "Обсуждать значение и цели проекта"
    ],
    points: {
      creative: 3, analytical: 2, practical: 1, philosophical: 0
    }
  },
  {
    id: 3,
    text: "Когда вы изучаете что-то новое, вы:",
    answers: [
      "Ищете связи с другими областями знания",
      "Разбираете материал по частям и анализируете",
      "Сразу пробуете применить на практике",
      "Думаете о том, как это влияет на понимание мира"
    ],
    points: {
      creative: 2, analytical: 3, practical: 1, philosophical: 0
    }
  },
  {
    id: 4,
    text: "В свободное время вы предпочитаете:",
    answers: [
      "Заниматься творчеством (рисование, музыка, письмо)",
      "Решать головоломки или играть в стратегические игры",
      "Мастерить что-то своими руками",
      "Читать философские или научные книги"
    ],
    points: {
      creative: 3, analytical: 1, practical: 2, philosophical: 0
    }
  },
  {
    id: 5,
    text: "При принятии важных решений вы:",
    answers: [
      "Полагаетесь на интуицию и вдохновение",
      "Собираете и анализируете всю доступную информацию",
      "Опираетесь на личный опыт и здравый смысл",
      "Рассматриваете моральные и этические аспекты"
    ],
    points: {
      creative: 3, analytical: 2, practical: 1, philosophical: 0
    }
  },
  {
    id: 6,
    text: "Ваш идеальный способ изучения материала:",
    answers: [
      "Создавать ментальные карты и визуальные схемы",
      "Делать подробные конспекты и схемы",
      "Практиковаться и экспериментировать",
      "Обсуждать и размышлять о смысле"
    ],
    points: {
      creative: 3, analytical: 2, practical: 1, philosophical: 0
    }
  },
  {
    id: 7,
    text: "Когда вы объясняете что-то другим, вы:",
    answers: [
      "Используете метафоры и аналогии",
      "Представляете логическую последовательность фактов",
      "Показываете на конкретных примерах",
      "Объясняете глубинный смысл и контекст"
    ],
    points: {
      creative: 3, analytical: 2, practical: 1, philosophical: 0
    }
  },
  {
    id: 8,
    text: "В конфликтных ситуациях вы:",
    answers: [
      "Ищете творческие компромиссы",
      "Анализируете причины конфликта",
      "Предлагаете практические решения",
      "Пытаетесь понять глубинные мотивы сторон"
    ],
    points: {
      creative: 3, analytical: 2, practical: 1, philosophical: 0
    }
  },
  {
    id: 9,
    text: "Ваш подход к планированию:",
    answers: [
      "Предпочитаете гибкость и спонтанность",
      "Составляете детальные планы и следуете им",
      "Планируете основные шаги, детали решаете по ходу",
      "Размышляете о долгосрочных целях и смысле"
    ],
    points: {
      creative: 3, analytical: 1, practical: 2, philosophical: 0
    }
  },
  {
    id: 10,
    text: "При выборе хобби вы предпочитаете:",
    answers: [
      "Искусство, дизайн, творческие проекты",
      "Программирование, математику, науку",
      "Спорт, ремесла, практические навыки",
      "Чтение, медитацию, самопознание"
    ],
    points: {
      creative: 3, analytical: 1, practical: 2, philosophical: 0
    }
  },
  {
    id: 11,
    text: "Ваша реакция на критику:",
    answers: [
      "Ищете в ней вдохновение для новых идей",
      "Анализируете обоснованность замечаний",
      "Сразу думаете, как исправить недостатки",
      "Размышляете о том, что это говорит о ваших ценностях"
    ],
    points: {
      creative: 3, analytical: 2, practical: 1, philosophical: 0
    }
  },
  {
    id: 12,
    text: "При работе в команде вы:",
    answers: [
      "Предлагаете оригинальные идеи и решения",
      "Координируете и структурируете работу",
      "Берете на себя выполнение конкретных задач",
      "Помогаете команде понять цели и ценности"
    ],
    points: {
      creative: 3, analytical: 2, practical: 1, philosophical: 0
    }
  },
  {
    id: 13,
    text: "Ваш взгляд на будущее:",
    answers: [
      "Полно возможностей для творчества и инноваций",
      "Можно предсказать и спланировать с помощью анализа",
      "Зависит от практических действий в настоящем",
      "Является продолжением поиска смысла и мудрости"
    ],
    points: {
      creative: 3, analytical: 2, practical: 1, philosophical: 0
    }
  }
];

/**
 * Calculates thinking style based on quiz answers
 * @param answers - Array of answer indices (0-3 for each question)
 * @returns Thinking style result with scores and dominant style
 */
export function calculateThinkingStyle(answers: number[]): ThinkingStyleResult {
  const scores = {
    creative: 0,
    analytical: 0,
    practical: 0,
    philosophical: 0
  };

  // Calculate scores based on answers
  answers.forEach((answerIndex, questionIndex) => {
    if (questionIndex < THINKING_STYLE_QUESTIONS.length && answerIndex >= 0 && answerIndex < 4) {
      const question = THINKING_STYLE_QUESTIONS[questionIndex];
      const pointsForAnswer = question.points;
      
      // Each answer corresponds to a specific thinking style
      if (answerIndex === 0) {
        scores.creative += pointsForAnswer.creative;
      } else if (answerIndex === 1) {
        scores.analytical += pointsForAnswer.analytical;
      } else if (answerIndex === 2) {
        scores.practical += pointsForAnswer.practical;
      } else if (answerIndex === 3) {
        scores.philosophical += pointsForAnswer.philosophical;
      }
    }
  });

  // Determine dominant style
  const maxScore = Math.max(scores.creative, scores.analytical, scores.practical, scores.philosophical);
  let dominantStyle: 'creative' | 'analytical' | 'practical' | 'philosophical';
  let avatarType: AvatarType;

  if (scores.creative === maxScore) {
    dominantStyle = 'creative';
    avatarType = 'creative-dreamer';
  } else if (scores.analytical === maxScore) {
    dominantStyle = 'analytical';
    avatarType = 'logical-explorer';
  } else if (scores.practical === maxScore) {
    dominantStyle = 'practical';
    avatarType = 'practical-experimenter';
  } else {
    dominantStyle = 'philosophical';
    avatarType = 'philosopher-thinker';
  }

  return {
    creative: scores.creative,
    analytical: scores.analytical,
    practical: scores.practical,
    philosophical: scores.philosophical,
    dominantStyle,
    avatarType
  };
}

/**
 * Generates Dara ID from phone number (removes non-digits)
 * @param phoneNumber - Phone number input
 * @returns Normalized Dara ID
 */
export function generateDaraId(phoneNumber: string): string {
  return phoneNumber.replace(/\D/g, '');
}

/**
 * Formats phone number for display
 * @param phoneNumber - Raw phone number
 * @returns Formatted phone number
 */
export function formatPhoneNumber(phoneNumber: string): string {
  const cleaned = phoneNumber.replace(/\D/g, '');
  
  if (cleaned.length === 11 && cleaned.startsWith('7')) {
    const countryCode = cleaned.substring(0, 1);
    const areaCode = cleaned.substring(1, 4);
    const firstPart = cleaned.substring(4, 7);
    const secondPart = cleaned.substring(7, 9);
    const thirdPart = cleaned.substring(9, 11);
    
    return `+${countryCode} (${areaCode}) ${firstPart}-${secondPart}-${thirdPart}`;
  }
  
  return phoneNumber;
}

/**
 * Validates phone number format
 * @param phoneNumber - Phone number to validate
 * @returns True if valid format
 */
export function validatePhoneNumber(phoneNumber: string): boolean {
  const cleaned = phoneNumber.replace(/\D/g, '');
  return cleaned.length === 10 || (cleaned.length === 11 && cleaned.startsWith('7'));
}

/**
 * Gets avatar information based on avatar type
 * @param avatarType - Type of avatar
 * @returns Avatar information with emoji, name, and description
 */
export function getAvatarInfo(avatarType: AvatarType) {
  const avatarMap = {
    'creative-dreamer': {
      emoji: '🎨',
      name: 'Креативный мечтатель',
      description: 'Творческий и вдохновенный, видит мир через призму искусства и воображения',
      color: 'text-purple-600'
    },
    'logical-explorer': {
      emoji: '🔬',
      name: 'Логический исследователь',
      description: 'Аналитичный и систематичный, ищет закономерности и логические связи',
      color: 'text-blue-600'
    },
    'practical-experimenter': {
      emoji: '🔧',
      name: 'Практик-экспериментатор',
      description: 'Практичный и деятельный, предпочитает учиться через опыт и эксперименты',
      color: 'text-green-600'
    },
    'philosopher-thinker': {
      emoji: '🤔',
      name: 'Философ-мыслитель',
      description: 'Глубокий и размышляющий, ищет смысл и понимание сути вещей',
      color: 'text-orange-600'
    }
  };

  return avatarMap[avatarType] || avatarMap['logical-explorer'];
}