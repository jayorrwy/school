export type Category = 'Multiplication' | 'Division' | 'Inverse Operations' | 'Fractions' | 'Time' | 'Quick Reasoning';
export type Difficulty = 'support' | 'core' | 'challenge';

export interface Question {
  id: string;
  text: string;
  type: 'text' | 'mcq';
  options?: string[];
  answer: string;
  category: Category;
}

const randomInt = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
const randomChoice = <T>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

function generateMultiplication(difficulty: Difficulty): Question {
  let a, b;
  if (difficulty === 'support') {
    a = randomInt(1, 10);
    b = randomChoice([2, 5, 10]);
  } else if (difficulty === 'core') {
    a = randomInt(1, 12);
    b = randomChoice([3, 4, 6, 8]);
  } else {
    a = randomInt(6, 12);
    b = randomInt(6, 12);
  }
  
  return {
    id: Math.random().toString(36).substring(7),
    text: `${a} × ${b} = ?`,
    type: 'text',
    answer: (a * b).toString(),
    category: 'Multiplication'
  };
}

function generateDivision(difficulty: Difficulty): Question {
  let a, b, c;
  if (difficulty === 'support') {
    b = randomChoice([2, 5, 10]);
    c = randomInt(1, 10);
    a = b * c;
  } else if (difficulty === 'core') {
    b = randomChoice([3, 4, 6, 8]);
    c = randomInt(1, 12);
    a = b * c;
  } else {
    b = randomInt(6, 12);
    c = randomInt(6, 12);
    a = b * c;
  }

  return {
    id: Math.random().toString(36).substring(7),
    text: `${a} ÷ ${b} = ?`,
    type: 'text',
    answer: c.toString(),
    category: 'Division'
  };
}

function generateFractions(difficulty: Difficulty): Question {
  if (difficulty === 'support') {
    const val = randomInt(1, 10) * 2;
    const frac = randomChoice(['1/2', '1/4']);
    const isHalf = frac === '1/2';
    const num = isHalf ? val : val * 2;
    const ans = isHalf ? num / 2 : num / 4;
    return {
      id: Math.random().toString(36).substring(7),
      text: `What is ${frac} of ${num}?`,
      type: 'text',
      answer: ans.toString(),
      category: 'Fractions'
    };
  } else if (difficulty === 'core') {
    const denom = randomChoice([3, 4, 5, 10]);
    const multiplier = randomInt(2, 9);
    const num = denom * multiplier;
    return {
      id: Math.random().toString(36).substring(7),
      text: `What is 1/${denom} of ${num}?`,
      type: 'text',
      answer: multiplier.toString(),
      category: 'Fractions'
    };
  } else {
    const denom1 = randomChoice([2, 3, 4, 5]);
    const mult = randomInt(2, 4);
    const denom2 = denom1 * mult;
    const num1 = randomInt(1, denom1 - 1);
    const num2 = num1 * mult;
    
    return {
      id: Math.random().toString(36).substring(7),
      text: `${num1}/${denom1} is equal to ?/${denom2}`,
      type: 'text',
      answer: num2.toString(),
      category: 'Fractions'
    };
  }
}

function generateTime(difficulty: Difficulty): Question {
  if (difficulty === 'support') {
    const hour = randomInt(1, 11);
    return {
      id: Math.random().toString(36).substring(7),
      text: `What is 1 hour after ${hour}:00?`,
      type: 'mcq',
      options: [`${hour + 1}:00`, `${hour}:30`, `${hour + 2}:00`, `${hour}:01`],
      answer: `${hour + 1}:00`,
      category: 'Time'
    };
  } else if (difficulty === 'core') {
    const hour = randomInt(1, 11);
    const mins = randomChoice(['15', '30', '45']);
    const add = 15;
    
    let nextHour = hour;
    let nextMins = parseInt(mins) + add;
    if (nextMins >= 60) {
      nextHour++;
      nextMins -= 60;
    }
    const formattedMins = nextMins === 0 ? '00' : nextMins.toString();
    const ans = `${nextHour}:${formattedMins}`;
    
    return {
      id: Math.random().toString(36).substring(7),
      text: `15 mins after ${hour}:${mins} is...`,
      type: 'mcq',
      options: [ans, `${hour}:${parseInt(mins)+5}`, `${nextHour+1}:00`, `${hour}:00`],
      answer: ans,
      category: 'Time'
    };
  } else {
    const h1 = randomInt(1, 9);
    const duration = randomChoice([45, 90, 120]);
    let endH = h1 + Math.floor(duration / 60);
    let endM = duration % 60;
    const ans = `${endH}:${endM === 0 ? '00' : endM}`;
    
    return {
      id: Math.random().toString(36).substring(7),
      text: `A movie starts at ${h1}:00 and lasts ${duration} minutes. When does it end?`,
      type: 'mcq',
      options: [ans, `${endH+1}:00`, `${h1}:${duration}`, `${endH}:30`],
      answer: ans,
      category: 'Time'
    };
  }
}

function generateReasoning(difficulty: Difficulty): Question {
  const ops = ['+', '-'];
  const op = randomChoice(ops);
  let a, b, c;

  if (difficulty === 'support') {
    a = randomInt(5, 20);
    b = randomInt(1, 9);
    c = op === '+' ? a + b : a - b;
    return {
      id: Math.random().toString(36).substring(7),
      text: `${a} ${op} ? = ${c}`,
      type: 'text',
      answer: b.toString(),
      category: 'Quick Reasoning'
    };
  } else if (difficulty === 'core') {
    a = randomInt(20, 100);
    b = randomInt(10, 50);
    c = op === '+' ? a + b : a - b;
    return {
      id: Math.random().toString(36).substring(7),
      text: `? ${op} ${b} = ${c}`,
      type: 'text',
      answer: a.toString(),
      category: 'Quick Reasoning'
    };
  } else {
    // Challenge: mixed 
    a = randomInt(5, 12);
    b = randomInt(3, 9);
    const target = a * b;
    const offset = randomInt(2, 10);
    return {
      id: Math.random().toString(36).substring(7),
      text: `(${a} × ${b}) + ? = ${target + offset}`,
      type: 'text',
      answer: offset.toString(),
      category: 'Quick Reasoning'
    };
  }
}

export function generateQuestions(categories: Category[], difficulty: Difficulty, count: number = 10): Question[] {
  const questions: Question[] = [];
  
  // Safe fallback if empty
  const cats = categories.length > 0 ? categories : ['Multiplication'];
  
  for (let i = 0; i < count; i++) {
    const cat = randomChoice(cats);
    switch (cat) {
      case 'Multiplication':
      case 'Inverse Operations':
        questions.push(generateMultiplication(difficulty));
        break;
      case 'Division':
        questions.push(generateDivision(difficulty));
        break;
      case 'Fractions':
        questions.push(generateFractions(difficulty));
        break;
      case 'Time':
        questions.push(generateTime(difficulty));
        break;
      case 'Quick Reasoning':
        questions.push(generateReasoning(difficulty));
        break;
      default:
        questions.push(generateMultiplication(difficulty));
    }
  }
  
  // Scramble options if it's an MCQ
  return questions.map(q => {
    if (q.type === 'mcq' && q.options) {
      q.options = q.options.sort(() => Math.random() - 0.5);
    }
    return q;
  });
}
