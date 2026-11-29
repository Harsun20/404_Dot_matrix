(() => {
  const go = document.getElementById('go'), msg = document.getElementById('msg');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let started = false;
  go.addEventListener('click', () => {
    if (started) return; started = true; go.disabled = true;
    document.body.classList.add('is-searching');
    setTimeout(() => { msg.textContent = 'No file here. Following the trail…'; }, calm ? 100 : 1800);
    setTimeout(() => location.assign('/ghost?afterSearch=1'), calm ? 400 : 3400);
  });
})();
