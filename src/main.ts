import './style.css';

interface ScriptLine {
  speaker: 'R' | 'C';
  text: string;
}

const SCRIPT_RAW = `[R] Hi Mia! Thanks for jumping on — we're really excited to move forward. So I wanted to share the offer details. We're coming in at $22 per hour for the summer internship.
[C] Thank you — I really appreciate the offer. I've been looking forward to this. I do want to talk through the compensation a bit more.
[R] Of course! We're pretty confident this is a competitive offer for the role.
[C] I've done some research and the market rate for this type of role is closer to $27–28 an hour.
[R] I hear you, but honestly this is what we offer all interns. Our budget is standardized across the cohort — I don't have a lot of flexibility here.
[C] I understand there's a standard range — I'm curious if there's any flexibility for candidates who bring a competing offer or additional experience.
[R] Well, what did the other offer come in at?
[C] It's at $26 an hour — but honestly I'd prefer to be here if the numbers can get closer.
[R] I'll be honest — we'd have to go back to the team and I can't promise anything. The offer could even be pulled if things get complicated. I don't want that for you.
[C] I appreciate the transparency — I'm not trying to complicate things, I just want to make sure we start on the right foot. If you can move to $26, I'll sign today.
[R] Let me see what I can do. I think we can do $24.
[C] I appreciate you going back — $25 and I'm in.
[R] Done. I'll send the updated offer letter by end of day.`;

function parseScript(raw: string): ScriptLine[] {
  return raw.trim().split('\n').map(line => {
    const match = line.match(/^\[([RC])\]\s*(.*)/);
    if (!match) throw new Error(`Bad line: ${line}`);
    return { speaker: match[1] as 'R' | 'C', text: match[2] };
  });
}

const script = parseScript(SCRIPT_RAW);

// DOM refs
const voiceR = document.getElementById('voice-recruiter') as HTMLSelectElement;
const voiceC = document.getElementById('voice-candidate') as HTMLSelectElement;
const rateSlider = document.getElementById('rate-slider') as HTMLInputElement;
const rateLabel = document.getElementById('rate-label') as HTMLSpanElement;
const btnPlay = document.getElementById('btn-play') as HTMLButtonElement;
const btnStop = document.getElementById('btn-stop') as HTMLButtonElement;
const scriptList = document.getElementById('script-list') as HTMLUListElement;

// Render script lines
script.forEach((line, i) => {
  const li = document.createElement('li');
  li.dataset.index = String(i);
  li.className = line.speaker === 'R' ? 'recruiter' : 'candidate';

  const tag = document.createElement('span');
  tag.className = 'speaker';
  tag.textContent = line.speaker === 'R' ? 'Recruiter' : 'Candidate';

  const text = document.createElement('span');
  text.className = 'line-text';
  text.textContent = line.text;

  li.appendChild(tag);
  li.appendChild(text);
  scriptList.appendChild(li);
});

// Voice population
function populateVoices(): void {
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return;

  [voiceR, voiceC].forEach(sel => {
    sel.innerHTML = '';
    voices.forEach((v, i) => {
      const opt = document.createElement('option');
      opt.value = String(i);
      opt.textContent = `${v.name} (${v.lang})`;
      sel.appendChild(opt);
    });
  });

  // Auto-assign: female to Recruiter, male to Candidate
  const female = voices.findIndex(v =>
    /female|woman|girl|zira|samantha|victoria|karen|moira|tessa|fiona|alice|amelie|anna|joanna|kendra|kimberly|salli|ivy|emma/i.test(v.name)
  );
  const male = voices.findIndex(v =>
    /male|man|guy|david|mark|daniel|alex|tom|james|jorge|luca|reed|aaron|joey|matthew|justin/i.test(v.name)
  );

  if (female !== -1) voiceR.value = String(female);
  if (male !== -1) voiceC.value = String(male);
}

// speechSynthesis.getVoices() is async on first load
if (window.speechSynthesis.onvoiceschanged !== undefined) {
  window.speechSynthesis.onvoiceschanged = populateVoices;
}
populateVoices();

// Rate slider
rateSlider.addEventListener('input', () => {
  rateLabel.textContent = `${parseFloat(rateSlider.value).toFixed(2)}×`;
});

// Playback state
let playing = false;
let currentIndex = 0;

function getVoice(sel: HTMLSelectElement): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices();
  return voices[parseInt(sel.value)] ?? null;
}

function clearHighlight(): void {
  scriptList.querySelectorAll('li.active').forEach(el => el.classList.remove('active'));
}

function highlightLine(index: number): void {
  clearHighlight();
  const li = scriptList.querySelector(`li[data-index="${index}"]`);
  if (li) {
    li.classList.add('active');
    li.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
}

function speakLine(index: number): void {
  if (!playing || index >= script.length) {
    stopPlayback();
    return;
  }

  const line = script[index];
  const utter = new SpeechSynthesisUtterance(line.text);
  const voiceSel = line.speaker === 'R' ? voiceR : voiceC;
  const voice = getVoice(voiceSel);
  if (voice) utter.voice = voice;
  utter.rate = parseFloat(rateSlider.value);

  highlightLine(index);

  utter.onend = () => {
    if (playing) speakLine(index + 1);
  };

  utter.onerror = () => {
    stopPlayback();
  };

  window.speechSynthesis.speak(utter);
}

function startPlayback(): void {
  window.speechSynthesis.cancel();
  playing = true;
  currentIndex = 0;
  btnPlay.disabled = true;
  btnStop.disabled = false;
  speakLine(currentIndex);
}

function stopPlayback(): void {
  playing = false;
  window.speechSynthesis.cancel();
  clearHighlight();
  btnPlay.disabled = false;
  btnStop.disabled = true;
}

btnPlay.addEventListener('click', startPlayback);
btnStop.addEventListener('click', stopPlayback);
