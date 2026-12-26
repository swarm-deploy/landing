const menuButton = document.querySelector('.menu-toggle');
const nav = document.querySelector('.nav');
const mobile = window.matchMedia('(max-width: 720px)');

function setMenu(open) {
  nav.classList.toggle('open', open);
  menuButton.setAttribute('aria-expanded', String(open));
}

menuButton.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
document.addEventListener('click', event => {
  if (nav.classList.contains('open') && !menuButton.contains(event.target)) setMenu(false);
});
window.addEventListener('scroll', () => {
  if (nav.classList.contains('open')) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false);
    menuButton.focus();
  }
});

const contents = document.querySelector('.contents');
if (contents) contents.open = !mobile.matches;
mobile.addEventListener('change', () => {
  setMenu(false);
  if (contents) contents.open = !mobile.matches;
});

if ('IntersectionObserver' in window) {
  document.documentElement.classList.add('animated');
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    }
  }, { threshold: 0 });

  document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
}

const codeSize = new ResizeObserver(entries => {
  for (const { target } of entries) {
    target.parentElement.classList.toggle('wide', target.scrollWidth > target.clientWidth);
  }
});

for (const pre of document.querySelectorAll('.prose pre, .quick-example pre')) {
  const code = pre.querySelector('code');
  const card = document.createElement('div');
  card.className = 'code-card';
  const head = document.createElement('div');
  head.className = 'code-head';
  const label = document.createElement('span');
  label.textContent = pre.dataset.title || code.dataset.lang?.toUpperCase() || 'Code';
  const button = document.createElement('button');
  button.className = 'copy-btn';
  button.textContent = 'Copy';
  button.setAttribute('aria-live', 'polite');
  head.append(label, button);
  pre.replaceWith(card);
  card.append(head, pre);
  codeSize.observe(pre);

  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(code.textContent.trimEnd());
      button.textContent = 'Copied';
    } catch {
      button.textContent = 'Copy failed';
    }
    setTimeout(() => button.textContent = 'Copy', 1400);
  });
}

const viewer = document.querySelector('.viewer');
if (viewer?.showModal) {
  const image = viewer.querySelector('img');
  const frame = viewer.querySelector('.viewer-frame');
  const zoom = viewer.querySelector('.zoom');

  function setZoom(enlarged, x = 0.5, y = 0.5) {
    frame.classList.toggle('enlarged', enlarged);
    zoom.textContent = enlarged ? 'Fit to screen' : 'Zoom in';
    frame.scrollLeft = image.clientWidth * x - frame.clientWidth / 2;
    frame.scrollTop = image.clientHeight * y - frame.clientHeight / 2;
  }

  for (const link of document.querySelectorAll('a[href^="/screenshots/"]')) {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      image.src = link.href;
      image.alt = link.querySelector('img').alt;
      viewer.showModal();
      setZoom(false);
    });
  }
  zoom.addEventListener('click', () => setZoom(!frame.classList.contains('enlarged')));
  image.addEventListener('click', event => {
    setZoom(!frame.classList.contains('enlarged'),
      event.offsetX / image.clientWidth, event.offsetY / image.clientHeight);
  });
}
