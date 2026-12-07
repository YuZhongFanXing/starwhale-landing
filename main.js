import { createCrossing } from './crossing.js';
import './studio.css';
import { entrance } from './entrances.js';
import { animate, stagger } from 'motion';
import { cue, divePose } from './whale-motion.js';
import audioUrl from './media/xing-chen-da-hai.mp3?url';

const opening = document.querySelector('.opening');
const scene = document.querySelector('.scene');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const theme = document.querySelector('.theme');
const root = document.documentElement;
const mobile = matchMedia('(max-width: 760px)');
const poster = scene.querySelector('picture img');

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
  if (!musicEnabled || document.hidden) {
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
  if (document.hidden) return;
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

function pauseBackgroundMusic() {
  musicAttempt++;
  soundtrack.pause();
}

function resumeVisibleMusic() {
  if (!document.hidden && musicEnabled && !musicFailed && soundtrack.hasAttribute('src') && soundtrack.paused) {
    void playMusic();
  }
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) pauseBackgroundMusic();
  else resumeVisibleMusic();
});
window.addEventListener('pagehide', pauseBackgroundMusic);
window.addEventListener('pageshow', event => {
  if (event.persisted) resumeVisibleMusic();
});

updateMusicButton();
if (musicEnabled) {
  listenForMusicGesture(true);
  if (!mobile.matches) void playMusic();
}

const panels = new Map(
  [...document.querySelectorAll('.deck section[id]')].map(panel => [panel.id, panel])
);
const navigation = [...document.querySelectorAll('.toolbar a[href^="#"]')];
const collections = document.querySelector('.orbits');
const dive = opening.querySelector('[data-dive]');
const handoff = document.querySelector('.dive-handoff');
const title = document.querySelector('h1');
const heroCopy = document.querySelector('.hero-copy');
const declaration = document.querySelector('.declaration-text');

let chapter;
let transition;
let renderer;
let loadingScene;
let titleAnimation;
let progress = 0;
let diveFrame;
let handoffAnimation;
let rising = false;
const crossing = createCrossing(handoff, opening);

function stopDive() {
  rising = false;
  crossing.canvas.removeAttribute("data-active");
  cancelAnimationFrame(diveFrame);
  diveFrame = undefined;
  dive.removeAttribute('aria-disabled');
  opening.removeAttribute('data-diving');
  scene.removeAttribute('data-fallback-dive');
  setProgress(0);
}

function showChapter(id, focus = false) {
  if (chapter === id) return;
  handoffAnimation?.cancel();
  handoffAnimation = undefined;
  handoff.removeAttribute('data-visible');
  panels.get('projects').removeAttribute('data-revealing');
  stopDive();
  chapter = id;
  document.body.dataset.chapter = id;
  for (const [name, panel] of panels) panel.hidden = name !== id;
  collections.hidden = id !== 'projects' && id !== 'about';
  for (const link of navigation) {
    if (link.hash === '#' + id) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  const panel = panels.get(id);
  panel.dispatchEvent(new Event('chapter:shown'));
  if (focus) panel.focus({preventScroll: true});
}

function navigate(id, focus = true) {
  const hash = '#' + id;
  if (location.hash !== hash) history.pushState(null, '', hash);
  showChapter(id, focus);
}

function restoreChapter(focus = false) {
  transition?.abort();
  if (diveFrame !== undefined) stopDive();
  let id = location.hash.slice(1);
  if (id === 'academic') {
    id = 'journey';
    history.replaceState(null, '', '#journey');
  }
  showChapter(panels.has(id) ? id : 'home', focus);
}

document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (!link || event.defaultPrevented || event.button !== 0 ||
      event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const id = link.hash.slice(1);
  if (!panels.has(id)) return;
  event.preventDefault();
  if (diveFrame !== undefined) return;
  if (chapter === 'projects' && id === 'home') {
    if (reducedMotion.matches) return navigate('home');
    const panel = panels.get('projects');
    const controller = new AbortController();
    if (transition) return;
    transition = controller;
    const fade = panel.animate([{opacity:1},{opacity:0}], {duration:220});
    handoff.setAttribute('data-visible','');
    handoff.style.setProperty('--waterline','-5%');
    handoff.style.setProperty('--depth','1');
    handoff.style.zIndex = '0';
    fade.finished.then(() => {
      handoff.style.zIndex = '';
      transition = undefined;
      if (controller.signal.aborted) return;
      navigate('home');
      rising = true;
      playCrossing();
    });
    return;
  }
  if (link.closest('.home-links')) {
    if (transition || diveFrame !== undefined) return;
    if (id === 'projects') return startDive();
    if (!reducedMotion.matches) {
      const controller = new AbortController();
      transition = controller;
      entrance(id, renderer, controller.signal)
        .catch(error => console.warn('转场未能完整播放', error))
        .finally(() => {
          transition = undefined;
          if (!controller.signal.aborted) navigate(id);
        });
      return;
    }
  }
  navigate(id);
});
window.addEventListener('popstate', () => restoreChapter(true));
window.addEventListener('hashchange', () => restoreChapter(true));

function animateTitle() {
  for (const line of document.querySelectorAll('.hero-line')) {
    const letters = [...line.textContent].map(character => {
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

function setProgress(value) {
  progress = value;
  opening.style.setProperty('--story-fade', rising ? 1-cue(value,.79,1) : cue(value,0,.25));
  const breach = rising ? 0 : Math.min(1, value / .68);
  renderer?.setProgress(breach);
  if (scene.hasAttribute('data-fallback-dive')) {
    const pose = divePose(breach, matchMedia('(max-width:760px)').matches);
    const whale = scene.querySelector('.breach-whale');
    whale.style.left = (1155 + pose.liftX) / 2563 * 100 + '%';
    whale.style.top = (535 + pose.liftY) / 1440 * 100 + '%';
    whale.style.transform = 'translate(-43.5%, -41.6%) rotate(' + pose.divePitch + 'rad) scale(' + pose.size + ')';
  }
  const pursuit = rising ? 0 : cue(value,.31,.57);
  opening.style.setProperty('--pursuit', pursuit);
  opening.style.setProperty('--camera', rising ? 1-cue(value,.59,1) : pursuit);
  if (opening.hasAttribute('data-diving')) {
    handoff.setAttribute('data-visible','');
    if (rising || value >= .48) crossing.draw(rising ? value : (value - .48) / .52,rising,breach);
    else handoff.style.setProperty('--waterline','105%');
  } else handoff.removeAttribute('data-visible');

}

function enterProjects(reveal = false) {
  navigate('projects');
  if (!reveal) return;

  const projects = panels.get('projects');
  projects.setAttribute('data-revealing', '');
  handoff.setAttribute('data-visible', '');
  handoff.style.setProperty('--waterline', '-5%');
  handoff.style.setProperty('--depth', '1');
  const animation = handoff.animate([{ opacity: 1 }, { opacity: 0 }], {
    duration: 360, easing: 'ease-out', fill: 'forwards',
  });
  handoffAnimation = animation;
  animation.onfinish = () => {
    handoff.removeAttribute('data-visible');
    projects.removeAttribute('data-revealing');
    animation.cancel();
    handoffAnimation = undefined;
  };
}

function startDive() {
  if (diveFrame !== undefined) return;
  if (reducedMotion.matches) {
    enterProjects();
    return;
  }

  playCrossing();
}

function playCrossing() {
  scene.toggleAttribute('data-fallback-dive', !rising && scene.dataset.renderer !== 'webgl');
  crossing.measure();
  crossing.canvas.setAttribute('data-active','');
  dive.setAttribute('aria-disabled', 'true');
  opening.setAttribute('data-diving', '');

  setProgress(0);
  const began = performance.now();
  const run = time => {
    setProgress(Math.min(1, (time - began) / (rising ? 3000 : 4750)));
    if (progress < 1) diveFrame = requestAnimationFrame(run);
    else if (rising) stopDive();
    else enterProjects(true);
  };
  diveFrame = requestAnimationFrame(run);
}

function syncMotion() {
  if (reducedMotion.matches) {
    titleAnimation?.complete();
    opening.removeAttribute('data-motion');
    if (diveFrame !== undefined) rising ? stopDive() : enterProjects();
    return;
  }

  opening.setAttribute('data-motion', '');
  declaration.style.setProperty('--typing-steps', String([...declaration.textContent].length));
  loadingScene ??= poster.decode().catch(() => {}).then(() => new Promise(resolve => {
    if ('requestIdleCallback' in window) window.requestIdleCallback(resolve, { timeout: 800 });
    else setTimeout(resolve, 100);
  })).then(() => import('./scene.js')).then(async ({ createScene }) => {
    renderer = await createScene(scene, title);

  }).catch(error => {
    scene.dataset.renderer = 'poster';
    console.warn('动态场景不可用，已切换为原画。', error);
  });
}

scene.addEventListener('pointermove', event => {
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
restoreChapter();
if (!reducedMotion.matches) titleAnimation = animateTitle();
syncMotion();
