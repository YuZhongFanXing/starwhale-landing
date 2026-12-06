import { scroll } from 'motion';

const sequence = document.querySelector('.scene-study');
const figures = [...sequence.querySelectorAll('figure')];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = value => Math.max(0, Math.min(value, 1));
const smooth = value => {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
};
let stop;

function render(progress) {
  const enterModel = smooth((progress - .15) / .27);
  const enterStars = smooth((progress - .55) / .29);
  const opacity = [1 - enterModel, enterModel * (1 - enterStars), enterStars];
  const zoom = [1 + .65 * smooth(progress / .43), 1 + .45 * smooth((progress - .42) / .43), 1.20 - .20 * enterStars];
  const active = opacity.indexOf(Math.max(...opacity));
  figures.forEach((figure, index) => {
    figure.style.opacity = opacity[index];
    figure.style.setProperty('--study-scale', zoom[index]);
    figure.inert = index !== active;
  });
}

function configure() {
  stop?.();
  stop = undefined;
  sequence.classList.toggle('is-playing', !reducedMotion.matches);
  if (reducedMotion.matches) {
    for (const figure of figures) {
      figure.removeAttribute('style');
      figure.inert = false;
    }
    return;
  }
  render(0);
  stop = scroll(render, { target: sequence, offset: ['start 84px', 'end end'] });
}
configure();
reducedMotion.addEventListener('change', configure);
