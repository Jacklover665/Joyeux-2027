const canvas = document.querySelector(".fireworks");
const context = canvas.getContext("2d");
const countdown = document.querySelector("#countdown");
const celebrationMessage = document.querySelector("#celebration-message");
const openYearButton = document.querySelector("#open-year-button");
const arrivalScene = document.querySelector("#arrival-scene");
const arrivalTitle = document.querySelector("#arrival-title");
const celebrateButton = document.querySelector("#celebrate-button");
const musicButton = document.querySelector("#music-button");
const musicLabel = document.querySelector("#music-label");
const shareButton = document.querySelector("#share-button");
const actionStatus = document.querySelector("#action-status");
const shareFallback = document.querySelector("#share-fallback");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const particles = [];
const rockets = [];
const melody = [523.25, 659.25, 783.99, 1046.5, 783.99, 659.25, 587.33, 783.99, 987.77, 783.99, 659.25, 523.25];
let animationFrame;
let lastLaunch = 0;
let audioContext;
let musicEnabled = false;
let melodyIndex = 0;
let melodyTimer;

function resizeCanvas() {
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(window.innerWidth * pixelRatio);
  canvas.height = Math.floor(window.innerHeight * pixelRatio);
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
}

function randomHue() {
  return Math.floor(Math.random() * 360);
}

function launchRocket(x = Math.random() * window.innerWidth, targetY = window.innerHeight * (0.16 + Math.random() * 0.38)) {
  rockets.push({
    x,
    y: window.innerHeight + 12,
    velocityY: -(8.5 + Math.random() * 2),
    targetY,
    hue: randomHue(),
    trail: [],
  });
}

function explode(x, y, hue) {
  const particleCount = 85 + Math.floor(Math.random() * 45);
  for (let index = 0; index < particleCount; index += 1) {
    const angle = (Math.PI * 2 * index) / particleCount;
    const speed = 1.2 + Math.random() * 4.2;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      alpha: 1,
      decay: 0.006 + Math.random() * 0.009,
      hue: (hue + Math.floor(Math.random() * 36) - 18 + 360) % 360,
      size: 1.3 + Math.random() * 2,
    });
  }
}

function animate(time = 0) {
  context.clearRect(0, 0, window.innerWidth, window.innerHeight);

  if (!reducedMotion.matches && time - lastLaunch > 850) {
    launchRocket();
    lastLaunch = time;
  }

  for (let index = rockets.length - 1; index >= 0; index -= 1) {
    const rocket = rockets[index];
    rocket.y += rocket.velocityY;
    rocket.velocityY += 0.055;
    rocket.trail.push({ x: rocket.x, y: rocket.y });
    if (rocket.trail.length > 9) rocket.trail.shift();

    for (let trailIndex = 0; trailIndex < rocket.trail.length; trailIndex += 1) {
      const point = rocket.trail[trailIndex];
      context.globalAlpha = (trailIndex + 1) / rocket.trail.length;
      context.fillStyle = `hsl(${rocket.hue} 100% 72%)`;
      context.beginPath();
      context.arc(point.x, point.y, 1.5 + (trailIndex / rocket.trail.length), 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;

    if (rocket.y <= rocket.targetY || rocket.velocityY >= 0) {
      explode(rocket.x, rocket.y, rocket.hue);
      rockets.splice(index, 1);
    }
  }

  for (let index = particles.length - 1; index >= 0; index -= 1) {
    const particle = particles[index];
    particle.x += particle.vx;
    particle.y += particle.vy;
    particle.vy += 0.025;
    particle.vx *= 0.994;
    particle.vy *= 0.994;
    particle.alpha -= particle.decay;

    if (particle.alpha <= 0) {
      particles.splice(index, 1);
      continue;
    }

    context.globalAlpha = particle.alpha;
    context.fillStyle = `hsl(${particle.hue} 100% 68%)`;
    context.shadowBlur = 12;
    context.shadowColor = `hsl(${particle.hue} 100% 68%)`;
    context.beginPath();
    context.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
    context.fill();
  }

  context.globalAlpha = 1;
  context.shadowBlur = 0;
  animationFrame = window.requestAnimationFrame(animate);
}

function playNote(frequency) {
  const oscillator = audioContext.createOscillator();
  const volume = audioContext.createGain();
  const start = audioContext.currentTime;

  oscillator.type = "sine";
  oscillator.frequency.value = frequency;
  volume.gain.setValueAtTime(0.0001, start);
  volume.gain.exponentialRampToValueAtTime(0.055, start + 0.025);
  volume.gain.exponentialRampToValueAtTime(0.0001, start + 0.34);
  oscillator.connect(volume);
  volume.connect(audioContext.destination);
  oscillator.start(start);
  oscillator.stop(start + 0.35);
}

function ensureAudioContext() {
  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) return null;
  if (!audioContext) audioContext = new AudioContextConstructor();
  return audioContext;
}

function playCheer() {
  const start = audioContext.currentTime;
  const duration = 2.5;
  const noiseBuffer = audioContext.createBuffer(1, Math.floor(audioContext.sampleRate * duration), audioContext.sampleRate);
  const samples = noiseBuffer.getChannelData(0);
  for (let index = 0; index < samples.length; index += 1) {
    samples[index] = (Math.random() * 2 - 1) * 0.35;
  }

  const noise = audioContext.createBufferSource();
  const crowdFilter = audioContext.createBiquadFilter();
  const crowdVolume = audioContext.createGain();
  noise.buffer = noiseBuffer;
  crowdFilter.type = "bandpass";
  crowdFilter.frequency.value = 950;
  crowdFilter.Q.value = 0.7;
  crowdVolume.gain.setValueAtTime(0.0001, start);
  crowdVolume.gain.exponentialRampToValueAtTime(0.055, start + 0.18);
  crowdVolume.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  noise.connect(crowdFilter);
  crowdFilter.connect(crowdVolume);
  crowdVolume.connect(audioContext.destination);
  noise.start(start);
  noise.stop(start + duration);

  for (let index = 0; index < 5; index += 1) {
    const voice = audioContext.createOscillator();
    const voiceFilter = audioContext.createBiquadFilter();
    const voiceVolume = audioContext.createGain();
    const voiceStart = start + index * 0.12;
    const pitch = 280 + Math.random() * 180;
    voice.type = "sawtooth";
    voice.frequency.setValueAtTime(pitch, voiceStart);
    voice.frequency.linearRampToValueAtTime(pitch + 300 + Math.random() * 180, voiceStart + 0.55);
    voice.frequency.linearRampToValueAtTime(pitch + 100, voiceStart + 1.8);
    voiceFilter.type = "lowpass";
    voiceFilter.frequency.value = 1250;
    voiceVolume.gain.setValueAtTime(0.0001, voiceStart);
    voiceVolume.gain.exponentialRampToValueAtTime(0.014, voiceStart + 0.18);
    voiceVolume.gain.exponentialRampToValueAtTime(0.0001, voiceStart + 2);
    voice.connect(voiceFilter);
    voiceFilter.connect(voiceVolume);
    voiceVolume.connect(audioContext.destination);
    voice.start(voiceStart);
    voice.stop(voiceStart + 2.05);
  }
}

function playNextNote() {
  if (!musicEnabled) return;

  playNote(melody[melodyIndex]);
  melodyIndex = (melodyIndex + 1) % melody.length;
  melodyTimer = window.setTimeout(playNextNote, 390);
}

async function toggleMusic() {
  const context = ensureAudioContext();
  if (!context) {
    actionStatus.textContent = "La musique n’est pas disponible dans ce navigateur.";
    return;
  }

  musicEnabled = !musicEnabled;

  try {
    if (musicEnabled) {
      await context.resume();
      musicLabel.textContent = "Mettre la musique en pause";
      musicButton.setAttribute("aria-pressed", "true");
      actionStatus.textContent = "";
      playNextNote();
    } else {
      window.clearTimeout(melodyTimer);
      await context.suspend();
      musicLabel.textContent = "Activer la musique";
      musicButton.setAttribute("aria-pressed", "false");
      actionStatus.textContent = "Musique en pause.";
    }
  } catch (error) {
    musicEnabled = !musicEnabled;
    musicLabel.textContent = musicEnabled ? "Mettre la musique en pause" : "Activer la musique";
    musicButton.setAttribute("aria-pressed", String(musicEnabled));
    actionStatus.textContent = "La musique n’a pas pu démarrer. Réessayez.";
    console.error("Impossible de démarrer ou de mettre en pause la musique.", error);
  }
}

async function startFinaleAudio() {
  const context = ensureAudioContext();
  if (!context) {
    actionStatus.textContent = "Le son n’est pas disponible dans ce navigateur.";
    return;
  }

  try {
    await context.resume();
    playCheer();
    if (!musicEnabled) {
      musicEnabled = true;
      musicLabel.textContent = "Mettre la musique en pause";
      musicButton.setAttribute("aria-pressed", "true");
      playNextNote();
    }
  } catch (error) {
    actionStatus.textContent = "Le son des festivités n’a pas pu démarrer.";
    console.error("Impossible de démarrer le son de la scène finale.", error);
  }
}

async function shareWishes() {
  const text = "Que 2027 vous apporte des rêves à poursuivre, des instants à chérir et des raisons de sourire. Bonne année ! ✨🎆";
  const url = window.location.protocol === "file:" ? "" : window.location.href;
  const message = url ? `${text}\n${url}` : text;

  shareFallback.hidden = true;
  if (navigator.share) {
    try {
      await navigator.share({ title: "Bonne année 2027", text, ...(url ? { url } : {}) });
      actionStatus.textContent = "Vos vœux ont été partagés.";
      return;
    } catch (error) {
      if (error.name === "AbortError") return;
      console.error("Le partage natif a échoué, tentative de copie.", error);
    }
  }

  if (navigator.clipboard && navigator.clipboard.writeText) {
    try {
      await navigator.clipboard.writeText(message);
      actionStatus.textContent = "Vos vœux ont été copiés. Il ne reste qu’à les envoyer !";
      return;
    } catch (error) {
      console.error("Impossible de copier les vœux dans le presse-papiers.", error);
    }
  }

  shareFallback.value = message;
  shareFallback.hidden = false;
  shareFallback.focus();
  shareFallback.select();
  actionStatus.textContent = "Copiez vos vœux ci-dessous pour les partager.";
}

function updateCountdown() {
  const now = new Date();
  const newYear = new Date(2027, 0, 1, 0, 0, 0);
  const remaining = newYear.getTime() - now.getTime();

  if (remaining <= 0) {
    countdown.hidden = true;
    celebrationMessage.hidden = false;
    openYearButton.hidden = false;
    return;
  }

  const totalSeconds = Math.floor(remaining / 1000);
  document.querySelector("#days").textContent = String(Math.floor(totalSeconds / 86400)).padStart(2, "0");
  document.querySelector("#hours").textContent = String(Math.floor((totalSeconds % 86400) / 3600)).padStart(2, "0");
  document.querySelector("#minutes").textContent = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, "0");
  document.querySelector("#seconds").textContent = String(totalSeconds % 60).padStart(2, "0");
}

function revealNewYear() {
  if (!arrivalScene.hidden) return;

  openYearButton.disabled = true;
  arrivalScene.hidden = false;
  arrivalScene.setAttribute("aria-hidden", "false");
  document.body.classList.add("has-arrival");
  const celebration = document.querySelector(".celebration");
  celebration.classList.add("has-opened");
  arrivalTitle.focus({ preventScroll: true });
  celebration.setAttribute("aria-hidden", "true");
  window.requestAnimationFrame(() => {
    window.requestAnimationFrame(() => {
      arrivalScene.classList.add("is-open");
    });
  });

  for (let index = 0; index < 7; index += 1) {
    window.setTimeout(
      () => launchRocket(window.innerWidth * (0.08 + Math.random() * 0.84), window.innerHeight * (0.12 + Math.random() * 0.42)),
      index * 180,
    );
  }
  startFinaleAudio();
}

function handleReducedMotionChange() {
  if (reducedMotion.matches) {
    window.cancelAnimationFrame(animationFrame);
    context.clearRect(0, 0, window.innerWidth, window.innerHeight);
    particles.length = 0;
    rockets.length = 0;
    return;
  }

  animationFrame = window.requestAnimationFrame(animate);
}

resizeCanvas();
updateCountdown();
window.setInterval(updateCountdown, 1000);
window.addEventListener("resize", resizeCanvas);
reducedMotion.addEventListener("change", handleReducedMotionChange);
celebrateButton.addEventListener("click", () => {
  for (let index = 0; index < 3; index += 1) {
    window.setTimeout(
      () => launchRocket(window.innerWidth * (0.2 + Math.random() * 0.6), window.innerHeight * (0.16 + Math.random() * 0.35)),
      index * 180,
    );
  }
});
openYearButton.addEventListener("click", revealNewYear);
musicButton.addEventListener("click", toggleMusic);
shareButton.addEventListener("click", shareWishes);

if (!reducedMotion.matches) {
  animationFrame = window.requestAnimationFrame(animate);
}
