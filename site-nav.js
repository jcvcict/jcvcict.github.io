(() => {
  const nav = document.querySelector('header nav');
  const menu = document.querySelector('#menu');
  const projects = nav?.querySelector('.nav-projects');
  if (!nav || !menu) return;
  const close = () => {
    nav.classList.remove('open');
    menu.setAttribute('aria-expanded', 'false');
    if (projects) projects.open = false;
  };
  menu.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    menu.setAttribute('aria-expanded', String(open));
    if (!open && projects) projects.open = false;
  });
  nav.addEventListener('click', event => {
    if (event.target.closest('a')) close();
  });
  document.addEventListener('click', event => {
    if (!event.target.closest('header')) close();
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (projects?.open) {
      projects.open = false;
      projects.querySelector('summary').focus();
    } else if (nav.classList.contains('open')) {
      close();
      menu.focus();
    }
  });
  matchMedia('(min-width: 851px)').addEventListener('change', close);
})();
