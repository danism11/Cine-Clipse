'use client';

import Image from 'next/image';
import { useEffect, useRef } from 'react';

// Los botones HTML siguen siendo el único destino de los clics y del teclado.
// La película se superpone cuando está lista la primera imagen de WebGL.
export default function FilmStrip({ frames, active, onSelect }) {
  const root = useRef(null);
  const scene = useRef(null);
  const sources = frames.map((frame) => frame.src).join('|');

  useEffect(() => {
    const element = root.current;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (
      !window.WebGL2RenderingContext ||
      !window.IntersectionObserver ||
      !window.ResizeObserver ||
      navigator.connection?.saveData ||
      navigator.deviceMemory <= 2 ||
      navigator.hardwareConcurrency <= 2
    )
      return;

    let visible = false;
    let disposed = false;
    let loading = false;
    let failed = false;

    const remove = () => {
      scene.current?.dispose();
      scene.current = null;
      delete element.dataset.rendered;
    };

    const sync = async () => {
      if (disposed || failed) return;
      if (reduced.matches) return remove();
      const show = visible && !document.hidden;
      if (scene.current) return scene.current.setVisible(show);
      if (!show || loading) return;

      loading = true;
      try {
        const images = Array.from(element.querySelectorAll('img'));
        await Promise.all(images.map((image) => image.decode()));
        if (disposed || !visible || document.hidden || reduced.matches) return;
        const { createStrip } = await import('./filmRenderer');
        if (disposed || !visible || document.hidden || reduced.matches) return;
        scene.current = createStrip(element, images, () => {
          failed = true;
          remove();
        });
        if (scene.current) element.dataset.rendered = 'true';
        else failed = true;
      } catch {
        failed = true;
        remove();
      } finally {
        loading = false;
      }
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(element);
    document.addEventListener('visibilitychange', sync);
    reduced.addEventListener('change', sync);
    return () => {
      disposed = true;
      observer.disconnect();
      document.removeEventListener('visibilitychange', sync);
      reduced.removeEventListener('change', sync);
      remove();
    };
  }, [sources]);

  useEffect(() => {
    scene.current?.select(active);
  }, [active]);

  return (
    <div
      ref={root}
      className="film-strip"
      role="group"
      aria-label="Elegir película destacada"
      onPointerMove={(event) => {
        const rect = root.current.getBoundingClientRect();
        scene.current?.tilt(
          (event.clientX - rect.left) / rect.width - 0.5,
          (event.clientY - rect.top) / rect.height - 0.5,
        );
      }}
      onPointerLeave={() => scene.current?.tilt(0, 0)}
      onPointerCancel={() => scene.current?.tilt(0, 0)}
    >
      {frames.map((frame, i) => (
        <button
          key={frame.id}
          aria-label={'Mostrar ' + frame.title}
          aria-current={i === active}
          onClick={() => onSelect(i)}
          onFocus={() => scene.current?.tilt((i - active) * 0.14, 0)}
          onBlur={() => scene.current?.tilt(0, 0)}
        >
          <Image src={frame.src} alt="" fill sizes="(max-width: 760px) 135px, 240px" />
        </button>
      ))}
    </div>
  );
}
