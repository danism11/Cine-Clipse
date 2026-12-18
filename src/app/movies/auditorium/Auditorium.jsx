'use client';
import { useEffect, useRef } from 'react';

export default function Auditorium({ frames, active, expanded, seat, onReady }) {
  const stage = useRef(null);
  const scene = useRef(null);
  const latest = useRef(active);
  const sources = frames.map((frame) => frame.src).join('|');

  useEffect(() => {
    latest.current = active;
    scene.current?.select(active);
  }, [active]);
  useEffect(() => {
    scene.current?.setView(expanded);
  }, [expanded]);

  useEffect(() => {
    scene.current?.setSeat(expanded ? seat : null);
  }, [expanded, seat]);
  useEffect(() => {
    const element = stage.current;
    if (
      !window.WebGL2RenderingContext ||
      !window.IntersectionObserver ||
      !window.ResizeObserver ||
      navigator.connection?.saveData ||
      navigator.deviceMemory <= 2 ||
      navigator.hardwareConcurrency <= 2
    )
      return;

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let visible = false,
      disposed = false,
      loading = false,
      failed = false;
    const remove = () => {
      scene.current?.dispose();
      scene.current = null;
      onReady(false);
    };
    const fallback = () => {
      failed = true;
      remove();
    };
    const sync = async () => {
      if (disposed || failed) return;
      if (motion.matches) return remove();
      const show = visible && !document.hidden;
      if (scene.current) return scene.current.setVisible(show);
      if (!show || loading) return;
      loading = true;
      try {
        // Reuse the optimized Next images already displayed by Swiper.
        const images = Array.from(element.closest('.spotlight').querySelectorAll('img.still'));
        const [{ createAuditorium }] = await Promise.all([
          import('./theater'),
          ...images.map((img) => img.decode()),
        ]);
        if (disposed || !visible || document.hidden || motion.matches) return;
        scene.current = createAuditorium(element, images, latest.current, fallback);
        if (scene.current) onReady(true);
        else failed = true;
      } catch (error) {
        if (!disposed) {
          if (process.env.NODE_ENV === 'development') console.warn('Sala 3D no disponible', error);
          fallback();
        }
      } finally {
        loading = false;
      }
    };
    // Exclude the portion occluded by the fixed navigation on both layouts.
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        sync();
      },
      { rootMargin: '-74px 0px 0px' },
    );
    observer.observe(element);
    document.addEventListener('visibilitychange', sync);
    motion.addEventListener('change', sync);
    return () => {
      disposed = true;
      observer.disconnect();
      motion.removeEventListener('change', sync);
      document.removeEventListener('visibilitychange', sync);
      remove();
    };
  }, [sources, onReady]);
  return <div ref={stage} className="room-stage" aria-hidden="true" />;
}

export function ViewSwitch({ expanded, setExpanded, seated }) {
  useEffect(() => {
    if (!expanded) return;
    const close = (e) => {
      if (e.key === 'Escape' && !document.querySelector('.seat-picker[open]')) setExpanded(false);
    };
    document.addEventListener('keydown', close);
    return () => document.removeEventListener('keydown', close);
  }, [expanded, setExpanded]);
  return (
    <button
      className="room-view"
      aria-pressed={expanded}
      onClick={(e) => {
        if (!expanded) e.currentTarget.closest('.spotlight').scrollIntoView({ behavior: 'smooth' });
        setExpanded(!expanded);
      }}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        width="18"
        height="18"
        aria-hidden="true"
      >
        <path
          d={expanded ? 'M3 9h6V3m6 0v6h6M3 15h6v6m6 0v-6h6' : 'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6'}
        />
      </svg>
      {expanded ? (seated ? 'Salir' : 'Volver a la ficha') : 'Vista de sala'}
    </button>
  );
}
