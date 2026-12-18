'use client';

import { useEffect, useRef, useState } from 'react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { EffectFade } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/effect-fade';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import Auditorium, { ViewSwitch } from './auditorium/Auditorium';
import './auditorium/premiere.css';
import { SeatControls } from './auditorium/SeatPicker';
import Link from 'next/link';
import Icon from '@/components/Icon';
import { scenes, ReserveButton, MovieFacts } from './MovieParts';
import FilmStrip from './FilmStrip';

const wide = {
  ...scenes,
  'Thunderbolts_.avif': '/images/cartelera/thunderbolts-equipo.webp',
};

export default function Carousel({ movies }) {
  const home = usePathname() === '/';
  const [ready, setReady] = useState(false);
  const [seat, setSeat] = useState(null);
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    if (!ready || !home) setExpanded(false);
  }, [ready, home]);
  useEffect(() => {
    if (!expanded) setSeat(null);
  }, [expanded]);
  const featured = Object.keys(wide)
    .map((poster) => movies.find((m) => m.poster === poster))
    .filter(Boolean);
  const slides = featured.length ? featured : movies.slice(0, 3);
  const frames = slides.map((movie) => ({
    id: movie.movie_id,
    title: movie.title,
    src: wide[movie.poster] ?? '/images/' + movie.poster,
  }));
  const slider = useRef(null);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(true);
  const [reduced, setReduced] = useState(true);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => {
      setReduced(motion.matches);
      setPaused(motion.matches);
    };
    update();
    motion.addEventListener('change', update);
    return () => motion.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (paused || focused || slides.length < 2) return;
    const timer = setInterval(() => {
      if (!document.hidden) slider.current?.slideNext();
    }, 8500);
    return () => clearInterval(timer);
  }, [paused, focused, index, slides.length]);

  const selectSlide = (i) => {
    slider.current?.slideTo(i);
    setPaused(true);
  };

  if (!slides.length) return null;
  return (
    <section
      className={
        home
          ? 'spotlight premiere' +
            (ready ? ' room-ready' : '') +
            (expanded ? ' in-room' : '') +
            (seat ? ' is-seated' : '')
          : 'spotlight'
      }
      aria-label="Películas destacadas"
      aria-roledescription="carrusel"
    >
      {home && (
        <Auditorium frames={frames} active={index} expanded={expanded} seat={seat} onReady={setReady} />
      )}
      <Swiper
        onSwiper={(instance) => {
          slider.current = instance;
        }}
        onSlideChange={(s) => setIndex(s.realIndex)}
        modules={[EffectFade]}
        effect="fade"
        fadeEffect={{ crossFade: true }}
        rewind
        speed={reduced ? 0 : 650}
        onSliderFirstMove={() => setPaused(true)}
      >
        {slides.map((movie, i) => (
          <SwiperSlide key={movie.movie_id}>
            <div className="scene" inert={index !== i || (home && expanded)}>
              <Image
                className={movie.poster === 'Thunderbolts_.avif' ? 'still ensemble' : 'still'}
                src={frames[i].src}
                alt=""
                fill
                sizes={
                  movie.poster === 'Thunderbolts_.avif'
                    ? '(max-width: 760px) 1050px, (max-width: 1440px) 1540px, 100vw'
                    : '100vw'
                }
                priority={i === 0}
              />
              <div className="wrap">
                <div
                  className="scene-copy"
                  onFocus={() => setFocused(true)}
                  onBlur={() => setFocused(false)}
                >
                  <span className="kicker">Película destacada</span>
                  <h2>{movie.title}</h2>
                  <MovieFacts movie={movie} />
                  <p>{movie.description?.split(/[.!?:]\s/)[0].replace(/([^.!?])$/, '$1.')}</p>
                  <div className="actions">
                    <ReserveButton movieId={movie.movie_id} movie={movie} />
                    <Link href={'/movies/' + movie.movie_id} className="btn glass">
                      Ver detalles <Icon name="arrow" size={18} />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </SwiperSlide>
        ))}
      </Swiper>
      {home && ready && expanded && seat && <div className="room-look" aria-hidden="true" />}
      {(slides.length > 1 || (home && ready)) && (
        <div className={slides.length === 1 ? 'wrap slide-bar solo' : 'wrap slide-bar'}>
          <div className="pager">
            <b>{String(index + 1).padStart(2, '0')}</b>
            <div className="meter">
              {frames.map((frame, i) => (
                <button
                  key={frame.id}
                  aria-label={'Ir a ' + frame.title}
                  aria-current={index === i}
                  onClick={() => selectSlide(i)}
                >
                  <i className={index === i ? 'current' : ''} />
                </button>
              ))}
            </div>
            <span>{String(slides.length).padStart(2, '0')}</span>
            <button
              className="motion"
              aria-label={paused ? 'Reproducir carrusel' : 'Pausar carrusel'}
              onClick={() => setPaused(!paused)}
            >
              <Icon name={paused ? 'play' : 'pause'} size={15} />
            </button>
          </div>
          {home && ready && <ViewSwitch seated={!!seat} expanded={expanded} setExpanded={setExpanded} />}
          {home && ready && expanded && <SeatControls seat={seat} setSeat={setSeat} />}
          {home ? (
            <div className="room-frames">
              {frames.map((frame, i) => (
                <button
                  key={frame.id}
                  aria-label={'Mostrar ' + frame.title}
                  aria-current={index === i}
                  onClick={() => selectSlide(i)}
                >
                  <Image src={frame.src} alt="" fill sizes="100px" />
                </button>
              ))}
            </div>
          ) : (
            <FilmStrip frames={frames} active={index} onSelect={selectSlide} />
          )}
          <div className="arrows">
            <button
              className="round"
              aria-label="Película anterior"
              onClick={() => {
                slider.current.slidePrev();
                setPaused(true);
              }}
            >
              <Icon name="left" />
            </button>
            <button
              className="round"
              aria-label="Película siguiente"
              onClick={() => {
                slider.current.slideNext();
                setPaused(true);
              }}
            >
              <Icon name="right" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
