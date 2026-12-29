/**
 * Pure calculation engine for all 15 Calculators in Tools Universe.
 * Includes a safe recursive-descent scientific expression parser (zero eval/Function).
 */

export function calculateAge(dobStr: string, asOfStr: string) {
  const dob = new Date(`${dobStr}T00:00:00`);
  const asOf = new Date(`${asOfStr}T00:00:00`);
  if (Number.isNaN(dob.getTime()) || Number.isNaN(asOf.getTime())) {
    throw new Error('Please enter valid dates.');
  }
  if (dob > asOf) {
    throw new Error('Date of birth cannot be after the target date.');
  }

  let years = asOf.getFullYear() - dob.getFullYear();
  let months = asOf.getMonth() - dob.getMonth();
  let days = asOf.getDate() - dob.getDate();

  if (days < 0) {
    months -= 1;
    const prevMonthLast = new Date(asOf.getFullYear(), asOf.getMonth(), 0).getDate();
    days += prevMonthLast;
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  const totalDays = Math.floor((asOf.getTime() - dob.getTime()) / 86400000);
  const totalWeeks = Math.floor(totalDays / 7);
  const totalMonths = years * 12 + months;
  const totalHours = totalDays * 24;

  let nextBirthday = new Date(asOf.getFullYear(), dob.getMonth(), dob.getDate());
  if (nextBirthday < asOf) {
    nextBirthday = new Date(asOf.getFullYear() + 1, dob.getMonth(), dob.getDate());
  }
  const daysUntilBirthday = Math.ceil((nextBirthday.getTime() - asOf.getTime()) / 86400000);

  return { years, months, days, totalDays, totalWeeks, totalMonths, totalHours, daysUntilBirthday };
}

export function calculateBmi(weightKg: number, heightCm: number) {
  if (weightKg <= 0 || heightCm <= 0) {
    throw new Error('Weight and height must be positive numbers.');
  }
  const hMeters = heightCm / 100;
  const bmi = weightKg / (hMeters * hMeters);
  let category = 'Normal weight';
  if (bmi < 18.5) category = 'Underweight';
  else if (bmi < 25) category = 'Normal weight';
  else if (bmi < 30) category = 'Overweight';
  else category = 'Obesity';

  const minHealthyKg = 18.5 * hMeters * hMeters;
  const maxHealthyKg = 24.9 * hMeters * hMeters;
  return {
    bmi: Number(bmi.toFixed(1)),
    category,
    minHealthyKg: Number(minHealthyKg.toFixed(1)),
    maxHealthyKg: Number(maxHealthyKg.toFixed(1)),
  };
}

export function calculatePercentageOf(percent: number, total: number): number {
  return (percent / 100) * total;
}

export function calculateWhatPercent(part: number, total: number): number {
  if (total === 0) throw new Error('Total cannot be zero.');
  return (part / total) * 100;
}

export function calculatePercentageChange(fromVal: number, toVal: number): number {
  if (fromVal === 0) throw new Error('Initial value cannot be zero.');
  return ((toVal - fromVal) / Math.abs(fromVal)) * 100;
}

// --- Safe recursive-descent Scientific Expression Evaluator ---
export function evaluateScientific(expression: string, mode: 'DEG' | 'RAD' = 'DEG'): number {
  const sanitized = expression
    .replace(/\s+/g, '')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/π/g, `(${Math.PI})`)
    .replace(/pi/gi, `(${Math.PI})`);

  if (!sanitized) throw new Error('Enter an expression.');

  let pos = 0;

  const peek = () => sanitized[pos];
  const consume = () => sanitized[pos++];

  const toRad = (v: number) => (mode === 'DEG' ? (v * Math.PI) / 180 : v);
  const fromRad = (v: number) => (mode === 'DEG' ? (v * 180) / Math.PI : v);

  function factorial(n: number): number {
    if (n < 0 || !Number.isInteger(n) || n > 170) throw new Error('Invalid factorial input.');
    let r = 1;
    for (let i = 2; i <= n; i++) r *= i;
    return r;
  }

  function parseExpression(): number {
    let left = parseTerm();
    while (peek() === '+' || peek() === '-') {
      const op = consume();
      const right = parseTerm();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  function parseTerm(): number {
    let left = parsePower();
    while (peek() === '*' || peek() === '/' || peek() === '%') {
      const op = consume();
      const right = parsePower();
      if (op === '*') left *= right;
      else if (op === '/') {
        if (right === 0) throw new Error('Division by zero.');
        left /= right;
      } else {
        left %= right;
      }
    }
    return left;
  }

  function parsePower(): number {
    const base = parseUnary();
    if (peek() === '^') {
      consume();
      const exp = parsePower();
      return Math.pow(base, exp);
    }
    return base;
  }

  function parseUnary(): number {
    if (peek() === '+') {
      consume();
      return parseUnary();
    }
    if (peek() === '-') {
      consume();
      return -parseUnary();
    }
    return parsePostfix();
  }

  function parsePostfix(): number {
    let value = parsePrimary();
    while (peek() === '!') {
      consume();
      value = factorial(value);
    }
    return value;
  }

  function parsePrimary(): number {
    if (peek() === '(') {
      consume();
      const val = parseExpression();
      if (consume() !== ')') throw new Error('Mismatched parentheses.');
      return val;
    }

    // Identifier (functions or constants)
    if (/[a-zA-Z]/.test(peek() || '')) {
      let name = '';
      while (pos < sanitized.length && /[a-zA-Z]/.test(sanitized[pos])) {
        name += consume();
      }
      const lower = name.toLowerCase();
      if (lower === 'e') return Math.E;
      if (peek() !== '(') throw new Error(`Expected "(" after function "${name}".`);
      consume();
      const arg = parseExpression();
      if (consume() !== ')') throw new Error('Mismatched parentheses.');

      switch (lower) {
        case 'sin':
          return Math.sin(toRad(arg));
        case 'cos':
          return Math.cos(toRad(arg));
        case 'tan':
          return Math.tan(toRad(arg));
        case 'asin':
          return fromRad(Math.asin(arg));
        case 'acos':
          return fromRad(Math.acos(arg));
        case 'atan':
          return fromRad(Math.atan(arg));
        case 'sqrt':
          if (arg < 0) throw new Error('Square root of negative number.');
          return Math.sqrt(arg);
        case 'cbrt':
          return Math.cbrt(arg);
        case 'log':
          if (arg <= 0) throw new Error('Logarithm requires a positive number.');
          return Math.log10(arg);
        case 'ln':
          if (arg <= 0) throw new Error('Natural log requires a positive number.');
          return Math.log(arg);
        case 'abs':
          return Math.abs(arg);
        case 'exp':
          return Math.exp(arg);
        default:
          throw new Error(`Unknown function "${name}".`);
      }
    }

    // Numeric literal
    let numStr = '';
    while (pos < sanitized.length && /[0-9.]/.test(sanitized[pos])) {
      numStr += consume();
    }
    if (!numStr) throw new Error(`Unexpected character "${peek() || 'end'}" in expression.`);
    const num = parseFloat(numStr);
    if (Number.isNaN(num)) throw new Error('Invalid number.');
    return num;
  }

  const result = parseExpression();
  if (pos < sanitized.length) {
    throw new Error(`Unexpected character "${sanitized[pos]}".`);
  }
  if (!Number.isFinite(result)) throw new Error('Result is undefined or out of range.');
  // Clean floating point noise like 0.30000000000000004
  return Number(result.toPrecision(12));
}

export function calculateDateDifference(startStr: string, endStr: string) {
  const start = new Date(`${startStr}T00:00:00`);
  const end = new Date(`${endStr}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    throw new Error('Please choose valid dates.');
  }
  const earlier = start <= end ? start : end;
  const later = start <= end ? end : start;
  const totalDays = Math.round((later.getTime() - earlier.getTime()) / 86400000);
  const weeks = Math.floor(totalDays / 7);
  const remDays = totalDays % 7;

  let weekdays = 0;
  const cur = new Date(earlier);
  while (cur < later) {
    const day = cur.getDay();
    if (day !== 0 && day !== 6) weekdays++;
    cur.setDate(cur.getDate() + 1);
  }
  return { totalDays, weeks, remDays, weekdays, hours: totalDays * 24 };
}

export function addDaysToDate(startStr: string, days: number): string {
  const d = new Date(`${startStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) throw new Error('Invalid start date.');
  d.setDate(d.getDate() + Math.round(days));
  return d.toISOString().slice(0, 10);
}

export function calculateDiscount(originalPrice: number, discountPct: number, extraDiscountPct = 0, taxPct = 0) {
  if (originalPrice < 0) throw new Error('Price cannot be negative.');
  const afterFirst = originalPrice * (1 - discountPct / 100);
  const afterExtra = afterFirst * (1 - extraDiscountPct / 100);
  const savings = originalPrice - afterExtra;
  const tax = afterExtra * (taxPct / 100);
  const finalPrice = afterExtra + tax;
  return {
    discountedPrice: Number(afterExtra.toFixed(2)),
    savings: Number(savings.toFixed(2)),
    taxAmount: Number(tax.toFixed(2)),
    finalPrice: Number(finalPrice.toFixed(2)),
  };
}

export function calculateGst(amount: number, ratePct: number, mode: 'exclusive' | 'inclusive') {
  if (amount < 0 || ratePct < 0) throw new Error('Amount and GST rate cannot be negative.');
  if (mode === 'exclusive') {
    const gstAmount = (amount * ratePct) / 100;
    const total = amount + gstAmount;
    return {
      baseAmount: Number(amount.toFixed(2)),
      gstAmount: Number(gstAmount.toFixed(2)),
      halfGst: Number((gstAmount / 2).toFixed(2)),
      totalAmount: Number(total.toFixed(2)),
    };
  }
  const baseAmount = amount / (1 + ratePct / 100);
  const gstAmount = amount - baseAmount;
  return {
    baseAmount: Number(baseAmount.toFixed(2)),
    gstAmount: Number(gstAmount.toFixed(2)),
    halfGst: Number((gstAmount / 2).toFixed(2)),
    totalAmount: Number(amount.toFixed(2)),
  };
}

export function calculateLoan(principal: number, annualRatePct: number, months: number) {
  if (principal <= 0 || months <= 0 || annualRatePct < 0) {
    throw new Error('Principal and tenure must be positive numbers.');
  }
  const r = annualRatePct / 100 / 12;
  const emi =
    r === 0 ? principal / months : (principal * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1);
  const totalPayment = emi * months;
  const totalInterest = totalPayment - principal;

  // Yearly summary amortization schedule
  const schedule: { year: number; principalPaid: number; interestPaid: number; balance: number }[] = [];
  let balance = principal;
  const totalYears = Math.ceil(months / 12);
  for (let y = 1; y <= totalYears; y++) {
    let yearPrincipal = 0;
    let yearInterest = 0;
    const mCount = Math.min(12, months - (y - 1) * 12);
    for (let m = 0; m < mCount; m++) {
      const interest = balance * r;
      const princ = Math.min(balance, emi - interest);
      yearInterest += interest;
      yearPrincipal += princ;
      balance = Math.max(0, balance - princ);
    }
    schedule.push({
      year: y,
      principalPaid: Number(yearPrincipal.toFixed(2)),
      interestPaid: Number(yearInterest.toFixed(2)),
      balance: Number(balance.toFixed(2)),
    });
  }

  return {
    emi: Number(emi.toFixed(2)),
    totalInterest: Number(totalInterest.toFixed(2)),
    totalPayment: Number(totalPayment.toFixed(2)),
    schedule,
  };
}

export function calculateInterest(
  principal: number,
  annualRatePct: number,
  years: number,
  mode: 'simple' | 'compound',
  compoundsPerYear = 12,
) {
  if (principal < 0 || annualRatePct < 0 || years < 0) {
    throw new Error('Values cannot be negative.');
  }
  if (mode === 'simple') {
    const interest = (principal * annualRatePct * years) / 100;
    return { interest: Number(interest.toFixed(2)), total: Number((principal + interest).toFixed(2)) };
  }
  const n = Math.max(1, compoundsPerYear);
  const r = annualRatePct / 100;
  const total = principal * Math.pow(1 + r / n, n * years);
  return { interest: Number((total - principal).toFixed(2)), total: Number(total.toFixed(2)) };
}

export function calculateSalary(
  amount: number,
  period: 'hourly' | 'daily' | 'weekly' | 'biweekly' | 'monthly' | 'annual',
  hoursPerWeek = 40,
  taxPct = 0,
) {
  const daysPerWeek = 5;
  const weeksPerYear = 52;
  let annual = amount;
  if (period === 'hourly') annual = amount * hoursPerWeek * weeksPerYear;
  else if (period === 'daily') annual = amount * daysPerWeek * weeksPerYear;
  else if (period === 'weekly') annual = amount * weeksPerYear;
  else if (period === 'biweekly') annual = amount * 26;
  else if (period === 'monthly') annual = amount * 12;

  const netFactor = 1 - Math.min(100, Math.max(0, taxPct)) / 100;
  const build = (grossAnnual: number) => ({
    annual: Number(grossAnnual.toFixed(2)),
    monthly: Number((grossAnnual / 12).toFixed(2)),
    biweekly: Number((grossAnnual / 26).toFixed(2)),
    weekly: Number((grossAnnual / 52).toFixed(2)),
    daily: Number((grossAnnual / (daysPerWeek * weeksPerYear)).toFixed(2)),
    hourly: Number((grossAnnual / (hoursPerWeek * weeksPerYear)).toFixed(2)),
  });

  return {
    gross: build(annual),
    net: build(annual * netFactor),
    taxAnnual: Number((annual * (1 - netFactor)).toFixed(2)),
  };
}

export const GRADE_POINTS: Record<string, number> = {
  'A+': 4.0,
  A: 4.0,
  'A-': 3.7,
  'B+': 3.3,
  B: 3.0,
  'B-': 2.7,
  'C+': 2.3,
  C: 2.0,
  'C-': 1.7,
  'D+': 1.3,
  D: 1.0,
  F: 0.0,
};

export function calculateGpa(rows: { credits: number; gradePoint: number }[]) {
  let totalCredits = 0;
  let totalPoints = 0;
  for (const r of rows) {
    if (r.credits <= 0) continue;
    totalCredits += r.credits;
    totalPoints += r.credits * r.gradePoint;
  }
  return {
    totalCredits: Number(totalCredits.toFixed(2)),
    totalPoints: Number(totalPoints.toFixed(2)),
    gpa: totalCredits > 0 ? Number((totalPoints / totalCredits).toFixed(2)) : 0,
  };
}

export type UnitCategory = 'length' | 'weight' | 'temperature' | 'volume' | 'area' | 'speed' | 'data';

export const UNIT_DEFINITIONS: Record<
  UnitCategory,
  { label: string; units: { code: string; label: string; factor?: number }[] }
> = {
  length: {
    label: 'Length',
    units: [
      { code: 'm', label: 'Meters (m)', factor: 1 },
      { code: 'km', label: 'Kilometers (km)', factor: 1000 },
      { code: 'cm', label: 'Centimeters (cm)', factor: 0.01 },
      { code: 'mm', label: 'Millimeters (mm)', factor: 0.001 },
      { code: 'mi', label: 'Miles (mi)', factor: 1609.344 },
      { code: 'yd', label: 'Yards (yd)', factor: 0.9144 },
      { code: 'ft', label: 'Feet (ft)', factor: 0.3048 },
      { code: 'in', label: 'Inches (in)', factor: 0.0254 },
    ],
  },
  weight: {
    label: 'Weight / Mass',
    units: [
      { code: 'kg', label: 'Kilograms (kg)', factor: 1 },
      { code: 'g', label: 'Grams (g)', factor: 0.001 },
      { code: 'mg', label: 'Milligrams (mg)', factor: 0.000001 },
      { code: 't', label: 'Metric Tons (t)', factor: 1000 },
      { code: 'lb', label: 'Pounds (lb)', factor: 0.45359237 },
      { code: 'oz', label: 'Ounces (oz)', factor: 0.028349523125 },
    ],
  },
  temperature: {
    label: 'Temperature',
    units: [
      { code: 'c', label: 'Celsius (°C)' },
      { code: 'f', label: 'Fahrenheit (°F)' },
      { code: 'k', label: 'Kelvin (K)' },
    ],
  },
  volume: {
    label: 'Volume',
    units: [
      { code: 'l', label: 'Liters (L)', factor: 1 },
      { code: 'ml', label: 'Milliliters (mL)', factor: 0.001 },
      { code: 'gal', label: 'US Gallons (gal)', factor: 3.785411784 },
      { code: 'qt', label: 'US Quarts (qt)', factor: 0.946352946 },
      { code: 'cup', label: 'US Cups', factor: 0.2365882365 },
      { code: 'floz', label: 'Fluid Ounces (fl oz)', factor: 0.0295735296 },
    ],
  },
  area: {
    label: 'Area',
    units: [
      { code: 'sqm', label: 'Square Meters (m²)', factor: 1 },
      { code: 'sqkm', label: 'Square Kilometers (km²)', factor: 1e6 },
      { code: 'sqft', label: 'Square Feet (ft²)', factor: 0.09290304 },
      { code: 'acre', label: 'Acres', factor: 4046.8564224 },
      { code: 'ha', label: 'Hectares (ha)', factor: 10000 },
    ],
  },
  speed: {
    label: 'Speed',
    units: [
      { code: 'mps', label: 'Meters/second (m/s)', factor: 1 },
      { code: 'kmh', label: 'Kilometers/hour (km/h)', factor: 1 / 3.6 },
      { code: 'mph', label: 'Miles/hour (mph)', factor: 0.44704 },
      { code: 'knot', label: 'Knots (kn)', factor: 0.514444 },
    ],
  },
  data: {
    label: 'Digital Storage',
    units: [
      { code: 'b', label: 'Bytes (B)', factor: 1 },
      { code: 'kb', label: 'Kilobytes (KB)', factor: 1024 },
      { code: 'mb', label: 'Megabytes (MB)', factor: 1024 ** 2 },
      { code: 'gb', label: 'Gigabytes (GB)', factor: 1024 ** 3 },
      { code: 'tb', label: 'Terabytes (TB)', factor: 1024 ** 4 },
    ],
  },
};

export function convertUnit(category: UnitCategory, value: number, from: string, to: string): number {
  if (category === 'temperature') {
    let celsius = value;
    if (from === 'f') celsius = ((value - 32) * 5) / 9;
    else if (from === 'k') celsius = value - 273.15;

    if (to === 'c') return Number(celsius.toFixed(6));
    if (to === 'f') return Number(((celsius * 9) / 5 + 32).toFixed(6));
    return Number((celsius + 273.15).toFixed(6));
  }
  const units = UNIT_DEFINITIONS[category].units;
  const fUnit = units.find((u) => u.code === from);
  const tUnit = units.find((u) => u.code === to);
  if (!fUnit?.factor || !tUnit?.factor) throw new Error('Invalid unit selection.');
  return Number(((value * fUnit.factor) / tUnit.factor).toPrecision(10));
}

export const REFERENCE_RATES_USD: Record<string, { name: string; rate: number }> = {
  USD: { name: 'US Dollar', rate: 1 },
  EUR: { name: 'Euro', rate: 0.92 },
  GBP: { name: 'British Pound', rate: 0.79 },
  PKR: { name: 'Pakistani Rupee', rate: 278.5 },
  INR: { name: 'Indian Rupee', rate: 84.1 },
  AED: { name: 'UAE Dirham', rate: 3.6725 },
  SAR: { name: 'Saudi Riyal', rate: 3.75 },
  CAD: { name: 'Canadian Dollar', rate: 1.39 },
  AUD: { name: 'Australian Dollar', rate: 1.52 },
  JPY: { name: 'Japanese Yen', rate: 152.3 },
  CNY: { name: 'Chinese Yuan', rate: 7.23 },
  CHF: { name: 'Swiss Franc', rate: 0.88 },
  SGD: { name: 'Singapore Dollar', rate: 1.34 },
  TRY: { name: 'Turkish Lira', rate: 34.4 },
};
