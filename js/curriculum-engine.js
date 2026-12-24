/**
 * Curriculum-aligned adaptive Maths question engine for UK Key Stage 1 (Years 1–2)
 * and Key Stage 2 (Years 3–6), aligned with the DfE National Curriculum in England
 * (Ref: DFE-00180-2013, OGL v3.0).
 * Includes rich inline SVG diagrams (analogue clocks, fraction bars/pies, coordinate grids, shapes)
 * and a dedicated Lightning Round (MTC Times Tables) generator.
 */

export const CURRICULUM_DOMAINS = {
  ks1: [
    {
      id: 'place_value',
      name: 'Star Archery',
      eventType: 'archery',
      unit: 'pts',
      topic: 'Number & Place Value',
      icon: '🎯',
      rival: { name: 'Pip the Sprite', type: 'imp', color: '#6366f1' }
    },
    {
      id: 'add_sub',
      name: 'Javelin Throw',
      eventType: 'javelin',
      unit: 'm',
      topic: 'Addition & Subtraction',
      icon: '🏹',
      rival: { name: 'Turbo Snail', type: 'slime', color: '#10b981' }
    },
    {
      id: 'mult_div',
      name: 'High Jump',
      eventType: 'jump',
      unit: 'm',
      topic: 'Multiplication & Division',
      icon: '🤸',
      rival: { name: 'Spring Hopper', type: 'goblin', color: '#f59e0b' }
    },
    {
      id: 'fractions',
      name: 'Fraction Hurdles',
      eventType: 'hurdles',
      unit: 'm',
      topic: 'Fractions',
      icon: '🦘',
      rival: { name: 'Crystal Hare', type: 'golem', color: '#ec4899' }
    },
    {
      id: 'measure_shape',
      name: 'Shape Sprint',
      eventType: 'sprint',
      unit: 'm',
      topic: 'Shapes, Time & Money',
      icon: '🏃',
      rival: { name: 'Clockwork Owl', type: 'dragon', color: '#0ea5e9' }
    }
  ],
  ks2: [
    {
      id: 'place_value',
      name: 'Star Archery',
      eventType: 'archery',
      unit: 'pts',
      topic: 'Number & Place Value',
      icon: '🎯',
      rival: { name: 'Rune Archer', type: 'golem', color: '#6366f1' }
    },
    {
      id: 'operations',
      name: 'Javelin Throw',
      eventType: 'javelin',
      unit: 'm',
      topic: 'Four Operations',
      icon: '🏹',
      rival: { name: 'Sky Wyrm', type: 'dragon', color: '#ef4444' }
    },
    {
      id: 'fdp',
      name: 'Fraction Hurdles',
      eventType: 'hurdles',
      unit: 'm',
      topic: 'Fractions, Decimals & %',
      icon: '🦘',
      rival: { name: 'Briar Dasher', type: 'goblin', color: '#10b981' }
    },
    {
      id: 'ratio_algebra',
      name: 'Arcane High Jump',
      eventType: 'jump',
      unit: 'm',
      topic: 'Ratio & Algebra',
      icon: '🤸',
      rival: { name: 'Star Sprinter', type: 'imp', color: '#8b5cf6' }
    },
    {
      id: 'geo_measure',
      name: 'Shape Sprint',
      eventType: 'sprint',
      unit: 'm',
      topic: 'Geometry & Measure',
      icon: '🏃',
      rival: { name: 'Prism Runner', type: 'slime', color: '#0ea5e9' }
    }
  ]
};

export const TIER_LABELS = {
  ks1: {
    1: 'Year 1 Apprentice',
    2: 'Year 1 Explorer',
    3: 'Year 2 Adventurer',
    4: 'Year 2 Champion'
  },
  ks2: {
    1: 'Year 3 Squire',
    2: 'Year 4 Knight',
    3: 'Year 5 Sage',
    4: 'Year 6 Archmage'
  }
};

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function makeNumericChoices(correct, offsets = [-3, -2, -1, 1, 2, 3, 5, -5, 10, -10], allowNegative = false) {
  const set = new Set([correct]);
  const shuffledOffsets = shuffle(offsets);
  for (const off of shuffledOffsets) {
    if (set.size >= 4) break;
    const candidate = correct + off;
    if (!allowNegative && candidate < 0) continue;
    if (candidate !== correct) set.add(candidate);
  }
  let fallback = 1;
  while (set.size < 4) {
    const cand = correct + fallback;
    if (!set.has(cand)) set.add(cand);
    fallback++;
  }
  return shuffle([...set].map(String));
}

function makeUniqueChoices(correct, candidates) {
  const set = new Set([correct]);
  for (const c of candidates) {
    if (set.size >= 4) break;
    if (c && c !== correct) set.add(c);
  }
  return shuffle([...set]);
}

function gcd(a, b) {
  return b === 0 ? a : gcd(b, a % b);
}

function toRoman(num) {
  const map = [
    [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'],
    [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'],
    [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']
  ];
  let n = num;
  let out = '';
  for (const [val, sym] of map) {
    while (n >= val) {
      out += sym;
      n -= val;
    }
  }
  return out;
}

/* ============================================================================
 * VISUAL SVG DIAGRAM HELPERS (Clocks, Fraction Bars, Coordinate Grids, Angles)
 * ========================================================================== */

function svgClock(hour, minute) {
  const minAngle = minute * 6;
  const hourAngle = ((hour % 12) + minute / 60) * 30;
  let ticks = '';
  let nums = '';
  for (let i = 1; i <= 12; i++) {
    const rad = ((i * 30) - 90) * (Math.PI / 180);
    const nx = 75 + Math.cos(rad) * 48;
    const ny = 75 + Math.sin(rad) * 48 + 4;
    nums += `<text x="${nx.toFixed(1)}" y="${ny.toFixed(1)}" text-anchor="middle" font-size="11" font-weight="800" fill="#1e293b">${i}</text>`;
    const tx1 = 75 + Math.cos(rad) * 58;
    const ty1 = 75 + Math.sin(rad) * 58;
    const tx2 = 75 + Math.cos(rad) * 63;
    const ty2 = 75 + Math.sin(rad) * 63;
    ticks += `<line x1="${tx1.toFixed(1)}" y1="${ty1.toFixed(1)}" x2="${tx2.toFixed(1)}" y2="${ty2.toFixed(1)}" stroke="#64748b" stroke-width="2"/>`;
  }
  return `
    <svg viewBox="0 0 150 150" width="136" height="136" class="diagram-svg" aria-label="Analogue clock">
      <circle cx="75" cy="75" r="68" fill="#fefce8" stroke="#f59e0b" stroke-width="5"/>
      ${ticks}
      ${nums}
      <!-- Hour hand -->
      <line x1="75" y1="75" x2="75" y2="42" stroke="#1e293b" stroke-width="5" stroke-linecap="round" transform="rotate(${hourAngle} 75 75)"/>
      <!-- Minute hand -->
      <line x1="75" y1="75" x2="75" y2="26" stroke="#ef4444" stroke-width="3.2" stroke-linecap="round" transform="rotate(${minAngle} 75 75)"/>
      <circle cx="75" cy="75" r="4.5" fill="#1e293b"/>
    </svg>
  `;
}

function svgFractionBar(shaded, total, color = '#10b981') {
  const width = 240;
  const segW = width / total;
  let rects = '';
  for (let i = 0; i < total; i++) {
    const fill = i < shaded ? color : '#334155';
    rects += `<rect x="${10 + i * segW}" y="12" width="${segW}" height="42" fill="${fill}" stroke="#f8fafc" stroke-width="2"/>`;
  }
  return `
    <svg viewBox="0 0 260 66" width="240" height="62" class="diagram-svg" aria-label="Fraction bar showing ${shaded} out of ${total} shaded">
      ${rects}
    </svg>
  `;
}

function svgCoordinateGrid(px, py) {
  // First quadrant 0..5 grid
  const step = 28;
  const ox = 32;
  const oy = 166;
  let lines = '';
  let labels = '';
  for (let i = 0; i <= 5; i++) {
    const x = ox + i * step;
    const y = oy - i * step;
    lines += `<line x1="${x}" y1="${oy}" x2="${x}" y2="${oy - 5 * step}" stroke="rgba(148,163,184,0.35)" stroke-width="1.2"/>`;
    lines += `<line x1="${ox}" y1="${y}" x2="${ox + 5 * step}" y2="${y}" stroke="rgba(148,163,184,0.35)" stroke-width="1.2"/>`;
    labels += `<text x="${x}" y="${oy + 15}" text-anchor="middle" font-size="11" font-weight="700" fill="#cbd5e1">${i}</text>`;
    if (i > 0) {
      labels += `<text x="${ox - 12}" y="${y + 4}" text-anchor="middle" font-size="11" font-weight="700" fill="#cbd5e1">${i}</text>`;
    }
  }
  const dotX = ox + px * step;
  const dotY = oy - py * step;
  return `
    <svg viewBox="0 0 195 190" width="175" height="170" class="diagram-svg" aria-label="Coordinate grid">
      ${lines}
      <line x1="${ox}" y1="${oy}" x2="${ox + 5 * step + 6}" y2="${oy}" stroke="#f8fafc" stroke-width="2.5"/>
      <line x1="${ox}" y1="${oy}" x2="${ox}" y2="${oy - 5 * step - 6}" stroke="#f8fafc" stroke-width="2.5"/>
      ${labels}
      <text x="${ox + 5 * step + 12}" y="${oy + 4}" font-size="11" font-weight="800" fill="#fde047">x</text>
      <text x="${ox - 4}" y="${oy - 5 * step - 10}" font-size="11" font-weight="800" fill="#fde047">y</text>
      <circle cx="${dotX}" cy="${dotY}" r="7" fill="#fbbf24" stroke="#fff" stroke-width="2.5"/>
    </svg>
  `;
}

function svgStraightLineAngle(givenDeg) {
  const rad = (180 - givenDeg) * (Math.PI / 180);
  const rx = 120 + Math.cos(rad) * 76;
  const ry = 100 - Math.sin(rad) * 76;
  return `
    <svg viewBox="0 0 240 120" width="220" height="110" class="diagram-svg" aria-label="Angles on a straight line">
      <line x1="20" y1="100" x2="220" y2="100" stroke="#f8fafc" stroke-width="3.5" stroke-linecap="round"/>
      <line x1="120" y1="100" x2="${rx.toFixed(1)}" y2="${ry.toFixed(1)}" stroke="#fbbf24" stroke-width="3.5" stroke-linecap="round"/>
      <circle cx="120" cy="100" r="4" fill="#fbbf24"/>
      <text x="64" y="84" font-size="14" font-weight="900" fill="#38bdf8">${givenDeg}°</text>
      <text x="154" y="84" font-size="15" font-weight="900" fill="#fde047">?</text>
    </svg>
  `;
}

/* ============================================================================
 * KEY STAGE 1 GENERATORS (Years 1 & 2)
 * ========================================================================== */

function generateKS1PlaceValue(tier) {
  if (tier === 1) {
    const type = randInt(1, 3);
    if (type === 1) {
      const n = randInt(5, 39);
      const isMore = Math.random() < 0.5;
      const ans = isMore ? n + 1 : n - 1;
      return {
        prompt: `What is 1 ${isMore ? 'more' : 'less'} than ${n}?`,
        choices: makeNumericChoices(ans, [-2, -1, 1, 2, 10, -10]),
        answer: String(ans),
        yearLabel: 'Year 1',
        explanation: `Start at ${n} on a number line and take 1 step ${isMore ? 'forward' : 'backward'}: ${n} ${isMore ? '+' : '−'} 1 = ${ans}.`
      };
    }
    if (type === 2) {
      const step = pick([2, 5, 10]);
      const startMult = randInt(1, 4);
      const seq = [0, 1, 2, 3].map(i => (startMult + i) * step);
      const ans = (startMult + 4) * step;
      return {
        prompt: `Count in ${step}s. What number comes next?\n${seq.join(', ')}, ___`,
        choices: makeNumericChoices(ans, [-step, step, 1, -1, 2, -2]),
        answer: String(ans),
        yearLabel: 'Year 1',
        explanation: `Each number goes up by ${step}. Add ${step} to ${seq[3]}: ${seq[3]} + ${step} = ${ans}.`
      };
    }
    const words = [
      [11, 'eleven'], [12, 'twelve'], [13, 'thirteen'], [14, 'fourteen'],
      [15, 'fifteen'], [16, 'sixteen'], [17, 'seventeen'], [18, 'eighteen'], [19, 'nineteen'], [20, 'twenty']
    ];
    const [num, word] = pick(words);
    return {
      prompt: `Which numeral matches the word "${word}"?`,
      choices: makeNumericChoices(num, [-2, -1, 1, 2, 10, -10]),
      answer: String(num),
      yearLabel: 'Year 1',
      explanation: `The word "${word}" is written as the numeral ${num}.`
    };
  }

  if (tier === 2) {
    const tens = randInt(2, 8);
    let ones = randInt(1, 9);
    while (ones === tens) ones = randInt(1, 9);
    const num = tens * 10 + ones;
    if (Math.random() < 0.5) {
      const ans = tens * 10;
      return {
        prompt: `In the number ${num}, what is the value of the digit ${tens}?`,
        choices: makeUniqueChoices(String(ans), [String(tens), String(ones), String(ones * 10), String(num)]),
        answer: String(ans),
        yearLabel: 'Year 1–2',
        explanation: `${num} has ${tens} tens and ${ones} ones. So the digit ${tens} is worth ${tens} × 10 = ${ans}.`
      };
    }
    const step = pick([2, 5, 10]);
    const start = randInt(2, 6) * step;
    const missingIdx = randInt(1, 2);
    const seq = [0, 1, 2, 3].map(i => start + i * step);
    const ans = seq[missingIdx];
    const display = seq.map((v, i) => (i === missingIdx ? '___' : v)).join(', ');
    return {
      prompt: `Find the missing number in this sequence:\n${display}`,
      choices: makeNumericChoices(ans, [-step, step, 1, -1, 2]),
      answer: String(ans),
      yearLabel: 'Year 1–2',
      explanation: `The pattern counts up in ${step}s. ${seq[missingIdx - 1]} + ${step} = ${ans}.`
    };
  }

  if (tier === 3) {
    if (Math.random() < 0.5) {
      const a = randInt(18, 89);
      let b = randInt(18, 89);
      if (Math.random() < 0.2) b = a;
      const sym = a < b ? '<' : a > b ? '>' : '=';
      return {
        prompt: `Which symbol belongs in the box?\n${a}  ☐  ${b}`,
        choices: ['<', '>', '='],
        answer: sym,
        yearLabel: 'Year 2',
        explanation: `Compare the tens first, then the ones. ${a} is ${a < b ? 'less than' : a > b ? 'greater than' : 'equal to'} ${b}, so we use "${sym}" (the wide side faces the bigger number).`
      };
    }
    const start = randInt(2, 9) * 3;
    const seq = [start, start + 3, start + 6, start + 9];
    const ans = start + 12;
    return {
      prompt: `Count on in steps of 3:\n${seq.join(', ')}, ___`,
      choices: makeNumericChoices(ans, [-3, -1, 1, 2, 3, 6]),
      answer: String(ans),
      yearLabel: 'Year 2',
      explanation: `Each jump adds 3. Start at ${seq[3]} and count on 3: ${seq[3]} + 3 = ${ans}.`
    };
  }

  const start = randInt(34, 88);
  const backwards = Math.random() < 0.5;
  const steps = randInt(2, 3);
  const ans = backwards ? start - steps * 10 : start + steps * 10;
  return {
    prompt: `Start at ${start} and count ${backwards ? 'backwards' : 'forwards'} in tens ${steps} times. Where do you land?`,
    choices: makeNumericChoices(ans, [-10, 10, -20, 20, -1, 1]),
    answer: String(ans),
    yearLabel: 'Year 2',
    explanation: `Counting in tens only changes the tens digit! ${steps} tens is ${steps * 10}. ${start} ${backwards ? '−' : '+'} ${steps * 10} = ${ans}.`
  };
}

function generateKS1AddSub(tier) {
  if (tier === 1) {
    if (Math.random() < 0.6) {
      const a = randInt(3, 12);
      const b = randInt(2, 20 - a);
      const ans = a + b;
      return {
        prompt: `What is ${a} + ${b}?`,
        choices: makeNumericChoices(ans, [-2, -1, 1, 2, 3]),
        answer: String(ans),
        yearLabel: 'Year 1',
        explanation: `Start at ${a} and count on ${b} more: ${a} + ${b} = ${ans}.`
      };
    }
    const a = randInt(8, 19);
    const b = randInt(2, a - 1);
    const ans = a - b;
    return {
      prompt: `What is ${a} − ${b}?`,
      choices: makeNumericChoices(ans, [-2, -1, 1, 2, 3]),
      answer: String(ans),
      yearLabel: 'Year 1',
      explanation: `Start at ${a} and count back ${b}: ${a} − ${b} = ${ans}.`
    };
  }

  if (tier === 2) {
    const total = pick([10, 20]);
    const part = randInt(2, total - 2);
    const ans = total - part;
    return {
      prompt: `Find the missing number:\n${part} + ☐ = ${total}`,
      choices: makeNumericChoices(ans, [-2, -1, 1, 2, 3]),
      answer: String(ans),
      yearLabel: 'Year 1–2',
      explanation: `Use your number bonds to ${total}! Since ${total} − ${part} = ${ans}, the missing number is ${ans} (${part} + ${ans} = ${total}).`
    };
  }

  if (tier === 3) {
    if (Math.random() < 0.5) {
      const a = randInt(21, 68);
      const b = randInt(11, 29);
      const ans = a + b;
      const aT = Math.floor(a / 10) * 10, aO = a % 10;
      const bT = Math.floor(b / 10) * 10, bO = b % 10;
      return {
        prompt: `Calculate: ${a} + ${b}`,
        choices: makeNumericChoices(ans, [-10, -2, -1, 1, 2, 10]),
        answer: String(ans),
        yearLabel: 'Year 2',
        explanation: `Partition into tens and ones: (${aT} + ${bT} = ${aT + bT}) and (${aO} + ${bO} = ${aO + bO}). Then ${aT + bT} + ${aO + bO} = ${ans}.`
      };
    }
    const a = randInt(3, 9), b = randInt(2, 9), c = randInt(2, 9);
    const ans = a + b + c;
    return {
      prompt: `Add these three numbers: ${a} + ${b} + ${c}`,
      choices: makeNumericChoices(ans, [-3, -2, -1, 1, 2, 3]),
      answer: String(ans),
      yearLabel: 'Year 2',
      explanation: `Addition can be done in any order. First add ${a} + ${b} = ${a + b}, then add ${c}: ${a + b} + ${c} = ${ans}.`
    };
  }

  const a = randInt(52, 95);
  const b = randInt(14, 38);
  const ans = a - b;
  const bT = Math.floor(b / 10) * 10, bO = b % 10;
  return {
    prompt: `A wizard has ${a} magic gems and uses ${b} of them. How many gems are left?`,
    choices: makeNumericChoices(ans, [-10, -2, -1, 1, 2, 10]),
    answer: String(ans),
    yearLabel: 'Year 2',
    explanation: `Subtract ${b} in two steps: first take away ${bT} (${a} − ${bT} = ${a - bT}), then take away ${bO} (${a - bT} − ${bO} = ${ans}). Check: ${ans} + ${b} = ${a}.`
  };
}

function generateKS1MultDiv(tier) {
  if (tier === 1) {
    const n = randInt(2, 10);
    if (Math.random() < 0.6) {
      const ans = n * 2;
      return {
        prompt: `What is double ${n}?`,
        choices: makeNumericChoices(ans, [-2, -1, 1, 2, 4]),
        answer: String(ans),
        yearLabel: 'Year 1',
        explanation: `Doubling means adding a number to itself: ${n} + ${n} = ${ans}.`
      };
    }
    const even = n * 2;
    return {
      prompt: `${even} coins are shared equally between 2 heroes. How many coins does each hero get?`,
      choices: makeNumericChoices(n, [-2, -1, 1, 2, 3]),
      answer: String(n),
      yearLabel: 'Year 1',
      explanation: `Sharing equally between 2 means finding half: ${even} ÷ 2 = ${n}, because ${n} + ${n} = ${even}.`
    };
  }

  if (tier === 2) {
    const table = pick([2, 5, 10]);
    const mult = randInt(2, 10);
    const ans = table * mult;
    return {
      prompt: `What is ${mult} × ${table}?`,
      choices: makeNumericChoices(ans, [-table, table, -2, 2, 5, -5]),
      answer: String(ans),
      yearLabel: 'Year 2',
      explanation: `Count in ${table}s ${mult} times: ${Array.from({ length: mult }, (_, i) => (i + 1) * table).join(', ')}. So ${mult} × ${table} = ${ans}.`
    };
  }

  if (tier === 3) {
    const table = pick([2, 5, 10]);
    const mult = randInt(2, 12);
    const total = table * mult;
    return {
      prompt: `What is ${total} ÷ ${table}?`,
      choices: makeNumericChoices(mult, [-2, -1, 1, 2, 3]),
      answer: String(mult),
      yearLabel: 'Year 2',
      explanation: `Division is the inverse of multiplication! Since ${mult} × ${table} = ${total}, ${total} ÷ ${table} = ${mult}.`
    };
  }

  const bags = randInt(3, 9);
  const perBag = pick([2, 5, 10]);
  const ans = bags * perBag;
  return {
    prompt: `There are ${bags} treasure chests with ${perBag} gold coins in each chest. How many gold coins are there altogether?`,
    choices: makeNumericChoices(ans, [-perBag, perBag, -2, 2, 5]),
    answer: String(ans),
    yearLabel: 'Year 2',
    explanation: `Multiply the number of chests by the coins in each: ${bags} × ${perBag} = ${ans} gold coins.`
  };
}

function generateKS1Fractions(tier) {
  if (tier === 1) {
    if (Math.random() < 0.5) {
      const shaded = 1, total = 2;
      return {
        prompt: `What fraction of this bar is shaded green?`,
        diagramSvg: svgFractionBar(shaded, total, '#10b981'),
        choices: shuffle(['1/2', '1/4', '1/3', '3/4']),
        answer: '1/2',
        yearLabel: 'Year 1',
        explanation: `The bar is split into ${total} equal parts and ${shaded} part is shaded, which is 1/2 (one half).`
      };
    }
    const ans = randInt(2, 10);
    const whole = ans * 2;
    return {
      prompt: `What is half (½) of ${whole}?`,
      choices: makeNumericChoices(ans, [-2, -1, 1, 2, 4]),
      answer: String(ans),
      yearLabel: 'Year 1',
      explanation: `A half means 1 of 2 equal parts. Split ${whole} into 2 equal groups: ${whole} ÷ 2 = ${ans}.`
    };
  }

  if (tier === 2) {
    if (Math.random() < 0.5) {
      return {
        prompt: `What fraction of this bar is shaded pink?`,
        diagramSvg: svgFractionBar(1, 4, '#ec4899'),
        choices: shuffle(['1/4', '1/2', '3/4', '1/3']),
        answer: '1/4',
        yearLabel: 'Year 1–2',
        explanation: `There are 4 equal parts and 1 part is shaded, so the shaded fraction is 1/4 (one quarter).`
      };
    }
    const ans = randInt(2, 6);
    const whole = ans * 4;
    return {
      prompt: `What is one quarter (¼) of ${whole}?`,
      choices: makeNumericChoices(ans, [-2, -1, 1, 2, 4]),
      answer: String(ans),
      yearLabel: 'Year 1–2',
      explanation: `Halve ${whole} to get ${whole / 2}, then halve again to get ${ans} (${whole} ÷ 4 = ${ans}).`
    };
  }

  if (tier === 3) {
    if (Math.random() < 0.55) {
      const pickBar = pick([
        { s: 1, t: 3, a: '1/3', e: '1 out of 3 equal parts is shaded, which is 1/3 (one third).' },
        { s: 3, t: 4, a: '3/4', e: '3 out of 4 equal parts are shaded, which is 3/4 (three quarters).' }
      ]);
      return {
        prompt: `What fraction of this magic bar is shaded?`,
        diagramSvg: svgFractionBar(pickBar.s, pickBar.t, '#6366f1'),
        choices: shuffle(['1/2', '1/3', '1/4', '3/4']),
        answer: pickBar.a,
        yearLabel: 'Year 2',
        explanation: pickBar.e
      };
    }
    const ans = randInt(2, 8);
    const whole = ans * 3;
    return {
      prompt: `What is ⅓ of ${whole}?`,
      choices: makeNumericChoices(ans, [-2, -1, 1, 2, 3]),
      answer: String(ans),
      yearLabel: 'Year 2',
      explanation: `One third (⅓) means dividing into 3 equal parts: ${whole} ÷ 3 = ${ans}.`
    };
  }

  const q = randInt(2, 7);
  const whole = q * 4;
  const ans = q * 3;
  return {
    prompt: `What is ¾ of ${whole}?`,
    diagramSvg: svgFractionBar(3, 4, '#f59e0b'),
    choices: makeNumericChoices(ans, [-q, -2, -1, 1, 2, q]),
    answer: String(ans),
    yearLabel: 'Year 2',
    explanation: `First find ¼ of ${whole}: ${whole} ÷ 4 = ${q}. Then multiply by 3 to find ¾: ${q} × 3 = ${ans}.`
  };
}

function generateKS1MeasureShape(tier) {
  if (tier === 1) {
    if (Math.random() < 0.55) {
      const hour = randInt(1, 11);
      const half = Math.random() < 0.5;
      const minute = half ? 30 : 0;
      const ans = half ? `Half past ${hour}` : `${hour} o'clock`;
      const alt1 = half ? `${hour} o'clock` : `Half past ${hour}`;
      const alt2 = half ? `Half past ${hour + 1}` : `${hour + 1} o'clock`;
      const alt3 = `Quarter past ${hour}`;
      return {
        prompt: `What time is shown on the clock?`,
        diagramSvg: svgClock(hour, minute),
        choices: makeUniqueChoices(ans, [alt1, alt2, alt3]),
        answer: ans,
        yearLabel: 'Year 1',
        explanation: half
          ? `The long red minute hand points to 6 (half past) and the short hour hand is halfway past ${hour}, so it is half past ${hour}.`
          : `The long red minute hand points straight up to 12 (o'clock) and the short hour hand points to ${hour}, so it is ${hour} o'clock.`
      };
    }
    const shapes = [
      { q: 'How many sides does a triangle have?', a: '3', c: ['3', '4', '5', '6'], e: 'A triangle always has 3 straight sides and 3 corners.' },
      { q: 'Which 3D shape is shaped like a football?', a: 'Sphere', c: ['Sphere', 'Cube', 'Pyramid', 'Cuboid'], e: 'A sphere is completely round with 1 curved surface, just like a ball.' }
    ];
    const item = pick(shapes);
    return { prompt: item.q, choices: shuffle(item.c), answer: item.a, yearLabel: 'Year 1', explanation: item.e };
  }

  if (tier === 2) {
    const hour = randInt(1, 11);
    const quarterPast = Math.random() < 0.5;
    const minute = quarterPast ? 15 : 45;
    const ans = quarterPast ? `Quarter past ${hour}` : `Quarter to ${hour + 1}`;
    return {
      prompt: `What time does this clock show?`,
      diagramSvg: svgClock(hour, minute),
      choices: makeUniqueChoices(ans, [
        `Quarter past ${hour + 1}`,
        `Quarter to ${hour}`,
        `Half past ${hour}`,
        `${hour} o'clock`
      ]),
      answer: ans,
      yearLabel: 'Year 2',
      explanation: quarterPast
        ? `When the long minute hand points to 3, it is quarter past the hour (${hour}).`
        : `When the long minute hand points to 9, there is 15 minutes (a quarter of an hour) until ${hour + 1} o'clock — quarter to ${hour + 1}.`
    };
  }

  if (tier === 3) {
    const c1 = pick([10, 20, 50]);
    const c2 = pick([5, 10, 20]);
    const c3 = pick([2, 5, 10]);
    const ans = c1 + c2 + c3;
    return {
      prompt: `You find a ${c1}p coin, a ${c2}p coin, and a ${c3}p coin. How much money do you have in total?`,
      choices: makeNumericChoices(ans, [-10, -5, -2, 2, 5, 10]).map(v => `${v}p`),
      answer: `${ans}p`,
      yearLabel: 'Year 2',
      explanation: `Add the coins starting with the largest: ${c1}p + ${c2}p = ${c1 + c2}p, then + ${c3}p = ${ans}p.`
    };
  }

  const cost = randInt(25, 85);
  const change = 100 - cost;
  return {
    prompt: `A magic potion costs ${cost}p. You pay with a £1 coin (100p). How much change do you get?`,
    choices: makeNumericChoices(change, [-10, -5, -1, 1, 5, 10]).map(v => `${v}p`),
    answer: `${change}p`,
    yearLabel: 'Year 2',
    explanation: `£1 is equal to 100p. Subtract the cost from 100p: 100p − ${cost}p = ${change}p.`
  };
}

/* ============================================================================
 * KEY STAGE 2 GENERATORS (Years 3, 4, 5 & 6)
 * ========================================================================== */

function generateKS2PlaceValue(tier) {
  if (tier === 1) {
    if (Math.random() < 0.5) {
      const h = randInt(1, 9), t = randInt(1, 9), o = randInt(1, 9);
      const n = h * 100 + t * 10 + o;
      const ans = h * 100;
      return {
        prompt: `What is the value of the digit ${h} in the number ${n}?`,
        choices: shuffle([String(ans), String(h), String(h * 10), String(h * 1000)]),
        answer: String(ans),
        yearLabel: 'Year 3',
        explanation: `${n} has ${h} hundreds, ${t} tens, and ${o} ones. So the digit ${h} represents ${h} × 100 = ${ans}.`
      };
    }
    const n = randInt(235, 865);
    const more = Math.random() < 0.5;
    const ans = more ? n + 100 : n - 100;
    return {
      prompt: `What is 100 ${more ? 'more' : 'less'} than ${n}?`,
      choices: makeNumericChoices(ans, [-100, 100, -10, 10, -1, 1]),
      answer: String(ans),
      yearLabel: 'Year 3',
      explanation: `Adding or subtracting 100 only changes the hundreds digit: ${n} ${more ? '+' : '−'} 100 = ${ans}.`
    };
  }

  if (tier === 2) {
    const type = randInt(1, 3);
    if (type === 1) {
      const n = randInt(125, 875);
      const ans = Math.round(n / 100) * 100;
      return {
        prompt: `Round ${n} to the nearest 100.`,
        choices: makeNumericChoices(ans, [-100, 100, 200, -200, 50]),
        answer: String(ans),
        yearLabel: 'Year 4',
        explanation: `Look at the tens digit of ${n} (${Math.floor((n % 100) / 10)}). If it is 5 or more, round up; if 4 or less, round down. So ${n} rounds to ${ans}.`
      };
    }
    if (type === 2) {
      const val = pick([14, 19, 24, 36, 42, 49, 58, 64, 75, 89, 94]);
      const rom = toRoman(val);
      return {
        prompt: `What number does the Roman numeral ${rom} represent?`,
        choices: makeNumericChoices(val, [-10, -5, -1, 1, 5, 10]),
        answer: String(val),
        yearLabel: 'Year 4',
        explanation: `Roman numerals: I=1, V=5, X=10, L=50, C=100. Reading ${rom} from left to right gives ${val}.`
      };
    }
    const start = randInt(2, 6);
    const drop = randInt(start + 2, start + 8);
    const ans = start - drop;
    return {
      prompt: `The temperature on Dragon Peak is ${start}°C. It drops by ${drop}°C overnight. What is the new temperature?`,
      choices: makeNumericChoices(ans, [-3, -2, -1, 1, 2, 3], true).map(v => `${v}°C`),
      answer: `${ans}°C`,
      yearLabel: 'Year 4',
      explanation: `Start at ${start} and count back ${drop} through zero: ${start} − ${start} = 0, then ${drop - start} more below zero gives ${ans}°C.`
    };
  }

  if (tier === 3) {
    const n = randInt(12, 88) * 1000 + randInt(100, 900);
    const ans = Math.round(n / 10000) * 10000;
    return {
      prompt: `Round ${n.toLocaleString('en-GB')} to the nearest 10,000.`,
      choices: makeNumericChoices(ans, [-10000, 10000, 20000, -20000]).map(v => Number(v).toLocaleString('en-GB')),
      answer: ans.toLocaleString('en-GB'),
      yearLabel: 'Year 5',
      explanation: `Look at the thousands digit of ${n.toLocaleString('en-GB')}, which is ${Math.floor((n % 10000) / 1000)}. Since it is ${Math.floor((n % 10000) / 1000) >= 5 ? '5 or more, round up' : 'less than 5, round down'} to ${ans.toLocaleString('en-GB')}.`
    };
  }

  const low = -randInt(3, 12);
  const high = randInt(4, 15);
  const diff = high - low;
  return {
    prompt: `A frost cave is at ${low}°C and a sunlit meadow is at ${high}°C. What is the difference in temperature between them?`,
    choices: makeNumericChoices(diff, [-4, -2, -1, 1, 2, 4]).map(v => `${v}°C`),
    answer: `${diff}°C`,
    yearLabel: 'Year 6',
    explanation: `Count from ${low}°C up to 0°C (${Math.abs(low)}°), then from 0°C up to ${high}°C (${high}°). Total difference: ${Math.abs(low)} + ${high} = ${diff}°C.`
  };
}

function generateKS2Operations(tier) {
  if (tier === 1) {
    if (Math.random() < 0.5) {
      const a = pick([3, 4, 8]);
      const b = randInt(3, 12);
      const ans = a * b;
      return {
        prompt: `What is ${a} × ${b}?`,
        choices: makeNumericChoices(ans, [-a, a, -2, 2, -4, 4]),
        answer: String(ans),
        yearLabel: 'Year 3',
        explanation: `Using the ${a} times table: ${a} × ${b} = ${ans}.`
      };
    }
    const a = randInt(125, 480);
    const b = randInt(115, 390);
    const ans = a + b;
    return {
      prompt: `Use column addition to calculate:\n${a} + ${b}`,
      choices: makeNumericChoices(ans, [-100, -10, -1, 1, 10, 100]),
      answer: String(ans),
      yearLabel: 'Year 3',
      explanation: `Line up hundreds, tens, and ones, adding from right to left and carrying into the next column where needed: ${a} + ${b} = ${ans}.`
    };
  }

  if (tier === 2) {
    if (Math.random() < 0.5) {
      const a = randInt(6, 12);
      const b = randInt(6, 12);
      const ans = a * b;
      return {
        prompt: `What is ${a} × ${b}?`,
        choices: makeNumericChoices(ans, [-a, a, -b, b, -2, 2]),
        answer: String(ans),
        yearLabel: 'Year 4',
        explanation: `${a} × ${b} = ${ans}. Tip: (${a} × ${b - 1}) + ${a} = ${a * (b - 1)} + ${a} = ${ans}.`
      };
    }
    const a = randInt(23, 68);
    const b = randInt(3, 8);
    const ans = a * b;
    const tens = Math.floor(a / 10) * 10, ones = a % 10;
    return {
      prompt: `Calculate using short multiplication:\n${a} × ${b}`,
      choices: makeNumericChoices(ans, [-b, b, -10, 10, -2, 2]),
      answer: String(ans),
      yearLabel: 'Year 4',
      explanation: `Partition ${a} into ${tens} + ${ones}: (${tens} × ${b} = ${tens * b}) + (${ones} × ${b} = ${ones * b}) = ${ans}.`
    };
  }

  if (tier === 3) {
    const type = randInt(1, 3);
    if (type === 1) {
      const n = randInt(4, 12);
      const ans = n * n;
      return {
        prompt: `What is ${n}² (${n} squared)?`,
        choices: makeNumericChoices(ans, [-n, n, n * 2 - ans, -2, 2]),
        answer: String(ans),
        yearLabel: 'Year 5',
        explanation: `Squaring a number means multiplying it by itself (NOT by 2!): ${n}² = ${n} × ${n} = ${ans}.`
      };
    }
    if (type === 2) {
      const primes = [11, 13, 17, 19, 23, 29, 31, 37];
      const composites = [9, 15, 21, 25, 27, 33, 35, 39];
      const ans = pick(primes);
      const distractors = shuffle(composites).slice(0, 3);
      return {
        prompt: `Which of these numbers is a PRIME number?`,
        choices: shuffle([String(ans), ...distractors.map(String)]),
        answer: String(ans),
        yearLabel: 'Year 5',
        explanation: `A prime number has exactly two factors: 1 and itself. ${ans} cannot be divided evenly by any other whole number.`
      };
    }
    const divisor = randInt(4, 8);
    const quotient = randInt(24, 65);
    const dividend = divisor * quotient;
    return {
      prompt: `Use short division (bus stop method) to calculate:\n${dividend} ÷ ${divisor}`,
      choices: makeNumericChoices(quotient, [-10, -2, -1, 1, 2, 10]),
      answer: String(quotient),
      yearLabel: 'Year 5',
      explanation: `Divide each digit of ${dividend} by ${divisor} from left to right, carrying remainders: ${dividend} ÷ ${divisor} = ${quotient}.`
    };
  }

  if (Math.random() < 0.6) {
    const a = randInt(3, 12), b = randInt(2, 8), c = randInt(2, 7);
    if (Math.random() < 0.5) {
      const ans = (a + b) * c;
      const wrong = a + b * c;
      return {
        prompt: `Calculate using order of operations:\n(${a} + ${b}) × ${c}`,
        choices: makeUniqueChoices(String(ans), [String(wrong), String(ans + c), String(Math.max(1, ans - b)), String(ans + 2)]),
        answer: String(ans),
        yearLabel: 'Year 6',
        explanation: `BIDMAS says Brackets come first! Calculate (${a} + ${b}) = ${a + b}, then multiply by ${c}: ${a + b} × ${c} = ${ans}.`
      };
    }
    const ans = a + b * c;
    const wrong = (a + b) * c;
    return {
      prompt: `Calculate using order of operations:\n${a} + ${b} × ${c}`,
      choices: makeUniqueChoices(String(ans), [String(wrong), String(ans + 2), String(Math.max(1, ans - 2)), String(ans + c)]),
      answer: String(ans),
      yearLabel: 'Year 6',
      explanation: `BIDMAS says Multiplication comes BEFORE Addition! First ${b} × ${c} = ${b * c}, then ${a} + ${b * c} = ${ans}.`
    };
  }
  const a = randInt(12, 34), b = randInt(12, 24);
  const ans = a * b;
  const bT = Math.floor(b / 10) * 10, bO = b % 10;
  return {
    prompt: `Use long multiplication to calculate:\n${a} × ${b}`,
    choices: makeNumericChoices(ans, [-a, a, -10, 10, -20, 20]),
    answer: String(ans),
    yearLabel: 'Year 6',
    explanation: `Split ${b} into ${bT} + ${bO}: (${a} × ${bT} = ${a * bT}) + (${a} × ${bO} = ${a * bO}) = ${ans}.`
  };
}

function generateKS2FDP(tier) {
  if (tier === 1) {
    const den = pick([5, 6, 8, 10]);
    const a = randInt(1, den - 3);
    const b = randInt(1, den - a - 1);
    const ansNum = a + b;
    return {
      prompt: `Calculate: ${a}/${den} + ${b}/${den}`,
      diagramSvg: svgFractionBar(ansNum, den, '#10b981'),
      choices: makeUniqueChoices(`${ansNum}/${den}`, [
        `${ansNum}/${den * 2}`,
        `${Math.max(1, ansNum - 1)}/${den}`,
        `${Math.min(den, ansNum + 1)}/${den}`,
        `${a}/${den}`
      ]),
      answer: `${ansNum}/${den}`,
      yearLabel: 'Year 3',
      explanation: `Keep the denominator (${den}) and add the numerators: ${a} + ${b} = ${ansNum}, giving ${ansNum}/${den}.`
    };
  }

  if (tier === 2) {
    const bank = [
      { q: 'What is ¾ written as a decimal?', a: '0.75', c: ['0.25', '0.5', '0.75', '0.34'], svg: svgFractionBar(3, 4, '#f59e0b'), e: '¼ = 0.25, ½ = 0.5, and ¾ = 3 × 0.25 = 0.75.' },
      { q: 'What is ¼ written as a decimal?', a: '0.25', c: ['0.25', '0.4', '0.14', '0.5'], svg: svgFractionBar(1, 4, '#6366f1'), e: '1 divided by 4 is 0.25 (25 hundredths).' },
      { q: 'What is 47 ÷ 10?', a: '4.7', c: ['4.7', '0.47', '470', '4.07'], e: 'Dividing by 10 shifts every digit 1 place to the right: 47 → 4.7.' },
      { q: 'What is 35 ÷ 100?', a: '0.35', c: ['3.5', '0.35', '0.035', '3500'], e: 'Dividing by 100 shifts every digit 2 places to the right: 35 → 0.35.' }
    ];
    const item = pick(bank);
    return { prompt: item.q, diagramSvg: item.svg, choices: shuffle(item.c), answer: item.a, yearLabel: 'Year 4', explanation: item.e };
  }

  if (tier === 3) {
    const bank = [
      { q: 'What is 2/5 written as a percentage?', a: '40%', c: ['20%', '25%', '40%', '50%'], svg: svgFractionBar(2, 5, '#10b981'), e: 'Multiply top and bottom by 20: 2/5 = 40/100 = 40%.' },
      { q: 'What is 0.71 written as a fraction?', a: '71/100', c: ['71/10', '71/100', '7/100', '71/1000'], e: '0.71 has 7 tenths and 1 hundredth = 71 hundredths = 71/100.' },
      { q: 'Convert the improper fraction 11/4 into a mixed number.', a: '2 ¾', c: ['2 ¼', '2 ¾', '3 ¼', '2 ½'], e: '4 goes into 11 two times (8) with 3 left over, so 11/4 = 2 ¾.' },
      { q: 'What is 4/5 written as a decimal?', a: '0.8', c: ['0.4', '0.45', '0.8', '0.85'], svg: svgFractionBar(4, 5, '#8b5cf6'), e: '4/5 = 8/10 = 0.8.' }
    ];
    const item = pick(bank);
    return { prompt: item.q, diagramSvg: item.svg, choices: shuffle(item.c), answer: item.a, yearLabel: 'Year 5', explanation: item.e };
  }

  if (Math.random() < 0.55) {
    const pct = pick([10, 15, 20, 25, 30, 50, 75]);
    const base = pick([60, 80, 120, 200, 240, 360]);
    const ans = (pct * base) / 100;
    return {
      prompt: `What is ${pct}% of ${base}?`,
      choices: makeNumericChoices(ans, [-10, -6, -4, 4, 6, 10]),
      answer: String(ans),
      yearLabel: 'Year 6',
      explanation: `Find 10% first (${base} ÷ 10 = ${base / 10}) or multiply: (${pct} ÷ 100) × ${base} = ${ans}.`
    };
  }
  const n1 = randInt(1, 3), d1 = pick([4, 5, 6]);
  const n2 = 1, d2 = pick([2, 3]);
  const rawN = n1 * n2, rawD = d1 * d2;
  const g = gcd(rawN, rawD);
  const simpN = rawN / g, simpD = rawD / g;
  return {
    prompt: `Multiply and give your answer in its simplest form:\n${n1}/${d1} × ${n2}/${d2}`,
    choices: makeUniqueChoices(`${simpN}/${simpD}`, [
      `${simpN + 1}/${simpD}`,
      `${simpN}/${simpD + 2}`,
      `${n1 + n2}/${d1 + d2}`,
      `${simpN}/${simpD + 1}`
    ]),
    answer: `${simpN}/${simpD}`,
    yearLabel: 'Year 6',
    explanation: `Multiply numerators (${n1} × ${n2} = ${rawN}) and denominators (${d1} × ${d2} = ${rawD}) to get ${rawN}/${rawD}${g > 1 ? `, then divide top and bottom by ${g} to get ${simpN}/${simpD}` : ''}.`
  };
}

function generateKS2RatioAlgebra(tier) {
  if (tier === 1) {
    const item = randInt(4, 12);
    const scale = pick([3, 4, 5]);
    const ans = item * scale;
    return {
      prompt: `A baby dragon is ${item} cm tall. Its mother is ${scale} times as tall. How tall is the mother dragon?`,
      choices: makeNumericChoices(ans, [-scale, scale, -4, 4, 10]).map(v => `${v} cm`),
      answer: `${ans} cm`,
      yearLabel: 'Year 3',
      explanation: `"${scale} times as tall" means multiply by ${scale}: ${item} × ${scale} = ${ans} cm.`
    };
  }

  if (tier === 2) {
    const hats = randInt(3, 5), cloaks = randInt(3, 6);
    const ans = hats * cloaks;
    return {
      prompt: `A wizard has ${hats} magical hats and ${cloaks} cloaks. How many different hat-and-cloak outfits can they make?`,
      choices: makeNumericChoices(ans, [-hats, hats, hats + cloaks - ans, 2, -2]),
      answer: String(ans),
      yearLabel: 'Year 4',
      explanation: `Each of the ${hats} hats pairs with any of the ${cloaks} cloaks: ${hats} × ${cloaks} = ${ans} outfits.`
    };
  }

  if (tier === 3) {
    const start = randInt(3, 14), step = randInt(4, 9);
    const seq = [start, start + step, start + 2 * step, start + 3 * step];
    const ans = start + 4 * step;
    return {
      prompt: `What is the next number in this linear sequence?\n${seq.join(', ')}, ___`,
      choices: makeNumericChoices(ans, [-step, step, -2, 2, 1, -1]),
      answer: String(ans),
      yearLabel: 'Year 5',
      explanation: `Each term increases by ${step}. So ${seq[3]} + ${step} = ${ans}.`
    };
  }

  if (Math.random() < 0.55) {
    const m = randInt(2, 5), x = randInt(3, 9), c = randInt(2, 10);
    const rhs = m * x + c;
    return {
      prompt: `Solve for n:\n${m}n + ${c} = ${rhs}`,
      choices: makeNumericChoices(x, [-2, -1, 1, 2, 3]),
      answer: String(x),
      yearLabel: 'Year 6',
      explanation: `Subtract ${c} from ${rhs} to get ${m * x}, then divide by ${m}: ${m * x} ÷ ${m} = ${x}.`
    };
  }
  const partA = randInt(2, 4), partB = randInt(3, 5), mult = randInt(3, 6);
  const givenA = partA * mult, ansB = partB * mult;
  return {
    prompt: `To brew a healing potion, mix red and blue herbs in the ratio ${partA} : ${partB}. If you use ${givenA} red herbs, how many blue herbs do you need?`,
    choices: makeNumericChoices(ansB, [-partB, partB, -2, 2, 4]),
    answer: String(ansB),
    yearLabel: 'Year 6',
    explanation: `Scale factor: ${givenA} ÷ ${partA} = ${mult}. Multiply the blue part: ${partB} × ${mult} = ${ansB}.`
  };
}

function generateKS2GeoMeasure(tier) {
  if (tier === 1) {
    if (Math.random() < 0.45) {
      const hour = randInt(1, 11);
      const minute = pick([5, 10, 20, 25, 35, 40, 50, 55]);
      const ans = `${hour}:${String(minute).padStart(2, '0')}`;
      return {
        prompt: `Read the clock! What time is shown?`,
        diagramSvg: svgClock(hour, minute),
        choices: makeUniqueChoices(ans, [
          `${hour}:${String((minute + 10) % 60).padStart(2, '0')}`,
          `${hour + 1}:${String(minute).padStart(2, '0')}`,
          `${hour}:${String((minute + 5) % 60).padStart(2, '0')}`
        ]),
        answer: ans,
        yearLabel: 'Year 3',
        explanation: `The short hand is past ${hour} and the minute hand is at ${minute} minutes (each number is 5 minutes), so the time is ${ans}.`
      };
    }
    const w = randInt(4, 12), h = randInt(3, 9);
    const perim = 2 * (w + h);
    return {
      prompt: `A rectangular castle garden is ${w} m long and ${h} m wide. What is its perimeter?`,
      choices: makeNumericChoices(perim, [-4, -2, 2, 4, w * h - perim]).map(v => `${v} m`),
      answer: `${perim} m`,
      yearLabel: 'Year 3',
      explanation: `Perimeter is the distance all the way around: ${w} + ${h} + ${w} + ${h} = ${perim} m.`
    };
  }

  if (tier === 2) {
    if (Math.random() < 0.55) {
      const x = randInt(1, 5), y = randInt(1, 5);
      const ans = `(${x}, ${y})`;
      return {
        prompt: `What are the coordinates of the golden treasure star?`,
        diagramSvg: svgCoordinateGrid(x, y),
        choices: makeUniqueChoices(ans, [
          `(${y}, ${x})`,
          `(${Math.min(5, x + 1)}, ${y})`,
          `(${x}, ${Math.max(0, y - 1)})`,
          `(${Math.max(0, x - 1)}, ${y})`
        ]),
        answer: ans,
        yearLabel: 'Year 4',
        explanation: `Remember "along the corridor (x), then up the stairs (y)"! Go ${x} across on the x-axis and ${y} up on the y-axis → (${x}, ${y}).`
      };
    }
    const km = pick([2, 3, 4, 5, 7, 2.5, 3.5]);
    const m = km * 1000;
    return {
      prompt: `Convert ${km} km into metres.`,
      choices: shuffle([`${m} m`, `${km * 100} m`, `${km * 10} m`, `${m + 500} m`]),
      answer: `${m} m`,
      yearLabel: 'Year 4',
      explanation: `There are 1,000 metres in 1 kilometre: ${km} × 1,000 = ${m} m.`
    };
  }

  if (tier === 3) {
    if (Math.random() < 0.6) {
      const a = randInt(35, 145);
      const ans = 180 - a;
      return {
        prompt: `Two angles meet on a straight line. What is the missing angle?`,
        diagramSvg: svgStraightLineAngle(a),
        choices: makeNumericChoices(ans, [-10, -5, 5, 10, 20]).map(v => `${v}°`),
        answer: `${ans}°`,
        yearLabel: 'Year 5',
        explanation: `Angles on a straight line always add up to 180°. Subtract ${a}° from 180°: 180° − ${a}° = ${ans}°.`
      };
    }
    const l = randInt(6, 15), w = randInt(4, 11);
    const area = l * w;
    return {
      prompt: `What is the area of a rectangle with length ${l} cm and width ${w} cm?`,
      choices: makeNumericChoices(area, [-w, w, 2 * (l + w) - area, 5, -5]).map(v => `${v} cm²`),
      answer: `${area} cm²`,
      yearLabel: 'Year 5',
      explanation: `Area of a rectangle = length × width: ${l} × ${w} = ${area} cm².`
    };
  }

  const type = randInt(1, 3);
  if (type === 1) {
    const base = pick([6, 8, 10, 12, 14]), height = randInt(4, 10);
    const area = (base * height) / 2;
    return {
      prompt: `Find the area of a triangle with base ${base} cm and perpendicular height ${height} cm.`,
      choices: makeNumericChoices(area, [area, -4, 4, -2, 2]).map(v => `${v} cm²`),
      answer: `${area} cm²`,
      yearLabel: 'Year 6',
      explanation: `Area of a triangle = ½ × base × height = (${base} × ${height}) ÷ 2 = ${area} cm².`
    };
  }
  if (type === 2) {
    const a = randInt(35, 75), b = randInt(35, 75);
    const ans = 180 - a - b;
    return {
      prompt: `Two angles in a triangle are ${a}° and ${b}°. What is the third angle?`,
      choices: makeNumericChoices(ans, [-10, -5, 5, 10]).map(v => `${v}°`),
      answer: `${ans}°`,
      yearLabel: 'Year 6',
      explanation: `Angles in any triangle add up to 180°. ${a}° + ${b}° = ${a + b}°, so 180° − ${a + b}° = ${ans}°.`
    };
  }
  const mean = randInt(6, 15);
  const d1 = randInt(1, 4), d2 = randInt(1, 4);
  const nums = shuffle([mean - d1, mean + d1, mean - d2, mean + d2]);
  return {
    prompt: `Find the mean (average) of these scores:\n${nums.join(', ')}`,
    choices: makeNumericChoices(mean, [-2, -1, 1, 2, 3]),
    answer: String(mean),
    yearLabel: 'Year 6',
    explanation: `Add all numbers (${nums.join(' + ')} = ${mean * 4}), then divide by 4: ${mean * 4} ÷ 4 = ${mean}.`
  };
}

/**
 * Generates a fast-fire Lightning Round (UK Year 4 MTC / Times Tables) question.
 */
export function generateLightningQuestion(keyStage) {
  const a = keyStage === 'ks1' ? pick([2, 5, 10]) : randInt(2, 12);
  const b = keyStage === 'ks1' ? randInt(1, 12) : randInt(2, 12);
  const ans = a * b;
  return {
    id: `mtc_${a}x${b}_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    keyStage,
    domainId: keyStage === 'ks1' ? 'mult_div' : 'operations',
    domainName: 'Rowing Race',
    yearLabel: keyStage === 'ks1' ? 'KS1 Tables' : '12×12 Race',
    tier: 2,
    prompt: `${a} × ${b} = ?`,
    choices: makeNumericChoices(ans, [-a, a, -b, b, -2, 2, 10, -10]),
    answer: String(ans),
    explanation: `${a} × ${b} = ${ans}`
  };
}

const GENERATORS = {
  ks1: {
    place_value: generateKS1PlaceValue,
    add_sub: generateKS1AddSub,
    mult_div: generateKS1MultDiv,
    fractions: generateKS1Fractions,
    measure_shape: generateKS1MeasureShape
  },
  ks2: {
    place_value: generateKS2PlaceValue,
    operations: generateKS2Operations,
    fdp: generateKS2FDP,
    ratio_algebra: generateKS2RatioAlgebra,
    geo_measure: generateKS2GeoMeasure
  }
};

export function generateQuestion(keyStage, domainId, tier = 2) {
  const clampedTier = Math.max(1, Math.min(4, Math.round(tier)));
  const gen = GENERATORS[keyStage]?.[domainId];
  if (!gen) throw new Error(`Unknown generator: ${keyStage}/${domainId}`);
  const q = gen(clampedTier);
  const domainMeta = CURRICULUM_DOMAINS[keyStage].find(d => d.id === domainId);
  return {
    id: `${keyStage}_${domainId}_${clampedTier}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    keyStage,
    domainId,
    domainName: domainMeta.topic,
    realmName: domainMeta.name,
    tier: clampedTier,
    ...q
  };
}

export function getAssessmentDomains(keyStage) {
  const domains = CURRICULUM_DOMAINS[keyStage].map(d => d.id);
  return [
    domains[0], domains[1], domains[2], domains[3], domains[4],
    domains[0], domains[1], domains[2]
  ];
}
