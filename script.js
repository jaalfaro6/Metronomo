let audioContext = null;
let bpm = 120;
let isPlaying = false;
let timeSignature = "4/4";
let volume = 0.7;

let currentBeat = 0;
let nextNoteTime = 0;
let timerID = null;

const lookahead = 25;
const scheduleAheadTime = 0.1;

const bpmEl = document.getElementById("bpm");
const bpmSlider = document.getElementById("bpm-slider");
const playBtn = document.getElementById("play-btn");
const beatsEl = document.getElementById("beat-indicator");
const timeSigEl = document.getElementById("time-signature");
const volumeEl = document.getElementById("volume");
const tapBtn = document.getElementById("tap-btn");

function initAudio() {
  if (!audioContext) {
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioContext.state === "suspended") audioContext.resume();
}

function playSound(time, beat) {
  const createTone = (freq, gainValue, decay) => {
    const osc = audioContext.createOscillator();
    const gain = audioContext.createGain();
    osc.type = "square";
    osc.frequency.value = beat === 0 ? freq * 1.5 : freq;
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(gainValue * volume, time + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.001, time + decay);
    osc.connect(gain);
    gain.connect(audioContext.destination);
    osc.start(time);
    osc.stop(time + decay);
  };

  createTone(540, 0.6, 0.1);
  createTone(800, 0.4, 0.08);

  setTimeout(() => updateBeat(beat), (time - audioContext.currentTime) * 1000);
}

function scheduleNotes() {
  const beatsPerMeasure = parseInt(timeSignature.split("/")[0]);
  while (nextNoteTime < audioContext.currentTime + scheduleAheadTime) {
    playSound(nextNoteTime, currentBeat);
    const secondsPerBeat = 60 / bpm;
    nextNoteTime += secondsPerBeat;
    currentBeat = (currentBeat + 1) % beatsPerMeasure;
  }
}

function scheduler() {
  scheduleNotes();
  if (isPlaying) timerID = setTimeout(scheduler, lookahead);
}

function startStop() {
  initAudio();
  isPlaying = !isPlaying;
  playBtn.classList.toggle("playing", isPlaying);
  playBtn.textContent = isPlaying ? "■" : "▶";
  if (isPlaying) {
    currentBeat = 0;
    nextNoteTime = audioContext.currentTime + 0.05;
    scheduler();
  } else {
    clearTimeout(timerID);
  }
}

function updateBeat(beat) {
  const beats = beatsEl.children;
  [...beats].forEach((b, i) => b.classList.toggle("active", i === beat));
}

function buildBeats() {
  beatsEl.innerHTML = "";
  const count = parseInt(timeSignature.split("/")[0]);
  for (let i = 0; i < count; i++) {
    beatsEl.appendChild(document.createElement("div"));
  }
}

let tapTimes = [];
tapBtn.onclick = () => {
  const now = Date.now();
  if (tapTimes.length && now - tapTimes.at(-1) > 2000) tapTimes = [];
  tapTimes.push(now);
  if (tapTimes.length > 4) tapTimes.shift();
  if (tapTimes.length >= 2) {
    let intervals = [];
    for (let i = 1; i < tapTimes.length; i++) intervals.push(tapTimes[i] - tapTimes[i - 1]);
    const avg = intervals.reduce((a,b)=>a+b)/intervals.length;
    bpm = Math.round(60000 / avg);
    updateBpm();
  }
};

function updateBpm() {
  bpmEl.textContent = bpm;
  bpmSlider.value = bpm;
}

playBtn.onclick = startStop;
bpmSlider.oninput = e => { bpm = +e.target.value; updateBpm(); };
document.getElementById("bpm-up").onclick = () => { bpm = Math.min(400, bpm+1); updateBpm(); };
document.getElementById("bpm-down").onclick = () => { bpm = Math.max(30, bpm-1); updateBpm(); };
timeSigEl.onchange = e => { timeSignature = e.target.value; buildBeats(); };
volumeEl.oninput = e => volume = +e.target.value;

buildBeats();
updateBpm();
