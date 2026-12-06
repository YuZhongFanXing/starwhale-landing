import { animate, scroll, stagger } from 'motion';
import audioUrl from './media/xing-chen-da-hai.mp3?url';

const opening = document.querySelector('.opening');
const scene = document.querySelector('.scene');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const theme = document.querySelector('.theme');
const root = document.documentElement;

theme.addEventListener('click', () => {
  const night = root.toggleAttribute('data-night');
  theme.setAttribute('aria-pressed', String(night));
});

const soundtrack = document.querySelector('#soundtrack');
const music = document.querySelector('.music');
const musicStatus = document.querySelector('.music-status');
const musicPreferenceKey = 'stargazer.music';
let musicEnabled = true;
let musicFailed = false;
let musicAttempt = 0;

try {
  musicEnabled = localStorage.getItem(musicPreferenceKey) !== 'off';
} catch {
  // Playback still works when the browser disables storage.
}

function updateMusicButton() {
  music.toggleAttribute('data-playing', musicEnabled && !musicFailed);
  const action = musicFailed ? '重试播放' : (musicEnabled ? '关闭' : '开启');
  music.setAttribute('aria-label', `${action}背景音乐《星辰大海》`);
}

function listenForMusicGesture(listen) {
  if (listen) {
    document.addEventListener('click', resumeMusicFromGesture, true);
    document.addEventListener('keydown', resumeMusicFromGesture, true);
  } else {
    document.removeEventListener('click', resumeMusicFromGesture, true);
    document.removeEventListener('keydown', resumeMusicFromGesture, true);
  }
}

function resumeMusicFromGesture(event) {
  if (!event.isTrusted || music.contains(event.target) || !soundtrack.paused) return;
  if (event.type === 'keydown' && (event.repeat || !['Enter', ' '].includes(event.key))) return;
  void playMusic();
}

function showMusicError() {
  if (!musicEnabled) return;
  musicFailed = true;
  listenForMusicGesture(false);
  musicStatus.textContent = '音乐加载失败，点按重试。';
  musicStatus.hidden = false;
  updateMusicButton();
}

soundtrack.addEventListener('playing', () => {
  if (!musicEnabled) {
    soundtrack.pause();
    return;
  }
  listenForMusicGesture(false);
  musicStatus.hidden = true;
});
soundtrack.addEventListener('error', () => {
  if (soundtrack.error) showMusicError();
});

async function playMusic() {
  const attempt = ++musicAttempt;
  musicFailed = false;
  musicStatus.hidden = true;
  updateMusicButton();
  if (!soundtrack.hasAttribute('src') || soundtrack.error) {
    soundtrack.src = audioUrl;
  }

  try {
    await soundtrack.play();
  } catch (error) {
    if (attempt !== musicAttempt || !musicEnabled) return;
    if (error.name === 'NotAllowedError') {
      listenForMusicGesture(true);
      musicStatus.textContent = '轻触页面播放《星辰大海》';
      musicStatus.hidden = false;
    } else if (error.name !== 'AbortError') {
      showMusicError();
    }
  }
}

music.addEventListener('click', () => {
  musicEnabled = !musicEnabled || musicFailed;
  try {
    localStorage.setItem(musicPreferenceKey, musicEnabled ? 'on' : 'off');
  } catch {
    // The current page keeps the choice when storage is unavailable.
  }

  if (musicEnabled) {
    void playMusic();
  } else {
    musicAttempt++;
    listenForMusicGesture(false);
    soundtrack.pause();
    musicStatus.hidden = true;
    updateMusicButton();
  }
});

updateMusicButton();
if (musicEnabled) {
  listenForMusicGesture(true);
  void playMusic();
}

const chapterLinks = document.querySelectorAll('.navigation a');
function updateNavigation() {
  for (const link of chapterLinks) {
    if (link.hash === location.hash) {
      link.setAttribute('aria-current', 'location');
    } else {
      link.removeAttribute('aria-current');
    }
  }
}
window.addEventListener('hashchange', updateNavigation);
updateNavigation();

function animateTitle() {
  const lines = document.querySelectorAll('.hero-line');
  for (const line of lines) {
    const letters = [...line.textContent].map((character) => {
      const letter = document.createElement('span');
      letter.className = 'hero-letter';
      letter.textContent = character;
      return letter;
    });
    line.replaceChildren(...letters);
  }

  return animate('.hero-letter', { opacity: [.24, 1], y: [9, 0] }, {
    duration: .62,
    delay: stagger(.055, { startDelay: .08 }),
    ease: [.22, 1, .36, 1],
  });
}


const title = document.querySelector('h1');
const heroCopy = document.querySelector('.hero-copy');
const declaration = document.querySelector('.declaration-text');
let renderer;
let loadingScene;
let progress = 0;
let unsubscribe;
let titleAnimation;

function setProgress(value) {
  progress = value;
  const fade = Math.max(0, Math.min(1, (value - .34) / .3));
  opening.style.setProperty('--story-fade', String(fade));
  opening.style.setProperty('--scene-exit', String(Math.max(0, (value - .76) / .24)));
  renderer?.setProgress(value);
}

function syncMotion() {
  unsubscribe?.();
  unsubscribe = undefined;
  if (reducedMotion.matches) {
    titleAnimation?.complete();
    opening.removeAttribute('data-motion');
    setProgress(0);
    return;
  }

  opening.setAttribute('data-motion', '');
  const titleLetters = [...declaration.textContent];
  declaration.style.setProperty('--typing-steps', titleLetters.length);
  unsubscribe = scroll(setProgress, { target: opening, offset: ['start start', 'end end'] });
  loadingScene ??= import('./scene.js').then(async ({ createScene }) => {
    renderer = await createScene(scene, title);
    renderer.setProgress(progress);
  }).catch((error) => {
    scene.dataset.renderer = 'poster';
    console.warn('动态场景不可用，已切换为原画。', error);
  });
}

scene.addEventListener('pointermove', (event) => {
  if (reducedMotion.matches || event.pointerType !== 'mouse') return;
  const bounds = scene.getBoundingClientRect();
  const x = (event.clientX - bounds.left) / bounds.width - .5;
  const y = (event.clientY - bounds.top) / bounds.height - .5;
  title.style.translate = `${x * 10}px ${y * 7}px`;
}, { passive: true });
function resetTitle() {
  title.style.translate = '';
}
scene.addEventListener('pointerleave', resetTitle);
heroCopy.addEventListener('focusin', resetTitle);
reducedMotion.addEventListener('change', () => {
  resetTitle();
  syncMotion();
});
if (!reducedMotion.matches) titleAnimation = animateTitle();
syncMotion();
