export default function scrollToListing() {
  const section = document.getElementById('cartelera');
  if (!section) return;
  section.focus({ preventScroll: true });
  section.scrollIntoView({
    block: 'start',
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
  });
}
