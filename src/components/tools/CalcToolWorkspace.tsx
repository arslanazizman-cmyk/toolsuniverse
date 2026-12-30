import { useMemo, useState } from 'react';
import { ArrowLeftRight, Plus, RefreshCw, Trash2 } from 'lucide-react';
import type { ToolItem } from '../../data/toolsCatalog';
import {
  addDaysToDate,
  calculateAge,
  calculateBmi,
  calculateDateDifference,
  calculateDiscount,
  calculateGpa,
  calculateGst,
  calculateInterest,
  calculateLoan,
  calculatePercentageChange,
  calculatePercentageOf,
  calculateSalary,
  calculateWhatPercent,
  convertUnit,
  evaluateScientific,
  GRADE_POINTS,
  REFERENCE_RATES_USD,
  UNIT_DEFINITIONS,
  type UnitCategory,
} from '../../utils/calcEngine';

const inputCls =
  'w-full rounded-xl border border-[#DCDCDC] bg-white px-4 py-2.5 text-sm text-[#1A1A1A] tabular-nums focus:border-[#D71920] focus:outline-none focus:ring-2 focus:ring-[#D71920]/15';

function StatBox({ label, value, highlight = false }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className={`rounded-xl p-4 ${highlight ? 'bg-[#FDF2F2] border border-[#D71920]/25' : 'bg-[#F5F5F5]'}`}>
      <p className="text-xs font-medium text-[#595959]">{label}</p>
      <p className={`mt-1 font-display text-2xl font-bold tabular-nums ${highlight ? 'text-[#D71920]' : 'text-[#1A1A1A]'}`}>
        {value}
      </p>
    </div>
  );
}

// ---------- AGE ----------
function AgeCalculator() {
  const today = new Date().toISOString().slice(0, 10);
  const [dob, setDob] = useState('1998-05-15');
  const [asOf, setAsOf] = useState(today);
  const res = useMemo(() => {
    try {
      return { data: calculateAge(dob, asOf), error: null as string | null };
    } catch (e) {
      return { data: null, error: e instanceof Error ? e.message : 'Invalid dates.' };
    }
  }, [dob, asOf]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="dob" className="mb-1.5 block text-sm font-semibold text-[#1A1A1A]">Date of Birth</label>
          <input id="dob" type="date" value={dob} onChange={(e) => setDob(e.target.value)} className={inputCls} />
        </div>
        <div>
          <label htmlFor="asof" className="mb-1.5 block text-sm font-semibold text-[#1A1A1A]">Age at Date</label>
          <input id="asof" type="date" value={asOf} onChange={(e) => setAsOf(e.target.value)} className={inputCls} />
        </div>
      </div>
      {res.error && <p role="alert" className="text-sm text-[#A50F17]">{res.error}</p>}
      {res.data && (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <StatBox highlight label="Exact Age" value={`${res.data.years}y ${res.data.months}m ${res.data.days}d`} />
          <StatBox label="Total Months" value={res.data.totalMonths.toLocaleString()} />
          <StatBox label="Total Days" value={res.data.totalDays.toLocaleString()} />
          <StatBox label="Next Birthday" value={`${res.data.daysUntilBirthday} days`} />
        </div>
      )}
    </div>
  );
}

// ---------- BMI ----------
function BmiCalculator() {
  const [unit, setUnit] = useState<'metric' | 'imperial'>('metric');
  const [weightKg, setWeightKg] = useState(70);
  const [heightCm, setHeightCm] = useState(175);
  const [weightLb, setWeightLb] = useState(154);
  const [heightFt, setHeightFt] = useState(5);
  const [heightIn, setHeightIn] = useState(9);

  const res = useMemo(() => {
    try {
      const kg = unit === 'metric' ? weightKg : weightLb * 0.45359237;
      const cm = unit === 'metric' ? heightCm : (heightFt * 12 + heightIn) * 2.54;
      return { data: calculateBmi(kg, cm), error: null as string | null };
    } catch (e) {
      return { data: null, error: e instanceof Error ? e.message : 'Invalid input.' };
    }
  }, [unit, weightKg, heightCm, weightLb, heightFt, heightIn]);

  return (
    <div className="space-y-6">
      <div className="flex gap-2">
        {(['metric', 'imperial'] as const).map((u) => (
          <button
            key={u}
            type="button"
            onClick={() => setUnit(u)}
            className={`min-h-[40px] rounded-lg px-4 text-sm font-semibold capitalize ${
              unit === u ? 'bg-[#D71920] text-white' : 'bg-[#F5F5F5] text-[#333333]'
            }`}
          >
            {u}
          </button>
        ))}
      </div>

      {unit === 'metric' ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="bmi-kg" className="mb-1.5 block text-sm font-semibold text-[#1A1A1A]">Weight (kg)</label>
            <input id="bmi-kg" type="number" min={1} value={weightKg} onChange={(e) => setWeightKg(Number(e.target.value))} className={inputCls} />
          </div>
          <div>
            <label htmlFor="bmi-cm" className="mb-1.5 block text-sm font-semibold text-[#1A1A1A]">Height (cm)</label>
            <input id="bmi-cm" type="number" min={1} value={heightCm} onChange={(e) => setHeightCm(Number(e.target.value))} className={inputCls} />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="bmi-lb" className="mb-1.5 block text-sm font-semibold text-[#1A1A1A]">Weight (lb)</label>
            <input id="bmi-lb" type="number" min={1} value={weightLb} onChange={(e) => setWeightLb(Number(e.target.value))} className={inputCls} />
          </div>
          <div>
            <label htmlFor="bmi-ft" className="mb-1.5 block text-sm font-semibold text-[#1A1A1A]">Height (ft)</label>
            <input id="bmi-ft" type="number" min={0} value={heightFt} onChange={(e) => setHeightFt(Number(e.target.value))} className={inputCls} />
          </div>
          <div>
            <label htmlFor="bmi-in" className="mb-1.5 block text-sm font-semibold text-[#1A1A1A]">Inches</label>
            <input id="bmi-in" type="number" min={0} max={11} value={heightIn} onChange={(e) => setHeightIn(Number(e.target.value))} className={inputCls} />
          </div>
        </div>
      )}

      {res.error && <p role="alert" className="text-sm text-[#A50F17]">{res.error}</p>}
      {res.data && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatBox highlight label="Your BMI" value={String(res.data.bmi)} />
          <StatBox label="Category" value={res.data.category} />
          <StatBox label="Healthy Weight Range" value={`${res.data.minHealthyKg}–${res.data.maxHealthyKg} kg`} />
        </div>
      )}
    </div>
  );
}

// ---------- PERCENTAGE ----------
function PercentageCalculator() {
  const [p1, setP1] = useState('15');
  const [v1, setV1] = useState('200');
  const [p2, setP2] = useState('45');
  const [v2, setV2] = useState('180');
  const [f3, setF3] = useState('120');
  const [t3, setT3] = useState('150');

  const r1 = calculatePercentageOf(Number(p1) || 0, Number(v1) || 0);
  const r2 = Number(v2) ? calculateWhatPercent(Number(p2) || 0, Number(v2)) : null;
  const r3 = Number(f3) ? calculatePercentageChange(Number(f3), Number(t3) || 0) : null;

  return (
    <div className="space-y-5">
      <div className="rounded-xl bg-[#F5F5F5] p-5">
        <p className="mb-3 text-sm font-semibold text-[#1A1A1A]">1. X is what percent of Y?</p>
        <div className="flex flex-wrap items-center gap-3">
          <input aria-label="Part value" type="number" value={p2} onChange={(e) => setP2(e.target.value)} className="w-28 rounded-lg border border-[#DCDCDC] bg-white px-3 py-2 text-sm tabular-nums" />
          <span className="text-sm text-[#595959]">is what % of</span>
          <input aria-label="Whole value" type="number" value={v2} onChange={(e) => setV2(e.target.value)} className="w-32 rounded-lg border border-[#DCDCDC] bg-white px-3 py-2 text-sm tabular-nums" />
          <span className="text-sm text-[#595959]">=</span>
          <span data-testid="pct-result-1" className="font-display text-2xl font-bold text-[#D71920] tabular-nums">
            {r2 !== null ? `${Number(r2.toFixed(4))}%` : '—'}
          </span>
        </div>
      </div>

      <div className="rounded-xl bg-[#F5F5F5] p-5">
        <p className="mb-3 text-sm font-semibold text-[#1A1A1A]">2. What is X% of Y?</p>
        <div className="flex flex-wrap items-center gap-3">
          <input aria-label="Percentage X" type="number" value={p1} onChange={(e) => setP1(e.target.value)} className="w-28 rounded-lg border border-[#DCDCDC] bg-white px-3 py-2 text-sm tabular-nums" />
          <span className="text-sm text-[#595959]">% of</span>
          <input aria-label="Base value Y" type="number" value={v1} onChange={(e) => setV1(e.target.value)} className="w-32 rounded-lg border border-[#DCDCDC] bg-white px-3 py-2 text-sm tabular-nums" />
          <span className="text-sm text-[#595959]">=</span>
          <span data-testid="pct-result-2" className="font-display text-2xl font-bold text-[#D71920] tabular-nums">
            {Number(r1.toFixed(6))}
          </span>
        </div>
      </div>

      <div className="rounded-xl bg-[#F5F5F5] p-5">
        <p className="mb-3 text-sm font-semibold text-[#1A1A1A]">3. Percentage Increase / Decrease</p>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm text-[#595959]">From</span>
          <input aria-label="Initial value" type="number" value={f3} onChange={(e) => setF3(e.target.value)} className="w-28 rounded-lg border border-[#DCDCDC] bg-white px-3 py-2 text-sm tabular-nums" />
          <span className="text-sm text-[#595959]">to</span>
          <input aria-label="New value" type="number" value={t3} onChange={(e) => setT3(e.target.value)} className="w-28 rounded-lg border border-[#DCDCDC] bg-white px-3 py-2 text-sm tabular-nums" />
          <span className="text-sm text-[#595959]">=</span>
          <span className="font-display text-2xl font-bold text-[#D71920] tabular-nums">
            {r3 !== null ? `${r3 > 0 ? '+' : ''}${Number(r3.toFixed(2))}%` : '—'}
          </span>
        </div>
      </div>
    </div>
  );
}

// ---------- SCIENTIFIC ----------
function ScientificCalculator() {
  const [expr, setExpr] = useState('sin(30) + sqrt(16)');
  const [mode, setMode] = useState<'DEG' | 'RAD'>('DEG');
  const [output, setOutput] = useState('4.5');
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<{ e: string; r: string }[]>([]);

  function evaluate(nextExpr = expr) {
    try {
      setError(null);
      const val = evaluateScientific(nextExpr, mode);
      const rStr = String(val);
      setOutput(rStr);
      setHistory((prev) => [{ e: nextExpr, r: rStr }, ...prev.slice(0, 7)]);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Invalid expression.');
    }
  }

  const keys = [
    'sin(', 'cos(', 'tan(', 'log(', 'ln(',
    'sqrt(', '^', '(', ')', 'π',
    '7', '8', '9', '÷', 'C',
    '4', '5', '6', '×', '⌫',
    '1', '2', '3', '−', '!',
    '0', '.', '%', '+', '=',
  ];

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="space-y-4 lg:col-span-7">
        <div className="rounded-xl border border-[#E5E5E5] bg-[#1A1A1A] p-5 text-white">
          <div className="mb-2 flex items-center justify-between">
            <div className="flex gap-1.5">
              {(['DEG', 'RAD'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  className={`rounded px-2.5 py-1 text-xs font-semibold ${
                    mode === m ? 'bg-[#D71920] text-white' : 'bg-white/10 text-white/70 hover:text-white'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
            <span className="font-mono text-xs text-white/60">Scientific Mode</span>
          </div>
          <input
            aria-label="Calculator expression"
            value={expr}
            onChange={(e) => setExpr(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') evaluate();
            }}
            className="w-full bg-transparent text-right font-mono text-lg text-white/85 focus:outline-none"
          />
          <p className="mt-2 text-right font-mono text-3xl font-bold tabular-nums text-white">
            {error ? 'Error' : output}
          </p>
        </div>

        {error && <p role="alert" className="text-xs text-[#A50F17]">{error}</p>}

        <div className="grid grid-cols-5 gap-2">
          {keys.map((key) => {
            const isEq = key === '=';
            const isClear = key === 'C' || key === '⌫';
            return (
              <button
                key={key}
                type="button"
                onClick={() => {
                  if (key === '=') evaluate();
                  else if (key === 'C') {
                    setExpr('');
                    setOutput('0');
                    setError(null);
                  } else if (key === '⌫') setExpr((p) => p.slice(0, -1));
                  else setExpr((p) => p + key);
                }}
                className={`min-h-[46px] rounded-lg font-mono text-sm font-semibold transition-colors ${
                  isEq
                    ? 'bg-[#D71920] text-white hover:bg-[#A50F17]'
                    : isClear
                      ? 'bg-[#FDF2F2] text-[#D71920] hover:bg-[#FCE4E4]'
                      : 'bg-[#F5F5F5] text-[#1A1A1A] hover:bg-[#E8E8E8]'
                }`}
              >
                {key}
              </button>
            );
          })}
        </div>
      </div>

      <div className="rounded-xl border border-[#E5E5E5] bg-[#F5F5F5] p-5 lg:col-span-5">
        <h3 className="text-sm font-semibold text-[#1A1A1A]">Calculation History</h3>
        {history.length === 0 ? (
          <p className="mt-3 text-sm text-[#595959]">Press = or Enter to save calculations here.</p>
        ) : (
          <ul className="mt-3 divide-y divide-[#E5E5E5]">
            {history.map((item, idx) => (
              <li key={idx} className="py-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setExpr(item.e);
                    setOutput(item.r);
                  }}
                  className="w-full text-left hover:text-[#D71920]"
                >
                  <p className="font-mono text-xs text-[#595959]">{item.e}</p>
                  <p className="font-mono text-base font-bold text-[#1A1A1A] tabular-nums">= {item.r}</p>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

// ---------- DATE ----------
function DateCalculator() {
  const today = new Date().toISOString().slice(0, 10);
  const [start, setStart] = useState(today);
  const [end, setEnd] = useState('2027-01-31');
  const [offsetDays, setOffsetDays] = useState(30);
  const [op, setOp] = useState<'add' | 'sub'>('add');

  const diffRes = useMemo(() => {
    try {
      return calculateDateDifference(start, end);
    } catch {
      return null;
    }
  }, [start, end]);

  const offsetRes = useMemo(() => {
    try {
      return addDaysToDate(start, op === 'add' ? offsetDays : -offsetDays);
    } catch {
      return null;
    }
  }, [start, offsetDays, op]);

  return (
    <div className="space-y-8">
      <div className="space-y-4">
        <h3 className="text-base font-semibold text-[#1A1A1A]">Days Between Two Dates</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="d-start" className="mb-1 block text-xs font-semibold text-[#595959]">Start Date</label>
            <input id="d-start" type="date" value={start} onChange={(e) => setStart(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label htmlFor="d-end" className="mb-1 block text-xs font-semibold text-[#595959]">End Date</label>
            <input id="d-end" type="date" value={end} onChange={(e) => setEnd(e.target.value)} className={inputCls} />
          </div>
        </div>
        {diffRes && (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <StatBox highlight label="Total Days" value={diffRes.totalDays.toLocaleString()} />
            <StatBox label="Weeks + Days" value={`${diffRes.weeks}w ${diffRes.remDays}d`} />
            <StatBox label="Weekdays (Mon–Fri)" value={diffRes.weekdays.toLocaleString()} />
            <StatBox label="Total Hours" value={diffRes.hours.toLocaleString()} />
          </div>
        )}
      </div>

      <div className="space-y-4 border-t border-[#E5E5E5] pt-6">
        <h3 className="text-base font-semibold text-[#1A1A1A]">Add or Subtract Days</h3>
        <div className="flex flex-wrap items-center gap-3">
          <select value={op} onChange={(e) => setOp(e.target.value as 'add' | 'sub')} aria-label="Operation" className="rounded-xl border border-[#DCDCDC] bg-white px-4 py-2.5 text-sm">
            <option value="add">Add</option>
            <option value="sub">Subtract</option>
          </select>
          <input type="number" min={0} value={offsetDays} onChange={(e) => setOffsetDays(Number(e.target.value) || 0)} aria-label="Days offset" className="w-28 rounded-xl border border-[#DCDCDC] px-4 py-2.5 text-sm tabular-nums" />
          <span className="text-sm text-[#595959]">days from {start} =</span>
          <span className="font-display text-xl font-bold text-[#D71920] tabular-nums">{offsetRes || '—'}</span>
        </div>
      </div>
    </div>
  );
}

// ---------- TIME ----------
function TimeCalculator() {
  const [h1, setH1] = useState(2);
  const [m1, setM1] = useState(45);
  const [s1, setS1] = useState(30);
  const [h2, setH2] = useState(1);
  const [m2, setM2] = useState(30);
  const [s2, setS2] = useState(45);
  const [op, setOp] = useState<'add' | 'sub'>('add');

  const t1 = h1 * 3600 + m1 * 60 + s1;
  const t2 = h2 * 3600 + m2 * 60 + s2;
  const totalSec = op === 'add' ? t1 + t2 : t1 - t2;
  const neg = totalSec < 0;
  const abs = Math.abs(totalSec);
  const rh = Math.floor(abs / 3600);
  const rm = Math.floor((abs % 3600) / 60);
  const rs = abs % 60;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-xl bg-[#F5F5F5] p-4 space-y-3">
          <p className="text-sm font-semibold text-[#1A1A1A]">First Duration</p>
          <div className="grid grid-cols-3 gap-2">
            <div><label className="text-xs text-[#595959]">Hours</label><input type="number" min={0} value={h1} onChange={(e) => setH1(Number(e.target.value) || 0)} className={inputCls} /></div>
            <div><label className="text-xs text-[#595959]">Minutes</label><input type="number" min={0} value={m1} onChange={(e) => setM1(Number(e.target.value) || 0)} className={inputCls} /></div>
            <div><label className="text-xs text-[#595959]">Seconds</label><input type="number" min={0} value={s1} onChange={(e) => setS1(Number(e.target.value) || 0)} className={inputCls} /></div>
          </div>
        </div>
        <div className="rounded-xl bg-[#F5F5F5] p-4 space-y-3">
          <p className="text-sm font-semibold text-[#1A1A1A]">Second Duration</p>
          <div className="grid grid-cols-3 gap-2">
            <div><label className="text-xs text-[#595959]">Hours</label><input type="number" min={0} value={h2} onChange={(e) => setH2(Number(e.target.value) || 0)} className={inputCls} /></div>
            <div><label className="text-xs text-[#595959]">Minutes</label><input type="number" min={0} value={m2} onChange={(e) => setM2(Number(e.target.value) || 0)} className={inputCls} /></div>
            <div><label className="text-xs text-[#595959]">Seconds</label><input type="number" min={0} value={s2} onChange={(e) => setS2(Number(e.target.value) || 0)} className={inputCls} /></div>
          </div>
        </div>
      </div>

      <div className="flex gap-2">
        {(['add', 'sub'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setOp(m)}
            className={`min-h-[40px] rounded-lg px-5 text-sm font-semibold ${
              op === m ? 'bg-[#D71920] text-white' : 'bg-[#F5F5F5] text-[#333333]'
            }`}
          >
            {m === 'add' ? 'Add (+)' : 'Subtract (−)'}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatBox highlight label="Result Duration" value={`${neg ? '−' : ''}${rh}h ${rm}m ${rs}s`} />
        <StatBox label="Decimal Hours" value={`${(totalSec / 3600).toFixed(2)} hrs`} />
        <StatBox label="Total Minutes" value={`${(totalSec / 60).toFixed(1)} min`} />
      </div>
    </div>
  );
}

// ---------- DISCOUNT ----------
function DiscountCalculator() {
  const [price, setPrice] = useState(120);
  const [disc, setDisc] = useState(25);
  const [extra, setExtra] = useState(0);
  const [tax, setTax] = useState(0);
  const res = calculateDiscount(Math.max(0, price), disc, extra, tax);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <div><label className="mb-1 block text-xs font-semibold text-[#595959]">Original Price</label><input type="number" min={0} value={price} onChange={(e) => setPrice(Number(e.target.value) || 0)} className={inputCls} /></div>
        <div><label className="mb-1 block text-xs font-semibold text-[#595959]">Discount (%)</label><input type="number" min={0} max={100} value={disc} onChange={(e) => setDisc(Number(e.target.value) || 0)} className={inputCls} /></div>
        <div><label className="mb-1 block text-xs font-semibold text-[#595959]">Extra Coupon (%)</label><input type="number" min={0} max={100} value={extra} onChange={(e) => setExtra(Number(e.target.value) || 0)} className={inputCls} /></div>
        <div><label className="mb-1 block text-xs font-semibold text-[#595959]">Sales Tax (%)</label><input type="number" min={0} max={100} value={tax} onChange={(e) => setTax(Number(e.target.value) || 0)} className={inputCls} /></div>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatBox highlight label="Final Price" value={res.finalPrice.toFixed(2)} />
        <StatBox label="You Save" value={res.savings.toFixed(2)} />
        <StatBox label="Tax Added" value={res.taxAmount.toFixed(2)} />
      </div>
    </div>
  );
}

// ---------- GST ----------
function GstCalculator() {
  const [amount, setAmount] = useState(1000);
  const [rate, setRate] = useState(18);
  const [mode, setMode] = useState<'exclusive' | 'inclusive'>('exclusive');
  const res = calculateGst(Math.max(0, amount), Math.max(0, rate), mode);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {([
          ['exclusive', 'Add GST (Exclusive)'],
          ['inclusive', 'Remove GST (Inclusive)'],
        ] as const).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setMode(id)}
            className={`min-h-[40px] rounded-lg px-4 text-sm font-semibold ${
              mode === id ? 'bg-[#D71920] text-white' : 'bg-[#F5F5F5] text-[#333333]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div><label className="mb-1 block text-xs font-semibold text-[#595959]">Amount</label><input type="number" min={0} value={amount} onChange={(e) => setAmount(Number(e.target.value) || 0)} className={inputCls} /></div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#595959]">GST Rate (%)</label>
          <input type="number" min={0} step="0.5" value={rate} onChange={(e) => setRate(Number(e.target.value) || 0)} className={inputCls} />
          <div className="mt-2 flex flex-wrap gap-2">
            {[5, 12, 15, 17, 18, 28].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRate(r)}
                className={`rounded px-2.5 py-1 text-xs font-semibold ${rate === r ? 'bg-[#D71920] text-white' : 'bg-[#F5F5F5] text-[#333333]'}`}
              >
                {r}%
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatBox label="Net Amount" value={res.baseAmount.toFixed(2)} />
        <StatBox label="Total GST" value={res.gstAmount.toFixed(2)} />
        <StatBox label="CGST / SGST (each)" value={res.halfGst.toFixed(2)} />
        <StatBox highlight label="Grand Total" value={res.totalAmount.toFixed(2)} />
      </div>
    </div>
  );
}

// ---------- LOAN ----------
function LoanCalculator() {
  const [principal, setPrincipal] = useState(25000);
  const [rate, setRate] = useState(7.5);
  const [months, setMonths] = useState(60);

  const res = useMemo(() => {
    try {
      return calculateLoan(principal, rate, months);
    } catch {
      return null;
    }
  }, [principal, rate, months]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div><label className="mb-1 block text-xs font-semibold text-[#595959]">Loan Principal</label><input type="number" min={1} value={principal} onChange={(e) => setPrincipal(Number(e.target.value) || 0)} className={inputCls} /></div>
        <div><label className="mb-1 block text-xs font-semibold text-[#595959]">Annual Interest (%)</label><input type="number" min={0} step="0.1" value={rate} onChange={(e) => setRate(Number(e.target.value) || 0)} className={inputCls} /></div>
        <div><label className="mb-1 block text-xs font-semibold text-[#595959]">Tenure (Months)</label><input type="number" min={1} max={480} value={months} onChange={(e) => setMonths(Number(e.target.value) || 1)} className={inputCls} /></div>
      </div>

      {res && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatBox highlight label="Monthly Payment (EMI)" value={res.emi.toLocaleString()} />
            <StatBox label="Total Interest" value={res.totalInterest.toLocaleString()} />
            <StatBox label="Total Repayment" value={res.totalPayment.toLocaleString()} />
          </div>

          <div className="overflow-x-auto rounded-xl border border-[#E5E5E5]">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F5F5F5] text-xs font-semibold text-[#595959]">
                <tr>
                  <th className="px-4 py-3">Year</th>
                  <th className="px-4 py-3 text-right">Principal Paid</th>
                  <th className="px-4 py-3 text-right">Interest Paid</th>
                  <th className="px-4 py-3 text-right">Remaining Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E5E5] bg-white tabular-nums">
                {res.schedule.map((row) => (
                  <tr key={row.year}>
                    <td className="px-4 py-2.5 font-medium text-[#1A1A1A]">Year {row.year}</td>
                    <td className="px-4 py-2.5 text-right">{row.principalPaid.toLocaleString()}</td>
                    <td className="px-4 py-2.5 text-right">{row.interestPaid.toLocaleString()}</td>
                    <td className="px-4 py-2.5 text-right font-semibold">{row.balance.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

// ---------- INTEREST ----------
function InterestCalculator() {
  const [mode, setMode] = useState<'simple' | 'compound'>('compound');
  const [principal, setPrincipal] = useState(5000);
  const [rate, setRate] = useState(6);
  const [years, setYears] = useState(5);
  const [freq, setFreq] = useState(12);
  const res = calculateInterest(Math.max(0, principal), Math.max(0, rate), Math.max(0, years), mode, freq);

  return (
    <div className="space-y-6">
      <div className="flex gap-2">
        {(['simple', 'compound'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={`min-h-[40px] rounded-lg px-4 text-sm font-semibold capitalize ${
              mode === m ? 'bg-[#D71920] text-white' : 'bg-[#F5F5F5] text-[#333333]'
            }`}
          >
            {m} Interest
          </button>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div><label className="mb-1 block text-xs font-semibold text-[#595959]">Principal</label><input type="number" min={0} value={principal} onChange={(e) => setPrincipal(Number(e.target.value) || 0)} className={inputCls} /></div>
        <div><label className="mb-1 block text-xs font-semibold text-[#595959]">Annual Rate (%)</label><input type="number" min={0} step="0.1" value={rate} onChange={(e) => setRate(Number(e.target.value) || 0)} className={inputCls} /></div>
        <div><label className="mb-1 block text-xs font-semibold text-[#595959]">Time (Years)</label><input type="number" min={0} step="0.5" value={years} onChange={(e) => setYears(Number(e.target.value) || 0)} className={inputCls} /></div>
        {mode === 'compound' && (
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#595959]">Compounding</label>
            <select value={freq} onChange={(e) => setFreq(Number(e.target.value))} className={inputCls}>
              <option value={1}>Yearly</option>
              <option value={2}>Semi-annually</option>
              <option value={4}>Quarterly</option>
              <option value={12}>Monthly</option>
              <option value={365}>Daily</option>
            </select>
          </div>
        )}
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatBox label="Principal" value={principal.toLocaleString()} />
        <StatBox label="Interest Earned" value={res.interest.toLocaleString()} />
        <StatBox highlight label="Final Balance" value={res.total.toLocaleString()} />
      </div>
    </div>
  );
}

// ---------- SALARY ----------
function SalaryCalculator() {
  const [amount, setAmount] = useState(5000);
  const [period, setPeriod] = useState<'hourly' | 'daily' | 'weekly' | 'biweekly' | 'monthly' | 'annual'>('monthly');
  const [hours, setHours] = useState(40);
  const [tax, setTax] = useState(15);
  const res = calculateSalary(Math.max(0, amount), period, Math.max(1, hours), tax);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <div><label className="mb-1 block text-xs font-semibold text-[#595959]">Pay Amount</label><input type="number" min={0} value={amount} onChange={(e) => setAmount(Number(e.target.value) || 0)} className={inputCls} /></div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#595959]">Pay Period</label>
          <select value={period} onChange={(e) => setPeriod(e.target.value as typeof period)} className={inputCls}>
            <option value="hourly">Hourly</option>
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="biweekly">Bi-weekly</option>
            <option value="monthly">Monthly</option>
            <option value="annual">Annual</option>
          </select>
        </div>
        <div><label className="mb-1 block text-xs font-semibold text-[#595959]">Hours / Week</label><input type="number" min={1} max={120} value={hours} onChange={(e) => setHours(Number(e.target.value) || 40)} className={inputCls} /></div>
        <div><label className="mb-1 block text-xs font-semibold text-[#595959]">Est. Tax (%)</label><input type="number" min={0} max={80} value={tax} onChange={(e) => setTax(Number(e.target.value) || 0)} className={inputCls} /></div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[#E5E5E5]">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#F5F5F5] text-xs font-semibold text-[#595959]">
            <tr>
              <th className="px-4 py-3">Frequency</th>
              <th className="px-4 py-3 text-right">Gross Pay</th>
              <th className="px-4 py-3 text-right">Net Pay (after {tax}% tax)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E5E5] bg-white tabular-nums">
            {([
              ['Hourly', res.gross.hourly, res.net.hourly],
              ['Daily', res.gross.daily, res.net.daily],
              ['Weekly', res.gross.weekly, res.net.weekly],
              ['Bi-weekly', res.gross.biweekly, res.net.biweekly],
              ['Monthly', res.gross.monthly, res.net.monthly],
              ['Annual', res.gross.annual, res.net.annual],
            ] as const).map(([label, g, n]) => (
              <tr key={label}>
                <td className="px-4 py-2.5 font-medium text-[#1A1A1A]">{label}</td>
                <td className="px-4 py-2.5 text-right">{g.toLocaleString()}</td>
                <td className="px-4 py-2.5 text-right font-semibold text-[#D71920]">{n.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ---------- CURRENCY ----------
function CurrencyConverter() {
  const [amount, setAmount] = useState(100);
  const [from, setFrom] = useState('USD');
  const [to, setTo] = useState('EUR');
  const [rates, setRates] = useState<Record<string, number>>(() =>
    Object.fromEntries(Object.entries(REFERENCE_RATES_USD).map(([k, v]) => [k, v.rate])),
  );
  const [rateNote, setRateNote] = useState('Showing indicative offline reference rates. Click Refresh Live Rates when online.');
  const [loading, setLoading] = useState(false);

  const unitRate = (rates[to] || 1) / (rates[from] || 1);
  const converted = amount * unitRate;

  async function refreshLive() {
    setLoading(true);
    try {
      const resp = await fetch('https://open.er-api.com/v6/latest/USD');
      if (!resp.ok) throw new Error('Live rate endpoint unreachable.');
      const json = (await resp.json()) as { rates?: Record<string, number>; time_last_update_utc?: string };
      if (json.rates) {
        const next: Record<string, number> = { ...rates };
        for (const code of Object.keys(REFERENCE_RATES_USD)) {
          if (json.rates[code]) next[code] = json.rates[code];
        }
        setRates(next);
        setRateNote(`Live rates updated (${json.time_last_update_utc || 'latest'}).`);
      }
    } catch {
      setRateNote('Could not reach live rate server in this environment. Continuing with offline reference rates.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 items-end gap-4 md:grid-cols-12">
        <div className="md:col-span-3">
          <label className="mb-1 block text-xs font-semibold text-[#595959]">Amount</label>
          <input type="number" min={0} value={amount} onChange={(e) => setAmount(Number(e.target.value) || 0)} className={inputCls} />
        </div>
        <div className="md:col-span-4">
          <label className="mb-1 block text-xs font-semibold text-[#595959]">From</label>
          <select value={from} onChange={(e) => setFrom(e.target.value)} className={inputCls}>
            {Object.entries(REFERENCE_RATES_USD).map(([code, meta]) => (
              <option key={code} value={code}>{code} — {meta.name}</option>
            ))}
          </select>
        </div>
        <div className="flex justify-center md:col-span-1">
          <button
            type="button"
            aria-label="Swap currencies"
            onClick={() => {
              setFrom(to);
              setTo(from);
            }}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#DCDCDC] bg-white text-[#D71920] hover:bg-[#FDF2F2]"
          >
            <ArrowLeftRight className="h-4 w-4" />
          </button>
        </div>
        <div className="md:col-span-4">
          <label className="mb-1 block text-xs font-semibold text-[#595959]">To</label>
          <select value={to} onChange={(e) => setTo(e.target.value)} className={inputCls}>
            {Object.entries(REFERENCE_RATES_USD).map(([code, meta]) => (
              <option key={code} value={code}>{code} — {meta.name}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#D71920]/25 bg-[#FDF2F2] p-6 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm text-[#595959] tabular-nums">{amount.toLocaleString()} {from} =</p>
          <p className="mt-1 font-display text-3xl font-bold text-[#D71920] tabular-nums">
            {converted.toLocaleString(undefined, { maximumFractionDigits: 4 })} {to}
          </p>
          <p className="mt-1 text-xs text-[#595959] tabular-nums">1 {from} = {unitRate.toFixed(4)} {to}</p>
        </div>
        <button
          type="button"
          disabled={loading}
          onClick={refreshLive}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#D71920] px-4 py-2 text-sm font-semibold text-white hover:bg-[#A50F17] disabled:opacity-50 whitespace-nowrap"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          {loading ? 'Refreshing...' : 'Refresh Live Rates'}
        </button>
      </div>
      <p className="text-xs text-[#595959]">{rateNote}</p>
    </div>
  );
}

// ---------- UNIT CONVERTER ----------
function UnitConverter() {
  const [cat, setCat] = useState<UnitCategory>('length');
  const [value, setValue] = useState(1);
  const [from, setFrom] = useState('km');
  const [to, setTo] = useState('mi');

  function changeCat(next: UnitCategory) {
    setCat(next);
    const units = UNIT_DEFINITIONS[next].units;
    setFrom(units[0].code);
    setTo(units[1]?.code || units[0].code);
  }

  const converted = convertUnit(cat, value, from, to);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {(Object.keys(UNIT_DEFINITIONS) as UnitCategory[]).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => changeCat(key)}
            className={`min-h-[38px] rounded-lg px-3.5 text-sm font-medium ${
              cat === key ? 'bg-[#D71920] text-white' : 'bg-[#F5F5F5] text-[#333333] hover:bg-[#ECECEC]'
            }`}
          >
            {UNIT_DEFINITIONS[key].label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 items-end gap-4 md:grid-cols-12">
        <div className="md:col-span-3">
          <label className="mb-1 block text-xs font-semibold text-[#595959]">Value</label>
          <input type="number" value={value} onChange={(e) => setValue(Number(e.target.value) || 0)} className={inputCls} />
        </div>
        <div className="md:col-span-4">
          <label className="mb-1 block text-xs font-semibold text-[#595959]">From</label>
          <select value={from} onChange={(e) => setFrom(e.target.value)} className={inputCls}>
            {UNIT_DEFINITIONS[cat].units.map((u) => (
              <option key={u.code} value={u.code}>{u.label}</option>
            ))}
          </select>
        </div>
        <div className="flex justify-center md:col-span-1">
          <button
            type="button"
            aria-label="Swap units"
            onClick={() => {
              setFrom(to);
              setTo(from);
            }}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#DCDCDC] bg-white text-[#D71920] hover:bg-[#FDF2F2]"
          >
            <ArrowLeftRight className="h-4 w-4" />
          </button>
        </div>
        <div className="md:col-span-4">
          <label className="mb-1 block text-xs font-semibold text-[#595959]">To</label>
          <select value={to} onChange={(e) => setTo(e.target.value)} className={inputCls}>
            {UNIT_DEFINITIONS[cat].units.map((u) => (
              <option key={u.code} value={u.code}>{u.label}</option>
            ))}
          </select>
        </div>
      </div>

      <StatBox
        highlight
        label={`${value} ${from.toUpperCase()} equals`}
        value={`${converted} ${to.toUpperCase()}`}
      />
    </div>
  );
}

// ---------- GPA ----------
function GpaCalculator() {
  const [rows, setRows] = useState([
    { name: 'Mathematics', credits: 3, grade: 'A' },
    { name: 'Computer Science', credits: 4, grade: 'A-' },
    { name: 'English Composition', credits: 3, grade: 'B+' },
  ]);

  const res = calculateGpa(rows.map((r) => ({ credits: r.credits, gradePoint: GRADE_POINTS[r.grade] ?? 0 })));

  return (
    <div className="space-y-5">
      <div className="space-y-2.5">
        {rows.map((row, idx) => (
          <div key={idx} className="grid grid-cols-12 items-center gap-2 rounded-xl bg-[#F5F5F5] p-3">
            <input
              aria-label={`Course ${idx + 1} name`}
              value={row.name}
              onChange={(e) => setRows((p) => p.map((r, i) => (i === idx ? { ...r, name: e.target.value } : r)))}
              placeholder="Course name"
              className="col-span-5 rounded-lg border border-[#DCDCDC] bg-white px-3 py-2 text-sm"
            />
            <input
              aria-label={`Course ${idx + 1} credits`}
              type="number"
              min={0.5}
              step={0.5}
              value={row.credits}
              onChange={(e) => setRows((p) => p.map((r, i) => (i === idx ? { ...r, credits: Number(e.target.value) || 0 } : r)))}
              className="col-span-3 rounded-lg border border-[#DCDCDC] bg-white px-3 py-2 text-sm tabular-nums"
            />
            <select
              aria-label={`Course ${idx + 1} grade`}
              value={row.grade}
              onChange={(e) => setRows((p) => p.map((r, i) => (i === idx ? { ...r, grade: e.target.value } : r)))}
              className="col-span-3 rounded-lg border border-[#DCDCDC] bg-white px-3 py-2 text-sm"
            >
              {Object.entries(GRADE_POINTS).map(([g, pts]) => (
                <option key={g} value={g}>{g} ({pts.toFixed(1)})</option>
              ))}
            </select>
            <button
              type="button"
              aria-label={`Remove course ${idx + 1}`}
              onClick={() => setRows((p) => p.filter((_, i) => i !== idx))}
              className="col-span-1 flex justify-center text-[#595959] hover:text-[#D71920]"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={() => setRows((p) => [...p, { name: `Course ${p.length + 1}`, credits: 3, grade: 'A' }])}
        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#DCDCDC] bg-white px-4 text-sm font-semibold text-[#333333] hover:border-[#D71920] hover:text-[#D71920]"
      >
        <Plus className="h-4 w-4" />
        Add Course
      </button>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatBox highlight label="Semester GPA" value={`${res.gpa.toFixed(2)} / 4.00`} />
        <StatBox label="Total Credits" value={String(res.totalCredits)} />
        <StatBox label="Total Grade Points" value={String(res.totalPoints)} />
      </div>
    </div>
  );
}

// ---------- CGPA ----------
function CgpaCalculator() {
  const [rows, setRows] = useState([
    { label: 'Semester 1', credits: 15, gpa: 3.6 },
    { label: 'Semester 2', credits: 16, gpa: 3.8 },
  ]);

  const res = calculateGpa(rows.map((r) => ({ credits: r.credits, gradePoint: r.gpa })));
  const approxPct = Math.min(100, Math.max(0, (res.gpa / 4) * 100));

  return (
    <div className="space-y-5">
      <div className="space-y-2.5">
        {rows.map((row, idx) => (
          <div key={idx} className="grid grid-cols-12 items-center gap-2 rounded-xl bg-[#F5F5F5] p-3">
            <input
              value={row.label}
              onChange={(e) => setRows((p) => p.map((r, i) => (i === idx ? { ...r, label: e.target.value } : r)))}
              className="col-span-5 rounded-lg border border-[#DCDCDC] bg-white px-3 py-2 text-sm"
            />
            <input
              aria-label={`${row.label} credits`}
              type="number"
              min={1}
              value={row.credits}
              onChange={(e) => setRows((p) => p.map((r, i) => (i === idx ? { ...r, credits: Number(e.target.value) || 0 } : r)))}
              className="col-span-3 rounded-lg border border-[#DCDCDC] bg-white px-3 py-2 text-sm tabular-nums"
            />
            <input
              aria-label={`${row.label} GPA`}
              type="number"
              min={0}
              max={4}
              step="0.01"
              value={row.gpa}
              onChange={(e) => setRows((p) => p.map((r, i) => (i === idx ? { ...r, gpa: Number(e.target.value) || 0 } : r)))}
              className="col-span-3 rounded-lg border border-[#DCDCDC] bg-white px-3 py-2 text-sm tabular-nums"
            />
            <button
              type="button"
              aria-label={`Remove ${row.label}`}
              onClick={() => setRows((p) => p.filter((_, i) => i !== idx))}
              className="col-span-1 flex justify-center text-[#595959] hover:text-[#D71920]"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={() => setRows((p) => [...p, { label: `Semester ${p.length + 1}`, credits: 15, gpa: 3.5 }])}
        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#DCDCDC] bg-white px-4 text-sm font-semibold text-[#333333] hover:border-[#D71920]"
      >
        <Plus className="h-4 w-4" />
        Add Semester
      </button>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatBox highlight label="Cumulative GPA" value={`${res.gpa.toFixed(2)} / 4.00`} />
        <StatBox label="Total Credits" value={String(res.totalCredits)} />
        <StatBox label="Scale Percentage" value={`${approxPct.toFixed(1)}%`} />
      </div>
    </div>
  );
}

export function CalcToolWorkspace({ tool }: { tool: ToolItem }) {
  switch (tool.slug) {
    case 'age-calculator':
      return <AgeCalculator />;
    case 'bmi-calculator':
      return <BmiCalculator />;
    case 'percentage-calculator':
      return <PercentageCalculator />;
    case 'scientific-calculator':
      return <ScientificCalculator />;
    case 'date-calculator':
      return <DateCalculator />;
    case 'time-calculator':
      return <TimeCalculator />;
    case 'discount-calculator':
      return <DiscountCalculator />;
    case 'gst-calculator':
      return <GstCalculator />;
    case 'loan-calculator':
      return <LoanCalculator />;
    case 'interest-calculator':
      return <InterestCalculator />;
    case 'salary-calculator':
      return <SalaryCalculator />;
    case 'currency-converter':
      return <CurrencyConverter />;
    case 'unit-converter':
      return <UnitConverter />;
    case 'gpa-calculator':
      return <GpaCalculator />;
    case 'cgpa-calculator':
      return <CgpaCalculator />;
    default:
      return <PercentageCalculator />;
  }
}
