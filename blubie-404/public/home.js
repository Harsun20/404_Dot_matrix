(() => {
  'use strict';

  const button = document.getElementById('go');
  const message = document.getElementById('msg');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let started = false;

  button.addEventListener('click', () => {
    if (started) return;
    started = true;
    button.disabled = true;
    document.body.classList.add('is-searching');

    window.setTimeout(() => {
      message.textContent = 'No file here. Following the trail…';
    }, reduced ? 100 : 1800);

    window.setTimeout(() => {
      window.location.assign('/ghost?afterSearch=1');
    }, reduced ? 400 : 3400);
  });
})();
