const menuButton = document.querySelector('.menu-toggle');
const nav = document.querySelector('.nav');
menuButton?.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  menuButton.setAttribute('aria-expanded', String(open));
});
nav?.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
  nav.classList.remove('open');
  menuButton?.setAttribute('aria-expanded', 'false');
}));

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

for (const button of document.querySelectorAll('.copy-btn')) {
  button.addEventListener('click', async () => {
    const text = button.closest('.code-card').querySelector('code').textContent;
    try {
      await navigator.clipboard.writeText(text);
      button.textContent = 'Copied';
      setTimeout(() => button.textContent = 'Copy', 1400);
    } catch {
      button.textContent = 'Copy failed';
      setTimeout(() => button.textContent = 'Copy', 1400);
    }
  });
}
