const body = document.body;
const themeToggle = document.getElementById('themeToggle');
const themeIcon = themeToggle.querySelector('.theme-icon');
const themeText = themeToggle.querySelector('.theme-text');

const tabStopwatch = document.getElementById('tabStopwatch');
const tabTimer = document.getElementById('tabTimer');
const stopwatchPanel = document.getElementById('stopwatchPanel');
const timerPanel = document.getElementById('timerPanel');

const stopwatchDisplay = document.getElementById('stopwatchDisplay');
const startStopwatchBtn = document.getElementById('startStopwatch');
const pauseStopwatchBtn = document.getElementById('pauseStopwatch');
const resetStopwatchBtn = document.getElementById('resetStopwatch');
const lapStopwatchBtn = document.getElementById('lapStopwatch');
const clearLapsBtn = document.getElementById('clearLaps');
const lapsList = document.getElementById('lapsList');

const timerDisplay = document.getElementById('timerDisplay');
const timerRing = document.getElementById('timerRing');
const hoursInput = document.getElementById('hoursInput');
const minutesInput = document.getElementById('minutesInput');
const secondsInput = document.getElementById('secondsInput');
const startTimerBtn = document.getElementById('startTimer');
const pauseTimerBtn = document.getElementById('pauseTimer');
const resetTimerBtn = document.getElementById('resetTimer');
const timerStatus = document.getElementById('timerStatus');
const presetButtons = [...document.querySelectorAll('.preset-btn')];

// Theme
const savedTheme = localStorage.getItem('clock-theme') || 'dark';
setTheme(savedTheme);

themeToggle.addEventListener('click', () => {
  const nextTheme = body.classList.contains('dark') ? 'light' : 'dark';
  setTheme(nextTheme);
});

function setTheme(theme) {
  body.classList.toggle('dark', theme === 'dark');
  themeIcon.textContent = theme === 'dark' ? '🌙' : '☀️';
  themeText.textContent = theme === 'dark' ? 'Dark' : 'Light';
  localStorage.setItem('clock-theme', theme);
}

// Tabs
function activateTab(mode) {
  const stopwatchActive = mode === 'stopwatch';
  tabStopwatch.classList.toggle('active', stopwatchActive);
  tabTimer.classList.toggle('active', !stopwatchActive);
  tabStopwatch.setAttribute('aria-selected', String(stopwatchActive));
  tabTimer.setAttribute('aria-selected', String(!stopwatchActive));

  stopwatchPanel.classList.toggle('active', stopwatchActive);
  timerPanel.classList.toggle('active', !stopwatchActive);
  stopwatchPanel.hidden = !stopwatchActive;
  timerPanel.hidden = stopwatchActive;
}

tabStopwatch.addEventListener('click', () => activateTab('stopwatch'));
tabTimer.addEventListener('click', () => activateTab('timer'));

// Stopwatch
let stopwatchStart = 0;
let stopwatchElapsed = 0;
let stopwatchRunning = false;
let stopwatchRaf = null;
let laps = [];

function formatStopwatch(ms) {
  const totalMs = Math.max(0, ms);
  const hours = Math.floor(totalMs / 3600000);
  const minutes = Math.floor((totalMs % 3600000) / 60000);
  const seconds = Math.floor((totalMs % 60000) / 1000);
  const milliseconds = Math.floor(totalMs % 1000);
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(milliseconds).padStart(3, '0')}`;
}

function updateStopwatch() {
  if (!stopwatchRunning) return;
  const now = performance.now();
  stopwatchElapsed = now - stopwatchStart;
  stopwatchDisplay.textContent = formatStopwatch(stopwatchElapsed);
  stopwatchRaf = requestAnimationFrame(updateStopwatch);
}

startStopwatchBtn.addEventListener('click', () => {
  if (stopwatchRunning) return;
  stopwatchRunning = true;
  stopwatchStart = performance.now() - stopwatchElapsed;
  stopwatchRaf = requestAnimationFrame(updateStopwatch);
});

pauseStopwatchBtn.addEventListener('click', () => {
  if (!stopwatchRunning) return;
  stopwatchRunning = false;
  cancelAnimationFrame(stopwatchRaf);
});

resetStopwatchBtn.addEventListener('click', () => {
  stopwatchRunning = false;
  cancelAnimationFrame(stopwatchRaf);
  stopwatchElapsed = 0;
  stopwatchDisplay.textContent = formatStopwatch(0);
  laps = [];
  renderLaps();
});

lapStopwatchBtn.addEventListener('click', () => {
  if (!stopwatchRunning && stopwatchElapsed === 0) return;
  const lapTime = stopwatchElapsed;
  const prevLapTime = laps.length ? laps[0].total : 0;
  const split = lapTime - prevLapTime;
  laps.unshift({
    number: laps.length + 1,
    total: lapTime,
    split
  });
  renderLaps();
});

clearLapsBtn.addEventListener('click', () => {
  laps = [];
  renderLaps();
});

function renderLaps() {
  if (laps.length === 0) {
    lapsList.innerHTML = '<li class="empty-state">No laps yet. Start the stopwatch and press Lap.</li>';
    return;
  }

  lapsList.innerHTML = laps.map((lap) => `
    <li>
      <span>Lap ${lap.number}</span>
      <strong>+${formatStopwatch(lap.split)}</strong>
      <span>${formatStopwatch(lap.total)}</span>
    </li>
  `).join('');
}

// Timer
let timerDuration = 25 * 60 * 1000;
let timerRemaining = timerDuration;
let timerEndTs = null;
let timerRunning = false;
let timerRaf = null;

function pad(num) {
  return String(num).padStart(2, '0');
}

function formatTimer(ms) {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return hours > 0 ? `${pad(hours)}:${pad(minutes)}:${pad(seconds)}` : `${pad(minutes)}:${pad(seconds)}`;
}

function syncInputsFromDuration(ms) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  hoursInput.value = hours;
  minutesInput.value = minutes;
  secondsInput.value = seconds;
}

function readDurationFromInputs() {
  const h = Math.min(23, Math.max(0, Number(hoursInput.value) || 0));
  const m = Math.min(59, Math.max(0, Number(minutesInput.value) || 0));
  const s = Math.min(59, Math.max(0, Number(secondsInput.value) || 0));
  hoursInput.value = h;
  minutesInput.value = m;
  secondsInput.value = s;
  return ((h * 3600) + (m * 60) + s) * 1000;
}

function updateTimerUI() {
  timerDisplay.textContent = formatTimer(timerRemaining);
  const progress = timerDuration > 0 ? ((timerDuration - timerRemaining) / timerDuration) * 100 : 0;
  timerRing.style.setProperty('--progress', progress.toFixed(2));
}

function updatePresetActive(durationMs) {
  presetButtons.forEach((btn) => {
    const isActive = Number(btn.dataset.seconds) * 1000 === durationMs;
    btn.classList.toggle('active', isActive);
  });
}

function setTimer(durationMs, status = 'Ready to begin') {
  timerDuration = Math.max(1000, durationMs);
  timerRemaining = timerDuration;
  timerStatus.textContent = status;
  body.classList.remove('timer-finished');
  syncInputsFromDuration(timerDuration);
  updatePresetActive(timerDuration);
  updateTimerUI();
}

function tickTimer() {
  if (!timerRunning) return;
  timerRemaining = Math.max(0, timerEndTs - performance.now());
  updateTimerUI();

  if (timerRemaining <= 0) {
    timerRunning = false;
    timerStatus.textContent = 'Time is up';
    body.classList.add('timer-finished');
    playBeepSequence();
    return;
  }

  timerRaf = requestAnimationFrame(tickTimer);
}

startTimerBtn.addEventListener('click', () => {
  if (timerRunning) return;

  if (timerRemaining === timerDuration) {
    const inputDuration = readDurationFromInputs();
    if (inputDuration <= 0) {
      timerStatus.textContent = 'Please enter a valid duration';
      return;
    }
    timerDuration = inputDuration;
    timerRemaining = timerDuration;
    updatePresetActive(timerDuration);
  }

  body.classList.remove('timer-finished');
  timerRunning = true;
  timerEndTs = performance.now() + timerRemaining;
  timerStatus.textContent = 'Running';
  timerRaf = requestAnimationFrame(tickTimer);
});

pauseTimerBtn.addEventListener('click', () => {
  if (!timerRunning) return;
  timerRunning = false;
  cancelAnimationFrame(timerRaf);
  timerRemaining = Math.max(0, timerEndTs - performance.now());
  timerStatus.textContent = 'Paused';
  updateTimerUI();
});

resetTimerBtn.addEventListener('click', () => {
  timerRunning = false;
  cancelAnimationFrame(timerRaf);
  const newDuration = readDurationFromInputs();
  setTimer(newDuration > 0 ? newDuration : timerDuration, 'Reset complete');
});

presetButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    timerRunning = false;
    cancelAnimationFrame(timerRaf);
    const durationMs = Number(btn.dataset.seconds) * 1000;
    setTimer(durationMs, 'Preset selected');
  });
});

[hoursInput, minutesInput, secondsInput].forEach((input) => {
  input.addEventListener('input', () => {
    if (timerRunning) return;
    const duration = readDurationFromInputs();
    timerDuration = duration > 0 ? duration : 1000;
    timerRemaining = timerDuration;
    updatePresetActive(timerDuration);
    timerStatus.textContent = 'Custom duration set';
    body.classList.remove('timer-finished');
    updateTimerUI();
  });
});

function playBeepSequence() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;
  const ctx = new AudioCtx();
  const now = ctx.currentTime;

  [0, 0.3, 0.6].forEach((offset) => {
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(880, now + offset);
    gainNode.gain.setValueAtTime(0.0001, now + offset);
    gainNode.gain.exponentialRampToValueAtTime(0.25, now + offset + 0.01);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.2);
    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);
    oscillator.start(now + offset);
    oscillator.stop(now + offset + 0.22);
  });
}

setTimer(timerDuration, 'Ready to begin');
activateTab('stopwatch');
renderLaps();
