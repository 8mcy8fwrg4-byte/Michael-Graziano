'use strict';

// ─── Config ───────────────────────────────────────────────────────────────────

const LEVELS = {
  beginner: {
    label: 'Beginner',
    baseWeeklyMiles: 15,
    peakWeeklyMiles: 35,
    longRunStart: 6,
    longRunPeak: 20,
  },
  intermediate: {
    label: 'Intermediate',
    baseWeeklyMiles: 25,
    peakWeeklyMiles: 50,
    longRunStart: 8,
    longRunPeak: 22,
  },
  advanced: {
    label: 'Advanced',
    baseWeeklyMiles: 40,
    peakWeeklyMiles: 65,
    longRunStart: 10,
    longRunPeak: 22,
  },
};

// ─── Workout Libraries ────────────────────────────────────────────────────────

const INTERVAL_POOL = [
  (m) => ['⚡', 'Speed Intervals',   `${m} mi total — 1 mi warm-up · 6×400m at 5K pace (400m jog recovery) · 1 mi cool-down`],
  (m) => ['🔥', 'Fartlek Run',       `${m} mi fartlek — easy pace with random 1–2 min hard surges scattered throughout`],
  (m) => ['⚡', '1K Repeats',        `${m} mi total — 1 mi warm-up · 4×1K at 10K effort (90 sec jog recovery) · 1 mi cool-down`],
  (m) => ['⛰️', 'Hill Repeats',      `${m} mi total — 1 mi warm-up · 8×60 sec hard uphill + walk down · 1 mi cool-down`],
  (m) => ['⚡', '800m Repeats',      `${m} mi total — 1 mi warm-up · 5×800m at 5K effort (90 sec jog) · 1 mi cool-down`],
  (m) => ['💨', 'Strides Session',   `${m} mi easy with 6×20 sec controlled strides (not all-out) at the end`],
];

const TEMPO_POOL = [
  (m) => ['💪', 'Tempo Run',          `${m} mi — 1 mi warm-up · ${Math.max(2, m - 2)} mi at tempo (comfortably hard, short phrases only) · 1 mi cool-down`],
  (m) => ['💪', 'Cruise Intervals',   `${m} mi total — 1 mi warm-up · 3×2 mi at half-marathon effort (90 sec rest) · 1 mi cool-down`],
  (m) => ['🎯', 'Marathon Pace Run',  `${m} mi — 1 mi easy · ${Math.max(2, m - 2)} mi at goal marathon pace · 1 mi easy`],
  (m) => ['📈', 'Progressive Run',    `${m} mi — start easy, build each mile, finish last 2 miles at tempo effort`],
];

const STRENGTH_LOWER = [
  { title: 'Lower Body Strength',  icon: '🦵', exercises: ['3×10 Back Squats', '3×10 Romanian Deadlifts', '3×10 Walking Lunges (ea. leg)', '3×15 Calf Raises', '3×12 Glute Bridges', '2×10 Single-Leg Deadlifts'] },
  { title: 'Lower Body Power',     icon: '🦵', exercises: ['4×8 Bulgarian Split Squats', '3×10 Step-ups', '3×12 Hip Thrusts', '3×15 Lateral Band Walks', '3×10 Nordic Curls (eccentric)', '3×15 Calf Raises'] },
  { title: 'Lower Body Endurance', icon: '🦵', exercises: ['3×15 Goblet Squats', '3×12 Reverse Lunges', '3×20 Clamshells (ea. side)', '3×12 Single-Leg Hip Thrusts', '3×15 Banded Squats', '3×10 Box Step-ups'] },
];

const STRENGTH_UPPER = [
  { title: 'Upper Body & Core',    icon: '💪', exercises: ['3×10 Push-ups or Bench Press', '3×10 Dumbbell Row (ea. arm)', '3×10 Overhead Press', '3×12 Pull-ups or Lat Pulldown', '3×12 Face Pulls', '3×1 min Plank'] },
  { title: 'Upper Body Strength',  icon: '💪', exercises: ['3×10 Incline Dumbbell Press', '3×10 Bent-Over Barbell Row', '3×10 Arnold Press', '3×12 Tricep Dips', '3×12 Bicep Curls', '3×15 Lateral Raises'] },
];

const STRENGTH_CORE = [
  { title: 'Core & Hip Stability', icon: '🏋️', exercises: ['3×1 min Plank', '3×15 Dead Bugs', '3×12 Bird Dogs (ea. side)', '3×15 Side Plank Hip Dips (ea.)', '3×12 Reverse Crunches', '3×15 Clamshells (ea. side)'] },
  { title: 'Full Body Stability',  icon: '🏋️', exercises: ['3×10 Single-Leg Squats', '3×12 Pallof Press (ea. side)', '3×10 Turkish Get-ups', '3×45 sec Hollow Body Hold', '3×12 Woodchoppers', '3×15 Hip Circles'] },
  { title: 'Core Strength',        icon: '🏋️', exercises: ['3×20 Bicycle Crunches', '3×12 Hanging Leg Raises', '3×1 min Side Plank (ea. side)', '3×15 Ab Wheel Rollouts', '3×20 Mountain Climbers (slow)', '3×12 Russian Twists'] },
];

// ─── Plan Generation ──────────────────────────────────────────────────────────

function buildPlan(raceDate, levelKey) {
  const cfg = LEVELS[levelKey];

  // Anchor the plan to the next Monday (or today if it is already Monday)
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const start = new Date(today);
  const dow = start.getDay(); // 0=Sun
  if (dow !== 1) {
    const toMon = (dow === 0) ? 1 : (8 - dow);
    start.setDate(start.getDate() + toMon);
  }

  const msPerWeek = 7 * 24 * 60 * 60 * 1000;
  const totalWeeks = Math.max(4, Math.ceil((raceDate - start) / msPerWeek));
  const taperStart = Math.max(1, totalWeeks - 3); // last 3 weeks = taper + race

  const weeks = [];

  for (let w = 0; w < totalWeeks; w++) {
    const weekStart = new Date(start);
    weekStart.setDate(weekStart.getDate() + w * 7);

    const isRaceWeek = (w === totalWeeks - 1);
    const isTaper    = !isRaceWeek && w >= taperStart;
    const isCutback  = !isTaper && !isRaceWeek && ((w + 1) % 4 === 0);

    // Build-phase progress 0→1 over the non-taper weeks
    const buildProgress = Math.min(1, w / Math.max(1, taperStart - 1));

    let phase, weeklyMiles, longRunMiles;

    if (isRaceWeek) {
      phase = 'Race Week';
      weeklyMiles = Math.round(cfg.peakWeeklyMiles * 0.25);
      longRunMiles = 26; // the marathon itself
    } else if (isTaper) {
      const tp = (w - taperStart + 1) / 3; // 0.33 → 0.67 → 1.0
      phase = 'Taper';
      weeklyMiles  = Math.round(cfg.peakWeeklyMiles  * (0.80 - tp * 0.35));
      longRunMiles = Math.round(cfg.longRunPeak * (0.75 - tp * 0.30));
    } else if (isCutback) {
      phase = 'Cutback';
      const base = cfg.baseWeeklyMiles + (cfg.peakWeeklyMiles - cfg.baseWeeklyMiles) * buildProgress;
      weeklyMiles  = Math.round(base * 0.72);
      longRunMiles = Math.round((cfg.longRunStart + (cfg.longRunPeak - cfg.longRunStart) * buildProgress) * 0.78);
    } else {
      weeklyMiles  = Math.round(cfg.baseWeeklyMiles + (cfg.peakWeeklyMiles  - cfg.baseWeeklyMiles)  * buildProgress);
      longRunMiles = Math.round(cfg.longRunStart    + (cfg.longRunPeak      - cfg.longRunStart)     * buildProgress);
      phase = buildProgress < 0.30 ? 'Base Building' : buildProgress < 0.65 ? 'Build' : 'Peak';
    }

    longRunMiles = Math.max(isRaceWeek ? 26 : cfg.longRunStart, longRunMiles);

    weeks.push({
      weekNumber: w + 1,
      startDate: weekStart,
      phase,
      weeklyMiles,
      longRunMiles,
      days: buildDays(w, weekStart, weeklyMiles, longRunMiles, levelKey, phase),
    });
  }

  return weeks;
}

function buildDays(wi, startDate, weeklyMiles, longRunMiles, levelKey, phase) {
  const DAY_NAMES = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
  const isRaceWeek = phase === 'Race Week';
  const isTaper    = phase === 'Taper';
  const isBase     = phase === 'Base Building';

  // Distribute non-long-run miles
  const rem = Math.max(0, weeklyMiles - (isRaceWeek ? 0 : longRunMiles));
  const qMi = Math.max(3, Math.round(rem * 0.38)); // quality (Tue)
  const tMi = Math.max(3, Math.round(rem * 0.32)); // tempo   (Thu)
  const rMi = Math.max(2, Math.round(rem * 0.30)); // recovery(Sun)

  const days = [];

  for (let d = 0; d < 7; d++) {
    const date = new Date(startDate);
    date.setDate(date.getDate() + d);
    let w;

    switch (d) {
      case 0: // Monday — Lower Body
        w = isRaceWeek
          ? rest('😴', 'Rest Day', 'Rest and carb-load · lay out your race gear')
          : strength('lower', STRENGTH_LOWER, wi);
        break;

      case 1: // Tuesday — Quality Run
        if (isRaceWeek) {
          w = run('easy', '🏃', 'Easy Shakeout', '2–3 mi very easy · keep legs loose and fresh');
        } else if (isBase) {
          w = run('easy', '🏃', 'Easy Run', `${qMi} mi at easy conversational pace`);
        } else if (isTaper) {
          w = run('easy', '💨', 'Strides Session', `${qMi} mi easy with 6×20 sec controlled strides at the end`);
        } else {
          const [icon, title, desc] = INTERVAL_POOL[wi % INTERVAL_POOL.length](qMi);
          w = run('intervals', icon, title, desc);
        }
        break;

      case 2: // Wednesday — Upper Body
        w = isRaceWeek
          ? rest('😴', 'Rest Day', 'Stay off your feet · hydrate and eat well')
          : strength('upper', STRENGTH_UPPER, wi);
        break;

      case 3: // Thursday — Tempo / Easy
        if (isRaceWeek) {
          w = run('easy', '🏃', 'Race-Pace Strides', '3–4 mi easy with 4×20 sec race-pace strides');
        } else if (isBase || isTaper) {
          w = run('easy', '🏃', 'Easy Run', `${tMi} mi at easy conversational pace`);
        } else {
          const [icon, title, desc] = TEMPO_POOL[wi % TEMPO_POOL.length](tMi);
          w = run('tempo', icon, title, desc);
        }
        break;

      case 4: // Friday — Core
        w = isRaceWeek
          ? rest('😴', 'Rest Day', 'Complete rest — save every ounce for tomorrow')
          : strength('core', STRENGTH_CORE, wi);
        break;

      case 5: // Saturday — Long Run / Race
        if (isRaceWeek) {
          w = run('race', '🏅', 'MARATHON RACE DAY!', '26.2 miles — trust your training and enjoy every step of it!');
        } else {
          w = run('long', '🛤️', 'Long Run',
            `${longRunMiles} mi at easy-to-moderate pace (1–2 min/mi slower than goal marathon pace) · fuel every 40–45 min`);
        }
        break;

      case 6: // Sunday — Recovery Run
        if (isRaceWeek) {
          w = rest('🎉', 'Post-Race Rest', 'Celebrate! Rest, reflect and recover — you ran a marathon!');
        } else {
          w = run('recovery', '🚶', 'Recovery Run',
            `${rMi} mi very easy · if fatigued, walk or take a full rest day — that's fine`);
        }
        break;
    }

    days.push({ dayName: DAY_NAMES[d], date, workout: w });
  }

  return days;
}

function run(subtype, icon, title, desc) {
  return { kind: 'run', subtype, icon, title, desc };
}

function rest(icon, title, desc) {
  return { kind: 'rest', subtype: 'rest', icon, title, desc };
}

function strength(focus, pool, wi) {
  const entry = pool[Math.floor(wi / 2) % pool.length];
  return { kind: 'strength', subtype: focus, icon: entry.icon, title: entry.title, exercises: entry.exercises };
}

// ─── Rendering ────────────────────────────────────────────────────────────────

const PHASE_CLS = {
  'Base Building': 'phase--base',
  'Build':         'phase--build',
  'Peak':          'phase--peak',
  'Cutback':       'phase--cutback',
  'Taper':         'phase--taper',
  'Race Week':     'phase--raceweek',
};

const WORKOUT_CLS = {
  intervals: 'wt--intervals',
  tempo:     'wt--tempo',
  long:      'wt--long',
  easy:      'wt--easy',
  recovery:  'wt--recovery',
  race:      'wt--race',
  lower:     'wt--lower',
  upper:     'wt--upper',
  core:      'wt--core',
  rest:      'wt--rest',
};

function fmt(date, opts) {
  return date.toLocaleDateString('en-US', opts);
}

function renderPlan(weeks, raceDate, levelKey) {
  const today = new Date(); today.setHours(0, 0, 0, 0);

  // Header stats
  const totalMiles = weeks.reduce((s, w) => s + w.weeklyMiles, 0);
  const daysToRace = Math.max(0, Math.ceil((raceDate - today) / (24 * 60 * 60 * 1000)));

  document.getElementById('stat-weeks').textContent    = weeks.length;
  document.getElementById('stat-miles').textContent    = `~${Math.round(totalMiles / 10) * 10}`;
  document.getElementById('stat-countdown').textContent = daysToRace;
  document.getElementById('plan-subtitle').textContent  =
    `${LEVELS[levelKey].label} · Race: ${fmt(raceDate, { month:'short', day:'numeric', year:'numeric' })}`;

  const body = document.getElementById('plan-body');
  body.innerHTML = '';

  let currentCard = null;

  weeks.forEach((week) => {
    const weekEnd = new Date(week.startDate);
    weekEnd.setDate(weekEnd.getDate() + 6);

    const isPast    = weekEnd < today;
    const isCurrent = week.startDate <= today && today <= weekEnd;

    const card = document.createElement('div');
    card.className = 'week-card' +
      (isCurrent ? ' week-card--current week-card--expanded' : '') +
      (isPast    ? ' week-card--past' : '');

    const dateRange = `${fmt(week.startDate,{month:'short',day:'numeric'})} – ${fmt(weekEnd,{month:'short',day:'numeric'})}`;
    const longLabel = week.phase === 'Race Week' ? 'Race Day' : `${week.longRunMiles} mi long`;

    card.innerHTML = `
      <div class="week-head">
        <span class="week-num">Week ${week.weekNumber}</span>
        ${isCurrent ? '<span class="now-badge">Now</span>' : ''}
        <span class="phase-badge ${PHASE_CLS[week.phase] || 'phase--base'}">${week.phase}</span>
        <div class="week-meta">
          <span><strong>${week.weeklyMiles}</strong> mi total</span>
          <span>${longLabel}</span>
        </div>
        <span class="week-dates">${dateRange}</span>
        <span class="week-caret">▾</span>
      </div>
      <div class="week-days">
        ${week.days.map(day => renderDay(day, today)).join('')}
      </div>
    `;

    card.querySelector('.week-head').addEventListener('click', () => {
      card.classList.toggle('week-card--expanded');
    });

    body.appendChild(card);
    if (isCurrent) currentCard = card;
  });

  // Scroll current week into view
  if (currentCard) {
    setTimeout(() => currentCard.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
  }
}

function renderDay(day, today) {
  const isToday = day.date.toDateString() === today.toDateString();
  const { workout: w } = day;
  const cls = WORKOUT_CLS[w.subtype] || 'wt--rest';
  const dateStr = fmt(day.date, { month:'short', day:'numeric' });

  let inner;
  if (w.exercises) {
    inner = `
      <span class="w-title">${w.title}</span>
      <div class="ex-list">
        ${w.exercises.map(e => `<span class="ex-tag">${e}</span>`).join('')}
      </div>
    `;
  } else {
    inner = `
      <span class="w-title">${w.title}</span>
      <span class="w-desc">${w.desc}</span>
    `;
  }

  return `
    <div class="day-row${isToday ? ' day-row--today' : ''}">
      <div class="day-label">
        <span class="day-name">${day.dayName}</span>
        <span class="day-date">${dateStr}</span>
        ${isToday ? '<span class="today-tag">TODAY</span>' : ''}
      </div>
      <div class="workout-pill ${cls}">
        <span class="w-icon">${w.icon}</span>
        <div class="w-body">${inner}</div>
      </div>
    </div>
  `;
}

// ─── App Shell ────────────────────────────────────────────────────────────────

const setupScreen = document.getElementById('setup-screen');
const planScreen  = document.getElementById('plan-screen');
const setupForm   = document.getElementById('setup-form');
const raceDateEl  = document.getElementById('race-date');
const formError   = document.getElementById('form-error');

// Set minimum selectable date (~4 weeks from today)
const minDate = new Date();
minDate.setDate(minDate.getDate() + 28);
raceDateEl.min = minDate.toISOString().split('T')[0];

function showScreen(name) {
  setupScreen.classList.toggle('active', name === 'setup');
  planScreen.classList.toggle('active',  name === 'plan');
}

function loadSaved() {
  try {
    const raw = localStorage.getItem('marathon-plan');
    if (!raw) return false;
    const { raceDateISO, levelKey } = JSON.parse(raw);
    const raceDate = new Date(raceDateISO + 'T12:00:00');
    if (raceDate <= new Date()) return false; // race passed — reset
    const plan = buildPlan(raceDate, levelKey);
    renderPlan(plan, raceDate, levelKey);
    showScreen('plan');
    return true;
  } catch { return false; }
}

function savePlan(raceDateISO, levelKey) {
  localStorage.setItem('marathon-plan', JSON.stringify({ raceDateISO, levelKey }));
}

setupForm.addEventListener('submit', (e) => {
  e.preventDefault();
  formError.hidden = true;

  const raceDateISO = raceDateEl.value;
  const levelKey    = document.querySelector('input[name="level"]:checked')?.value;

  if (!raceDateISO) {
    formError.textContent = 'Please select a race date.';
    formError.hidden = false;
    return;
  }
  if (!levelKey) {
    formError.textContent = 'Please select your experience level.';
    formError.hidden = false;
    return;
  }

  const raceDate = new Date(raceDateISO + 'T12:00:00');
  const plan = buildPlan(raceDate, levelKey);
  savePlan(raceDateISO, levelKey);
  renderPlan(plan, raceDate, levelKey);
  showScreen('plan');
});

document.getElementById('btn-edit').addEventListener('click', () => {
  localStorage.removeItem('marathon-plan');
  showScreen('setup');
});

// Restore a previous plan on load
if (!loadSaved()) {
  showScreen('setup');
}
