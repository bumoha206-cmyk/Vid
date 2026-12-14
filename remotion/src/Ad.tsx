import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Easing,
  OffthreadVideo,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {FONT} from './fonts';
import timeline from './timeline.json';

type Scene = (typeof timeline.scenes)[number];

const YELLOW = '#F5C518';
const TEAL_GLOW = 'rgba(150, 245, 240, 0.55)';
const T = timeline.text;
const scene = (id: string) => timeline.scenes.find((s) => s.id === id) as Scene;

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

/* ---------- footage ---------- */

const Shot: React.FC<{s: Scene}> = ({s}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = frame / s.dur;
  const zoom = s.zoom ?? [1, 1];
  const pan = s.panX ?? [0, 0];
  const z = interpolate(p, [0, 1], zoom, {easing: Easing.inOut(Easing.quad)});
  const x = interpolate(p, [0, 1], pan, {easing: Easing.inOut(Easing.quad)});
  return (
    <AbsoluteFill style={{overflow: 'hidden', background: '#000'}}>
      <OffthreadVideo
        src={staticFile('clip.mp4')}
        muted
        trimBefore={Math.round((s.src ?? 0) * fps)}
        playbackRate={s.rate ?? 1}
        style={{width: '100%', height: '100%', objectFit: 'cover', transform: `translateX(${x}px) scale(${z})`}}
      />
    </AbsoluteFill>
  );
};

/* ---------- overlays ---------- */

const Grain: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{mixBlendMode: 'overlay', opacity: 0.09, pointerEvents: 'none'}}>
      <svg width="1080" height="1920">
        <filter id="grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={frame % 12} />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="1080" height="1920" filter="url(#grain)" />
      </svg>
    </AbsoluteFill>
  );
};

const Vignette: React.FC = () => (
  <AbsoluteFill
    style={{background: 'radial-gradient(ellipse at 50% 45%, transparent 45%, rgba(0,8,10,0.75) 100%)', pointerEvents: 'none'}}
  />
);

const Flash: React.FC<{len?: number; peak?: number}> = ({len = 8, peak = 0.75}) => {
  const frame = useCurrentFrame();
  const o = interpolate(frame, [0, len], [peak, 0], clamp);
  return <AbsoluteFill style={{background: 'rgb(210, 255, 252)', opacity: o, mixBlendMode: 'screen'}} />;
};

/** Light beams fanning upward from below the title, like the reference's spotlights. */
const Beams: React.FC<{originY: number; topY: number; strength: number}> = ({originY, topY, strength}) => {
  const frame = useCurrentFrame();
  const count = 9;
  const beams = Array.from({length: count}, (_, i) => {
    const spread = (i - (count - 1) / 2) / ((count - 1) / 2); // -1..1
    const sway = Math.sin(frame * 0.045 + i * 1.7) * 22;
    const topX = 540 + spread * 430 + sway;
    const w = 46 + (i % 3) * 18;
    return `540,${originY} ${topX - w / 2},${topY} ${topX + w / 2},${topY}`;
  });
  return (
    <AbsoluteFill style={{mixBlendMode: 'screen', opacity: strength, pointerEvents: 'none'}}>
      <svg width="1080" height="1920">
        <defs>
          <linearGradient id="beam" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="rgb(170,255,245)" stopOpacity="0.0" />
            <stop offset="0.35" stopColor="rgb(170,255,245)" stopOpacity="0.55" />
            <stop offset="1" stopColor="rgb(200,255,250)" stopOpacity="0.05" />
          </linearGradient>
          <filter id="beamBlur">
            <feGaussianBlur stdDeviation="7" />
          </filter>
          <radialGradient id="haze" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor={TEAL_GLOW} />
            <stop offset="1" stopColor="rgba(0,0,0,0)" />
          </radialGradient>
        </defs>
        <ellipse cx="540" cy={topY + 120} rx="560" ry="300" fill="url(#haze)" />
        <g filter="url(#beamBlur)">
          {beams.map((pts, i) => (
            <polygon key={i} points={pts} fill="url(#beam)" />
          ))}
        </g>
      </svg>
    </AbsoluteFill>
  );
};

/* ---------- scenes ---------- */

const OpenScene: React.FC = () => {
  const frame = useCurrentFrame();
  const s = scene('open');
  // "lights on": dark, flicker twice, then settle
  const flicker = [13, 14, 19, 20, 21].includes(frame);
  const dark = flicker ? 0.25 : interpolate(frame, [0, 26, 50], [1, 0.85, 0.15], clamp);
  const glow = flicker ? 0.9 : interpolate(frame, [24, 40, s.dur], [0, 0.55, 0.35], clamp);
  return (
    <AbsoluteFill>
      <Shot s={s} />
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at 52% 46%, ${TEAL_GLOW} 0%, rgba(120,230,230,0.15) 25%, transparent 50%)`,
          mixBlendMode: 'screen',
          opacity: glow,
        }}
      />
      <AbsoluteFill style={{background: '#000', opacity: dark}} />
    </AbsoluteFill>
  );
};

const TitleScene: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = scene('title');
  const pop = spring({frame: frame - 4, fps, config: {damping: 14, mass: 0.9}});
  const sub = spring({frame: frame - 16, fps, config: {damping: 16}});
  const beamIn = interpolate(frame, [0, 22], [0, 1], clamp);
  const out = interpolate(frame, [s.dur - 10, s.dur], [1, 0], clamp);
  const blur = interpolate(pop, [0, 1], [18, 0]);
  return (
    <AbsoluteFill>
      <Shot s={s} />
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(0,10,12,0.85) 0%, rgba(0,10,12,0.35) 45%, transparent 70%)'}} />
      <Beams originY={980} topY={250} strength={beamIn * 0.95 * out} />
      <Flash len={10} peak={0.55} />
      <AbsoluteFill style={{opacity: out}}>
        <svg width="1080" height="1920" style={{position: 'absolute', inset: 0}}>
          <defs>
            <path id="arc" d="M 80 560 Q 540 300 1000 560" />
            <filter id="titleGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="14" result="b" />
              <feFlood floodColor="rgb(160,255,245)" floodOpacity="0.55" />
              <feComposite in2="b" operator="in" result="g" />
              <feMerge>
                <feMergeNode in="g" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          <g
            style={{
              transformOrigin: '540px 470px',
              transform: `scale(${interpolate(pop, [0, 1], [0.82, 1])})`,
              opacity: pop,
              filter: `blur(${blur}px)`,
            }}
          >
            <text
              fontFamily={FONT}
              fontWeight={900}
              fontSize={210}
              fill="#F4F7F7"
              filter="url(#titleGlow)"
              direction="rtl"
            >
              <textPath href="#arc" startOffset="50%" textAnchor="middle">
                {T.title}
              </textPath>
            </text>
          </g>
        </svg>
        <div
          style={{
            position: 'absolute',
            top: 560,
            width: '100%',
            textAlign: 'center',
            fontFamily: FONT,
            fontWeight: 900,
            fontSize: 120,
            color: YELLOW,
            direction: 'rtl',
            opacity: sub,
            transform: `translateY(${interpolate(sub, [0, 1], [30, 0])}px)`,
            textShadow: '0 0 30px rgba(245,197,24,0.45)',
          }}
        >
          {T.subtitle}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const DetailScene: React.FC<{s: Scene; index: number}> = ({s, index}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const inn = spring({frame: frame - 3, fps, config: {damping: 18}});
  const out = interpolate(frame, [s.dur - 6, s.dur], [1, 0], clamp);
  return (
    <AbsoluteFill>
      <Shot s={s} />
      <AbsoluteFill style={{background: 'linear-gradient(0deg, rgba(0,10,12,0.8) 0%, transparent 38%)'}} />
      <Flash />
      <div
        style={{
          position: 'absolute',
          bottom: 300,
          width: '100%',
          textAlign: 'center',
          opacity: inn * out,
          transform: `translateY(${interpolate(inn, [0, 1], [40, 0])}px)`,
        }}
      >
        <div style={{fontFamily: FONT, fontWeight: 700, fontSize: 40, color: YELLOW, letterSpacing: 8}}>
          {String(index + 1).padStart(2, '0')} / 04
        </div>
        <div
          style={{
            fontFamily: FONT,
            fontWeight: 900,
            fontSize: 150,
            color: '#F4F7F7',
            direction: 'rtl',
            textShadow: '0 0 40px rgba(150,245,240,0.45)',
            lineHeight: 1.3,
          }}
        >
          {s.word}
        </div>
        <div
          style={{
            margin: '0 auto',
            height: 6,
            width: interpolate(inn, [0, 1], [0, 220]),
            background: YELLOW,
            borderRadius: 3,
          }}
        />
      </div>
    </AbsoluteFill>
  );
};

const HeroScene: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = scene('hero');
  const line = spring({frame: frame - 6, fps, config: {damping: 16}});
  const cta = spring({frame: frame - 18, fps, config: {damping: 9, stiffness: 140}});
  const pulse = 1 + Math.max(0, Math.sin((frame - 40) * 0.18)) * 0.035 * (frame > 40 ? 1 : 0);
  const shine = interpolate((frame - 30) % 45, [0, 25], [-40, 140], clamp);
  return (
    <AbsoluteFill>
      <Shot s={s} />
      <AbsoluteFill style={{background: 'linear-gradient(0deg, rgba(0,10,12,0.92) 0%, rgba(0,10,12,0.4) 40%, transparent 60%)'}} />
      <Beams originY={1900} topY={900} strength={0.35} />
      <Flash len={12} peak={0.6} />
      <div
        style={{
          position: 'absolute',
          top: 1230,
          width: '100%',
          textAlign: 'center',
          fontFamily: FONT,
          fontWeight: 700,
          fontSize: 78,
          color: '#F4F7F7',
          direction: 'rtl',
          opacity: line,
          transform: `translateY(${interpolate(line, [0, 1], [30, 0])}px)`,
        }}
      >
        {T.heroLine}
      </div>
      <div style={{position: 'absolute', top: 1400, width: '100%', display: 'flex', justifyContent: 'center'}}>
        <div
          style={{
            position: 'relative',
            overflow: 'hidden',
            background: YELLOW,
            color: '#111',
            fontFamily: FONT,
            fontWeight: 900,
            fontSize: 118,
            padding: '6px 80px 18px',
            borderRadius: 999,
            direction: 'rtl',
            transform: `scale(${cta * pulse})`,
            boxShadow: '0 0 60px rgba(245,197,24,0.45)',
          }}
        >
          {T.cta}
          <div
            style={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              left: `${shine}%`,
              width: '25%',
              background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.65), transparent)',
              transform: 'skewX(-20deg)',
            }}
          />
        </div>
      </div>
    </AbsoluteFill>
  );
};

const SearchIcon: React.FC = () => (
  <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#F4F7F7" strokeWidth="2.4" strokeLinecap="round">
    <circle cx="10.5" cy="10.5" r="6.5" />
    <line x1="15.5" y1="15.5" x2="21" y2="21" />
  </svg>
);

const EndScene: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const logo = spring({frame: frame - 2, fps, config: {damping: 15}});
  const bar = spring({frame: frame - 10, fps, config: {damping: 16}});
  const chars = Array.from(T.endSearch);
  const typed = Math.floor(interpolate(frame, [18, 44], [0, chars.length], clamp));
  const caret = Math.floor(frame / 8) % 2 === 0;
  const tail = interpolate(frame, [46, 58], [0, 1], clamp);
  return (
    <AbsoluteFill style={{background: '#05090B', alignItems: 'center', justifyContent: 'center'}}>
      <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 42%, rgba(120,230,225,0.18), transparent 55%)'}} />
      <div style={{textAlign: 'center', opacity: logo, transform: `translateY(${interpolate(logo, [0, 1], [30, 0])}px)`}}>
        <div style={{fontFamily: FONT, fontWeight: 900, fontSize: 130, color: '#F4F7F7', lineHeight: 1.15, direction: 'rtl'}}>
          {T.title}
        </div>
        <div style={{fontFamily: FONT, fontWeight: 900, fontSize: 80, color: YELLOW, lineHeight: 1.2, direction: 'rtl'}}>
          {T.subtitle}
        </div>
      </div>
      <div
        style={{
          marginTop: 90,
          width: 820,
          height: 140,
          borderRadius: 999,
          padding: 5,
          background: `linear-gradient(90deg, rgb(120,240,230), ${YELLOW})`,
          opacity: bar,
          transform: `scale(${interpolate(bar, [0, 1], [0.85, 1])})`,
        }}
      >
        <div
          style={{
            width: '100%',
            height: '100%',
            borderRadius: 999,
            background: '#0B1417',
            display: 'flex',
            alignItems: 'center',
            gap: 26,
            padding: '0 44px',
            direction: 'rtl',
          }}
        >
          <SearchIcon />
          <div style={{fontFamily: FONT, fontWeight: 700, fontSize: 58, color: '#F4F7F7', whiteSpace: 'nowrap'}}>
            {chars.slice(0, typed).join('')}
            <span style={{color: YELLOW, opacity: caret ? 1 : 0}}>|</span>
          </div>
        </div>
      </div>
      <div style={{marginTop: 60, fontFamily: FONT, fontWeight: 700, fontSize: 54, color: 'rgba(244,247,247,0.8)', opacity: tail, direction: 'rtl'}}>
        {T.endLine}
      </div>
    </AbsoluteFill>
  );
};

/* ---------- composition ---------- */

export const Ad: React.FC = () => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const fadeOut = interpolate(frame, [durationInFrames - 12, durationInFrames - 1], [0, 1], clamp);
  const details = timeline.scenes.filter((s) => s.id.startsWith('d'));
  const seq = (id: string) => {
    const s = scene(id);
    return {from: s.from, durationInFrames: s.dur};
  };
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Sequence {...seq('open')}>
        <OpenScene />
      </Sequence>
      <Sequence {...seq('title')}>
        <TitleScene />
      </Sequence>
      {details.map((s, i) => (
        <Sequence key={s.id} from={s.from} durationInFrames={s.dur}>
          <DetailScene s={s} index={i} />
        </Sequence>
      ))}
      <Sequence {...seq('hero')}>
        <HeroScene />
      </Sequence>
      <Sequence {...seq('end')}>
        <EndScene />
      </Sequence>
      <Vignette />
      <Grain />
      <AbsoluteFill style={{background: '#000', opacity: fadeOut}} />
      <Audio src={staticFile('music.wav')} />
    </AbsoluteFill>
  );
};
