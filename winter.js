(() => {
  'use strict';

  const winter = true;
  const autumn = false;
  const leadPhoto = document.querySelector(autumn || !winter ? '.hero-photo-feature img' : '.hero-photo-christmas img');
  if (leadPhoto) {
    leadPhoto.fetchPriority = 'high';
    leadPhoto.loading = 'eager';
  }
  if (!winter && !autumn) return;

  const season = autumn ? 'autumn' : 'winter';
  const stage = document.querySelector('[data-season-scene="home"], [data-season-scene="' + season + '"]');
  if (!stage) return;

  document.documentElement.classList.add('seasonal', season);
  document.querySelectorAll('[data-season-only="' + season + '"]').forEach(element => { element.hidden = false; });
  if (autumn) {
    document.querySelectorAll('[data-hide-in-autumn]').forEach(element => { element.hidden = true; });
    const category = document.querySelector('.category-autumn');
    if (category) category.parentElement.prepend(category);
  }

  const particles = document.createElement('div');
  particles.id = 'seasonParticles';
  particles.className = 'season-fall';
  particles.setAttribute('aria-hidden', 'true');
  const count = autumn ? 22 : 32;
  const baseSize = autumn ? 9 : 2;
  const effectName = autumn ? 'liście' : 'śnieg';

  for (let index = 0; index < count; index++) {
    const particle = document.createElement('span');
    const duration = 8 + index % 8 * 1.6;
    const delay = -(index * 13 % 97) / 97 * duration;
    const drift = (index * 17 % 59 - 29) * (autumn ? 2.4 : 1);
    particle.className = 'season-particle';
    particle.style.setProperty('--fall-x', (index * 29 + 7) % 100 + '%');
    particle.style.setProperty('--fall-size', baseSize + index % 4 * (autumn ? 2 : 1) + 'px');
    particle.style.setProperty('--fall-opacity', .28 + (index % 5) * .12);
    particle.style.setProperty('--fall-duration', duration + 's');
    particle.style.setProperty('--fall-delay', delay.toFixed(2) + 's');
    particle.style.setProperty('--fall-drift', drift + 'px');
    particles.append(particle);
  }

  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'season-fall-toggle';
  toggle.setAttribute('aria-controls', particles.id);
  toggle.textContent = 'Wstrzymaj ' + effectName;
  toggle.addEventListener('click', () => {
    const paused = particles.classList.toggle('season-fall-paused');
    toggle.textContent = (paused ? 'Wznów ' : 'Wstrzymaj ') + effectName;
  });

  stage.append(particles, toggle);

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      particles.classList.toggle('season-fall-offscreen', !entry.isIntersecting);
    });
    observer.observe(stage);
  }
})();
