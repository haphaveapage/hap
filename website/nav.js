/* The menu button on phones and tablets. Used by every page with the main navigation. */
{
const nav = document.querySelector('#nav'), button = document.querySelector('#menu'), links = document.querySelector('#links');
const wide = matchMedia('(min-width:1121px)');
const open = on => {
  nav.classList.toggle('open', on);
  document.documentElement.classList.toggle('menu-open', on);
  button.setAttribute('aria-expanded', on);
  button.setAttribute('aria-label', on ? 'Close menu' : 'Open menu');
};
button.addEventListener('click', () => open(!nav.classList.contains('open')));
nav.addEventListener('click', e => { if (e.target.closest('a')) open(false); });
nav.addEventListener('focusout', e => { if (e.relatedTarget && !nav.contains(e.relatedTarget)) open(false); });
addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { open(false); button.focus(); } });
wide.addEventListener('change', () => open(false));
}
