// Cinematic Shorts Editor: the one composition. Stack captions + B-roll shots + clean motion-graphic pages.
// Serif hero + tiny grotesk corner words, cobalt / paper / ink pages, thin-line diagrams, graded stills/clips.
import React from 'react';
import {
  AbsoluteFill, Audio, Easing, Img, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame, useVideoConfig,
} from 'remotion';
import {loadFont as loadSerif} from '@remotion/google-fonts/InstrumentSerif';
import {loadFont as loadInterTight} from '@remotion/google-fonts/InterTight';

const SERIF0 = loadSerif('normal', {weights: ['400']}).fontFamily;
loadSerif('italic', {weights: ['400']});
const SANS0 = loadInterTight('normal', {weights: ['400', '500', '600']}).fontFamily;
const SERIF = SERIF0, SANS = SANS0;
let STACK = false;

export const C = {blue: '#0336EF', paper: '#FCF9FC', ink: '#14161C', line: '#B8BCC6', red: '#C8102E', white: '#FFFFFF'};
const ease = Easing.bezier(0.22, 1, 0.36, 1);

// ---------- plan types ----------
export type W = {t: string; at: number; italic?: boolean; color?: string};
export type Lockup = {
  start: number; end: number;
  x: number; y: number;                       // anchor, fractions of the frame
  align?: 'left' | 'center' | 'right';
  color?: 'white' | 'ink' | 'blue';
  heroColor?: 'white' | 'ink' | 'blue';
  hero?: W[];                                 // T1 words (one line)
  before?: W[];                               // T2 above-left
  after?: W[];                                // T2 below-right
  aside?: W;                                  // T3 superscript top-right
  size?: number;                              // hero px (default 132 @1080)
  scrim?: boolean;                            // soft local darken behind the lockup
  fade?: boolean;                             // stack captions: hero fades to transparent at the bottom
};
export type Graphic =
  | {type: 'orbit'; x: number; y: number; r: number; at: number; linesAt: number; label?: string; labelAt?: number}
  | {type: 'split'; at: number; left: W; right: W; mid?: W}
  | {type: 'timeline'; y: number; at: number; steps: {top: string; label: string; at: number}[]}
  | {type: 'dot'; x: number; y: number; at: number; color?: string; r?: number}
  // data + media graphics
  | {type: 'tracker'; idx: number; at: number; y?: number; n?: number; tone?: 'light' | 'dark'}
  | {type: 'dots'; at: number; dur: number; n: number; x0: number; y0: number; x1: number; y1: number; tone?: 'light' | 'dark'}
  | {type: 'flip'; srcs: string[]; at: number; x: number; y: number; h: number; ar: number; every?: number; stopAt?: number}
  | {type: 'card'; src: string; isVideo?: boolean; in?: number; blur?: number; at: number; x: number; y: number; h: number; ar: number; rot?: number; label?: string; tone?: 'light' | 'dark'}
  | {type: 'curve'; at: number; markAt: number; tone?: 'light' | 'dark'; labels?: [string, string]}
  | {type: 'count'; from: number; to: number; at: number; dur: number; fmt?: 'clock' | 'money' | 'int'; x: number; y: number; size?: number; color?: string}
  | {type: 'list'; items: {t: string; at: number; strike?: number; done?: number; italic?: boolean}[]; x: number; y: number; size?: number; gap?: number; color?: string; align?: 'left' | 'center' | 'right'}
  | {type: 'ring'; x: number; y: number; r: number; at: number; fillAt: number; tone?: 'light' | 'dark'}
  // UI graphics
  | {type: 'phone'; src: string; isVideo?: boolean; in?: number; at: number; x: number; y: number; h: number; ar?: number; rot?: number; label?: string; tone?: 'light' | 'dark'}
  | {type: 'pills'; items: {t: string; at: number; icon?: string; sub?: string}[]; x: number; y: number; size?: number; align?: 'left' | 'center' | 'right'; tone?: 'light' | 'dark'; dir?: 'col' | 'row'}
  | {type: 'search'; at: number; query: string; x: number; y: number; w?: number; tone?: 'light' | 'dark'; rows?: {t: string; sub?: string; at: number}[]; count?: number; countAt?: number}
  | {type: 'coupon'; code: string; at: number; x: number; y: number; sub?: string; subAt?: number; tone?: 'light' | 'dark'}
  // documentary graphics
  | StoryG;
type Chip = {t: string; at: number; icon?: string};
export type StoryG =
  | {type: 'paper'; at: number; x: number; y: number; h: number; rot?: number; journal: string; year?: string; title: string; authors?: string; lines?: number;
      redact?: boolean; key?: {t: string; at: number}; stamp?: {t: string; at: number; color?: 'red' | 'blue'}; out?: number}
  | {type: 'stamp'; t: string; at: number; x: number; y: number; size?: number; rot?: number; color?: 'red' | 'blue' | 'white'}
  | {type: 'tiles'; items: {t: string; at: number}[]; at: number; x?: number; y?: number; cols?: number; tone?: 'light' | 'dark'}
  | {type: 'reel'; src: string; isVideo?: boolean; in?: number; at: number; x: number; y: number; h: number; caption: string; sub?: string; strikeAt?: number; rot?: number}
  | {type: 'balance'; at: number; x?: number; y?: number; w?: number; tone?: 'light' | 'dark'; lhs: {label: string; items: Chip[]}; rhs: {label: string; items: Chip[]};
      tilt?: {at: number; deg: number}[]}
  | {type: 'bars'; at: number; x?: number; y?: number; w?: number; h?: number; tone?: 'light' | 'dark'; max: number; unit?: string; dec?: number;
      groups: {label: string; bars: {v: number; label: string; at: number; hi?: boolean}[]}[]}
  | {type: 'strip'; at: number; y?: number; tone?: 'light' | 'dark'; segs: {t: string; frac: number; at: number; hi?: boolean}[]}
  | {type: 'cycle'; at: number; x?: number; y?: number; r?: number; tone?: 'light' | 'dark'; nodes: {t: string; icon?: string; at: number}[]}
  | {type: 'meter'; at: number; x?: number; y?: number; w?: number; tone?: 'light' | 'dark'; label: string; keys: {at: number; v: number}[]; note?: string};
export type Shot = {
  start: number; end: number;
  kind: 'aroll' | 'video' | 'image' | 'page';
  src?: string; in?: number;                  // video/image source; in = source in-point (s)
  zoom?: number; fx?: number; fy?: number;    // aroll/image crop zoom around a focus point
  push?: [number, number];                    // scale over the shot
  bw?: boolean;
  flat?: boolean;                             // no vignette (white product pages)
  blur?: {from: number; to: number; at: number; dur: number};  // de-blur ramp (px), e.g. "the picture becomes clearer"
  bg?: 'blue' | 'paper' | 'ink' | 'split';
  glow?: {x: number; y: number; r?: number; o?: number};
  graphics?: Graphic[];
};
export type CleanPlan = {
  title: string; width: number; height: number; fps: number; durationSec: number;
  captions?: 'stack';                         // stack captions (the default)
  aroll: string;                              // cut A-roll (video + voice)
  shots: Shot[]; lockups: Lockup[];
  sfx?: {src: string; at: number; volume?: number}[];
  format?: 'short' | 'long';
  grade?: {contrast?: number; saturate?: number; brightness?: number};
  tags?: {start: number; end: number; text: string}[];  // small corner pills (e.g. "Sponsored")
  badges?: {start: number; end: number; src: string; x: number; y: number; w: number}[];  // image overlays (QR card), x/y = centre
  counter?: {start: number; end: number; y?: number; total: number; items: {n: number; at: number}[]};  // list counter "07 / 20"
};

const col = (c?: string) => (c === 'ink' ? C.ink : c === 'blue' ? C.blue : c && c.startsWith('#') ? c : C.white);

// ---------- word animation ----------
const Offset = React.createContext(0); // shots render inside a <Sequence>; keep every time absolute
const useT = () => {
  const f = useCurrentFrame() + React.useContext(Offset);
  const {fps} = useVideoConfig();
  return {f, fps, t: f / fps};
};

const Word: React.FC<{w: W; kind: 'hero' | 'small'; style: React.CSSProperties}> = ({w, kind, style}) => {
  const {f, fps} = useT();
  const d = f - Math.round(w.at * fps);
  const len = kind === 'hero' ? 7 : 4;
  const k = interpolate(d, [0, len], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease});
  const blur = (1 - k) * (kind === 'hero' ? 12 : 8);
  const tr = kind === 'hero' ? `scale(${1.06 - 0.06 * k})` : `translateY(${(1 - k) * 8}px)`;
  return (
    <span style={{
      ...style, display: 'inline-block', opacity: k * (w.color === 'dim' ? 0.42 : 1), filter: blur > 0.05 ? `blur(${blur}px)` : undefined, transform: tr,
      transformOrigin: '50% 70%', fontStyle: w.italic ? 'italic' : 'normal', color: w.color && w.color !== 'dim' ? col(w.color) : style.color,
      whiteSpace: 'pre',
    }}>{w.t}</span>
  );
};

const Row: React.FC<{ws: W[]; kind: 'hero' | 'small'; style: React.CSSProperties}> = ({ws, kind, style}) => (
  <div style={{display: 'flex', alignItems: 'baseline', fontSize: style.fontSize, gap: kind === 'hero' ? '0.2em' : '0.27em'}}>
    {ws.map((w, i) => <Word key={i} w={w} kind={kind} style={style} />)}
  </div>
);

// ---- "stack" captions: tight medium grotesk, overlapping lines, one big hero word
// (optionally fading out at the bottom), thin italic serif for *accent* words, ~dimmed words. No boxes or strokes.
const StackWord: React.FC<{w: W; kind: 'hero' | 'small'; size: number; color: string; fade?: boolean}> = ({w, kind, size, color, fade}) => {
  const serif = !!w.italic;
  const style: React.CSSProperties = serif
    ? {fontFamily: SERIF0, fontStyle: 'italic', fontWeight: 400, fontSize: size * (kind === 'hero' ? 1.12 : 1.38), letterSpacing: '-0.025em', lineHeight: 0.8, color}
    : {fontFamily: SANS0, fontWeight: 500, fontSize: size, letterSpacing: kind === 'hero' ? '-0.075em' : '-0.055em', lineHeight: 0.8, color};
  if (fade && kind === 'hero') Object.assign(style, {backgroundImage: `linear-gradient(180deg, ${color} 45%, ${color === C.white ? 'rgba(255,255,255,0.05)' : 'rgba(20,22,28,0.05)'} 100%)`,
    WebkitBackgroundClip: 'text', backgroundClip: 'text', WebkitTextFillColor: 'transparent', paddingBottom: size * 0.06});
  return <Word w={{...w, italic: false}} kind={kind} style={style} />;
};
const StackRow: React.FC<{ws: W[]; kind: 'hero' | 'small'; size: number; color: string; fade?: boolean}> = ({ws, kind, size, color, fade}) => (
  <div style={{display: 'flex', alignItems: 'baseline', gap: kind === 'hero' ? size * 0.14 : size * 0.22, whiteSpace: 'nowrap'}}>
    {ws.map((w, i) => <StackWord key={i} w={w} kind={kind} size={size} color={color} fade={fade} />)}
  </div>
);
const StackLockup: React.FC<{l: Lockup}> = ({l}) => {
  const {f, fps, t} = useT();
  const {width, height} = useVideoConfig();
  if (t < l.start || t >= l.end) return null;
  const out = interpolate(f, [Math.round(l.end * fps) - 4, Math.round(l.end * fps)], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const H = l.size ?? 200;
  const hasHero = !!l.hero?.length;
  const T2 = hasHero ? Math.round(H * 0.33) : Math.round(H * 0.42);
  const c = l.color === 'ink' ? '#14161C' : col(l.color), hc = l.heroColor === 'ink' || (!l.heroColor && l.color === 'ink') ? '#14161C' : col(l.heroColor ?? l.color);
  const align = l.align ?? 'center';
  const tx = align === 'left' ? '0%' : align === 'right' ? '-100%' : '-50%';
  const items = align === 'left' ? 'flex-start' : align === 'right' ? 'flex-end' : 'center';
  const shadow = c === C.white || c === '#FFFFFF' ? 'drop-shadow(0 2px 18px rgba(0,0,0,0.28))' : undefined;
  return (
    <div style={{position: 'absolute', left: l.x * width, top: l.y * height, transform: `translate(${tx}, -50%)`, opacity: out, filter: shadow}}>
      {l.scrim && <div style={{position: 'absolute', inset: '-60% -25%', background: 'radial-gradient(closest-side, rgba(0,0,0,0.36), rgba(0,0,0,0))', zIndex: -1}} />}
      <div style={{display: 'flex', flexDirection: 'column', alignItems: items}}>
        {l.before?.length ? <div style={{marginBottom: hasHero ? -T2 * 0.12 : 0, paddingLeft: hasHero && align !== 'right' ? H * 0.04 : 0}}><StackRow ws={l.before} kind="small" size={T2} color={c} /></div> : null}
        {hasHero && <StackRow ws={l.hero!} kind="hero" size={H} color={hc} fade={l.fade} />}
        {l.after?.length ? <div style={{alignSelf: hasHero ? 'flex-end' : undefined, marginTop: hasHero ? -T2 * 0.18 : T2 * 0.05}}><StackRow ws={l.after} kind="small" size={T2} color={c} /></div> : null}
      </div>
    </div>
  );
};

const LockupView: React.FC<{l: Lockup}> = ({l}) => {
  if (STACK) return <StackLockup l={l} />;
  return <SerifLockup l={l} />;
};
const SerifLockup: React.FC<{l: Lockup}> = ({l}) => {
  const {f, fps, t} = useT();
  const {width, height} = useVideoConfig();
  if (t < l.start || t >= l.end) return null;
  const out = interpolate(f, [Math.round(l.end * fps) - 4, Math.round(l.end * fps)], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const H = l.size ?? 150;
  const T2 = Math.max(40, Math.round(H * 0.26)), T3 = Math.round(H * 0.17);
  const c = col(l.color), hc = col(l.heroColor ?? l.color);
  const align = l.align ?? 'center';
  const tx = align === 'left' ? '0%' : align === 'right' ? '-100%' : '-50%';
  const hasHero = !!l.hero?.length;
  const heroStyle: React.CSSProperties = {fontFamily: SERIF, fontSize: H, lineHeight: 0.85, letterSpacing: '-0.035em', color: hc};
  const smallStyle: React.CSSProperties = {fontFamily: SANS, fontWeight: 400, fontSize: hasHero ? T2 : Math.round(H * 0.3), lineHeight: 1, letterSpacing: '-0.01em', color: c};
  return (
    <div style={{position: 'absolute', left: l.x * width, top: l.y * height, transform: `translate(${tx}, -50%)`, opacity: out}}>
      {l.scrim && <div style={{position: 'absolute', inset: '-60% -25%', background: 'radial-gradient(closest-side, rgba(0,0,0,0.42), rgba(0,0,0,0))', zIndex: -1}} />}
      <div style={{display: 'flex', flexDirection: 'column', alignItems: align === 'left' ? 'flex-start' : align === 'right' ? 'flex-end' : 'center'}}>
        {l.before?.length ? (
          <div style={{alignSelf: hasHero ? 'flex-start' : undefined, paddingLeft: hasHero ? H * 0.08 : 0, marginBottom: hasHero ? -H * 0.02 : 0}}>
            <Row ws={l.before} kind="small" style={smallStyle} />
          </div>
        ) : null}
        {hasHero && (
          <div style={{position: 'relative'}}>
            <Row ws={l.hero!} kind="hero" style={heroStyle} />
            {l.aside && (
              <div style={{position: 'absolute', left: '100%', top: H * 0.12, marginLeft: T3 * 0.3}}>
                <Word w={l.aside} kind="small" style={{fontFamily: SERIF, fontStyle: 'italic', fontSize: T3 * 1.25, color: c}} />
              </div>
            )}
          </div>
        )}
        {l.after?.length ? (
          <div style={{alignSelf: hasHero ? 'flex-end' : undefined, marginTop: hasHero ? H * 0.04 : 0, paddingRight: hasHero ? H * 0.04 : 0}}>
            <Row ws={l.after} kind="small" style={smallStyle} />
          </div>
        ) : null}
      </div>
    </div>
  );
};

// ---------- graphics ----------
const draw = (f: number, fps: number, at: number, len = 14) =>
  interpolate(f - at * fps, [0, len], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease});

const GraphicView: React.FC<{g: Graphic; shot: Shot}> = ({g}) => {
  const {f, fps} = useT();
  const {width, height} = useVideoConfig();
  if (['paper', 'stamp', 'tiles', 'reel', 'balance', 'bars', 'strip', 'cycle', 'meter'].includes(g.type)) return <StoryGraphic g={g as StoryG} />;
  if (['phone', 'pills', 'search', 'coupon'].includes(g.type)) return <UiGraphic g={g as never} />;
  if (!['dot', 'orbit', 'split', 'timeline'].includes(g.type)) return <LongGraphic g={g as never} />;
  if (g.type === 'dot') {
    const k = draw(f, fps, g.at, 8);
    const r = (g.r ?? 16) * (0.6 + 0.4 * k);
    return (
      <svg width={width} height={height} style={{position: 'absolute', inset: 0}}>
        <circle cx={g.x * width} cy={g.y * height} r={r * 3} fill={g.color ?? C.red} opacity={0.12 * k} />
        <circle cx={g.x * width} cy={g.y * height} r={r} fill={g.color ?? C.red} opacity={k} />
      </svg>
    );
  }
  if (g.type === 'orbit') {
    const cx = g.x * width, cy = g.y * height, R = g.r;
    const ring = draw(f, fps, g.at, 18);
    const circ = 2 * Math.PI * R;
    const n = 9;
    const pulse = draw(f, fps, g.linesAt + 0.5, 10);
    return (
      <svg width={width} height={height} style={{position: 'absolute', inset: 0}}>
        <defs><filter id="og" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="40" /></filter></defs>
        <circle cx={cx} cy={cy} r={110} fill={C.blue} opacity={0.18 + 0.2 * pulse} filter="url(#og)" />
        <circle cx={cx} cy={cy} r={R} fill="none" stroke={C.line} strokeWidth={1.5} strokeDasharray={circ} strokeDashoffset={circ * (1 - ring)} transform={`rotate(-90 ${cx} ${cy})`} />
        {Array.from({length: n}, (_, i) => {
          const a = (i / n) * Math.PI * 2 - Math.PI / 2;
          const x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R;
          const kd = draw(f, fps, g.at + 0.25 + i * 0.05, 6);
          const kl = draw(f, fps, g.linesAt + i * 0.06, 10);
          const len = Math.hypot(x - cx, y - cy) - 26;
          const ex = cx + (x - cx) * (26 / (len + 26)), ey = cy + (y - cy) * (26 / (len + 26));
          return (
            <g key={i}>
              <line x1={x} y1={y} x2={x + (ex - x) * kl} y2={y + (ey - y) * kl} stroke={C.blue} strokeOpacity={0.55} strokeWidth={2.5} />
              <circle cx={x} cy={y} r={9 * kd} fill={C.ink} opacity={0.8 * kd} />
            </g>
          );
        })}
        <circle cx={cx} cy={cy} r={18 * draw(f, fps, g.at, 8)} fill={C.blue} />
        <text x={cx} y={cy + 56} textAnchor="middle" fontFamily={SANS} fontSize={28} fill={C.ink} opacity={draw(f, fps, g.at + 0.2, 6)}>you</text>
        {g.label && (
          <text x={cx + R + 26} y={cy - R * 0.5} fontFamily={SANS} fontWeight={500} fontSize={30} letterSpacing="0.06em" fill={C.ink}
            opacity={draw(f, fps, g.labelAt ?? g.at + 0.4, 6)}>{g.label}</text>
        )}
      </svg>
    );
  }
  if (g.type === 'split') {
    const k = draw(f, fps, g.at, 10);
    const big: React.CSSProperties = {fontFamily: SERIF, fontSize: 150, lineHeight: 0.85, letterSpacing: '-0.035em'};
    return (
      <AbsoluteFill>
        <div style={{position: 'absolute', left: width / 2, top: 0, bottom: 0, width: 1.5, background: C.line, transform: `scaleY(${k})`, transformOrigin: 'top'}} />
        <div style={{position: 'absolute', left: 0, width: width / 2, top: height * 0.56, display: 'flex', justifyContent: 'center'}}>
          <Word w={g.left} kind="hero" style={{...big, color: C.ink}} />
        </div>
        <div style={{position: 'absolute', left: width / 2, width: width / 2, top: height * 0.56, display: 'flex', justifyContent: 'center'}}>
          <Word w={g.right} kind="hero" style={{...big, color: C.white}} />
        </div>
        {g.mid && (
          <div style={{position: 'absolute', left: width / 2, top: height * 0.56 + 52, transform: 'translateX(-50%)', background: C.paper, padding: '4px 10px', opacity: draw(f, fps, g.mid.at, 4)}}>
            <Word w={g.mid} kind="small" style={{fontFamily: SERIF, fontStyle: 'italic', fontSize: 34, color: C.ink}} />
          </div>
        )}
      </AbsoluteFill>
    );
  }
  if (g.type !== 'timeline') return null;
  // timeline
  const x0 = width * 0.16, x1 = width * 0.84, y = g.y * height;
  const ln = draw(f, fps, g.at, 16);
  const xs = g.steps.map((_, i) => x0 + ((i + 0.5) / g.steps.length) * (x1 - x0));
  let active = x0;
  g.steps.forEach((s, i) => {
    const k = draw(f, fps, s.at, 10);
    const prev = i === 0 ? x0 : xs[i - 1];
    if (k > 0) active = prev + (xs[i] - prev) * k;
  });
  return (
    <AbsoluteFill>
      <svg width={width} height={height} style={{position: 'absolute', inset: 0}}>
        <line x1={x0} y1={y} x2={x0 + (x1 - x0) * ln} y2={y} stroke={C.line} strokeWidth={1.5} />
        {xs.map((x, i) => <line key={i} x1={x} y1={y - 10} x2={x} y2={y + 10} stroke={C.line} strokeWidth={1.5} opacity={draw(f, fps, g.at + 0.1 * i, 6)} />)}
        <line x1={x0} y1={y} x2={active} y2={y} stroke={C.blue} strokeWidth={5} />
        {active > x0 + 1 && <circle cx={active} cy={y} r={9} fill={C.blue} />}
      </svg>
      {g.steps.map((s, i) => {
        const k = draw(f, fps, s.at, 6);
        return (
          <div key={i} style={{position: 'absolute', left: xs[i], top: y, transform: 'translateX(-50%)', textAlign: 'center'}}>
            <div style={{position: 'absolute', bottom: 30, left: '50%', transform: 'translateX(-50%)', fontFamily: SANS, fontWeight: 500, fontSize: 20,
              letterSpacing: '0.1em', color: k > 0 ? C.blue : C.line, whiteSpace: 'nowrap', opacity: Math.max(0.5, k)}}>{s.top}</div>
            <div style={{position: 'absolute', top: 26, left: '50%', transform: 'translateX(-50%)', whiteSpace: 'nowrap'}}>
              <Word w={{t: s.label, at: s.at}} kind="hero" style={{fontFamily: SERIF, fontSize: 64, letterSpacing: '-0.03em', color: C.ink}} />
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};


// ---------- long-form graphics ----------
const ink = (tone?: 'light' | 'dark') => (tone === 'dark' ? C.white : C.ink);
const hair = (tone?: 'light' | 'dark') => (tone === 'dark' ? 'rgba(255,255,255,0.42)' : C.line);
const accent = (tone?: 'light' | 'dark') => (tone === 'dark' ? C.white : C.blue);
const fmtCount = (v: number, fmt?: string) => {
  if (fmt === 'clock') { const s = Math.max(0, Math.round(v)); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; }
  return `${fmt === 'money' ? '$' : ''}${Math.round(v)}`;
};
const LongGraphic: React.FC<{g: Exclude<Graphic, StoryG | {type: 'orbit' | 'split' | 'timeline' | 'dot' | 'phone' | 'pills' | 'search' | 'coupon'}>}> = ({g}) => {
  const {f, fps} = useT();
  const {width, height} = useVideoConfig();
  if (g.type === 'tracker') {
    const n = g.n ?? 10, y = (g.y ?? 0.8) * height, x0 = width * 0.2, x1 = width * 0.8;
    const xs = Array.from({length: n}, (_, i) => x0 + (i / (n - 1)) * (x1 - x0));
    const k = draw(f, fps, g.at, 16);
    const from = g.idx <= 1 ? x0 : xs[g.idx - 2], to = xs[g.idx - 1];
    const act = from + (to - from) * k;
    const c = ink(g.tone), h = hair(g.tone), a = accent(g.tone);
    return (
      <svg width={width} height={height} style={{position: 'absolute', inset: 0}}>
        <line x1={x0} y1={y} x2={x1} y2={y} stroke={h} strokeWidth={1.5} />
        <line x1={x0} y1={y} x2={act} y2={y} stroke={a} strokeWidth={5} />
        {xs.map((x, i) => (
          <g key={i}>
            <line x1={x} y1={y - 9} x2={x} y2={y + 9} stroke={i < g.idx ? a : h} strokeWidth={1.5} />
            <text x={x} y={y + 46} textAnchor="middle" fontFamily={SANS} fontWeight={500} fontSize={28} letterSpacing="0.06em" fill={c} opacity={i === g.idx - 1 ? k : i < g.idx ? 0.75 : 0.4}>{String(i + 1).padStart(2, '0')}</text>
          </g>
        ))}
        <circle cx={act} cy={y} r={10} fill={a} />
      </svg>
    );
  }
  if (g.type === 'dots') {
    const X = (i: number) => (g.x0 + (g.x1 - g.x0) * (i / (g.n - 1))) * width;
    const Y = (i: number) => { const q = i / (g.n - 1); return (g.y0 + (g.y1 - g.y0) * q * q) * height; };
    const c = ink(g.tone), a = accent(g.tone);
    const prog = interpolate(f, [g.at * fps, (g.at + g.dur) * fps], [0, g.n - 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
    const pts = Array.from({length: g.n}, (_, i) => i).filter((i) => i <= prog).map((i) => `${X(i)},${Y(i)}`).join(' ');
    return (
      <svg width={width} height={height} style={{position: 'absolute', inset: 0}}>
        <polyline points={pts} fill="none" stroke={hair(g.tone)} strokeWidth={1.5} />
        {Array.from({length: g.n}, (_, i) => {
          const kk = interpolate(prog - i, [0, 0.8], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease});
          const last = i === g.n - 1;
          return <circle key={i} cx={X(i)} cy={Y(i)} r={(last ? 20 : 4 + (i / g.n) * 7) * kk} fill={last ? a : c} opacity={kk} />;
        })}
      </svg>
    );
  }
  if (g.type === 'flip') {
    const d = f - Math.round(g.at * fps);
    if (d < 0) return null;
    const every = g.every ?? 3;
    let i = Math.floor(d / every);
    if (g.stopAt !== undefined && f >= g.stopAt * fps) i = g.srcs.length - 1;
    const hh = g.h * height, ww = hh * g.ar;
    return (
      <div style={{position: 'absolute', left: g.x * width - ww / 2, top: g.y * height - hh / 2, width: ww, height: hh, overflow: 'hidden', borderRadius: 12}}>
        <Img src={staticFile(g.srcs[i % g.srcs.length])} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
      </div>
    );
  }
  if (g.type === 'card') {
    const k = draw(f, fps, g.at, 10);
    if (k <= 0) return null;
    const hh = g.h * height, ww = hh * g.ar;
    const st: React.CSSProperties = {width: '100%', height: '100%', objectFit: 'cover', filter: g.blur ? `blur(${g.blur}px)` : undefined, transform: g.blur ? 'scale(1.06)' : undefined};
    return (
      <div style={{position: 'absolute', left: g.x * width - ww / 2, top: g.y * height - hh / 2, width: ww, height: hh, opacity: k,
        transform: `rotate(${g.rot ?? 0}deg) scale(${1.03 - 0.03 * k})`}}>
        <div style={{width: '100%', height: '100%', overflow: 'hidden', borderRadius: 12, boxShadow: '0 30px 80px rgba(0,0,0,0.38)'}}>
          {g.isVideo ? <OffthreadVideo src={staticFile(g.src)} startFrom={Math.round((g.in ?? 0) * fps)} muted style={st} /> : <Img src={staticFile(g.src)} style={st} />}
        </div>
        {g.label && <div style={{position: 'absolute', top: '100%', marginTop: 16, width: '100%', textAlign: 'center', fontFamily: SANS, fontWeight: 500, fontSize: 30, letterSpacing: '0.08em', color: ink(g.tone)}}>{g.label}</div>}
      </div>
    );
  }
  if (g.type === 'curve') {
    const x0 = width * 0.14, x1 = width * 0.86, yb = height * 0.78, yt = height * 0.4;
    const px = (q: number) => x0 + (x1 - x0) * q;
    const py = (q: number) => yb - (yb - yt) * (q < 0.08 ? q / 0.08 : Math.exp(-(q - 0.08) * 3.1));
    const pts = Array.from({length: 81}, (_, i) => i / 80);
    const k = draw(f, fps, g.at, 30), km = draw(f, fps, g.markAt, 16);
    const line = pts.filter((q) => q <= k).map((q) => `${px(q)},${py(q)}`).join(' ');
    const mark = 0.2;
    const area = `${px(0)},${yb} ` + pts.filter((q) => q <= mark * km).map((q) => `${px(q)},${py(q)}`).join(' ') + ` ${px(mark * km)},${yb}`;
    const c = ink(g.tone), a = accent(g.tone);
    const [l1, l2] = g.labels ?? ['FIRST 2 HOURS', 'REST OF THE DAY'];
    return (
      <svg width={width} height={height} style={{position: 'absolute', inset: 0}}>
        <line x1={x0} y1={yb} x2={x1} y2={yb} stroke={hair(g.tone)} strokeWidth={1.5} />
        {km > 0 && <polygon points={area} fill={a} opacity={0.9} />}
        <polyline points={line} fill="none" stroke={c} strokeWidth={2.5} />
        <text x={px(mark / 2)} y={yb + 46} textAnchor="middle" fontFamily={SANS} fontWeight={500} fontSize={32} letterSpacing="0.08em" fill={c} opacity={km}>{l1}</text>
        <text x={px(0.6)} y={yb + 46} textAnchor="middle" fontFamily={SANS} fontWeight={500} fontSize={32} letterSpacing="0.08em" fill={c} opacity={0.55 * k}>{l2}</text>
      </svg>
    );
  }
  if (g.type === 'count') {
    const k = interpolate(f, [g.at * fps, (g.at + g.dur) * fps], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
    const o = draw(f, fps, g.at, 6);
    return (
      <div style={{position: 'absolute', left: g.x * width, top: g.y * height, transform: 'translate(-50%,-50%)', fontFamily: SERIF, fontSize: g.size ?? 300, lineHeight: 0.9,
        letterSpacing: '-0.03em', fontVariantNumeric: 'tabular-nums', color: col(g.color), opacity: o}}>{fmtCount(g.from + (g.to - g.from) * k, g.fmt)}</div>
    );
  }
  if (g.type === 'list') {
    const size = g.size ?? 96, gap = g.gap ?? 0.12, align = g.align ?? 'left';
    const c = col(g.color);
    return (
      <div style={{position: 'absolute', left: g.x * width, top: g.y * height, transform: `translate(${align === 'left' ? '0' : align === 'right' ? '-100%' : '-50%'}, -50%)`,
        display: 'flex', flexDirection: 'column', gap: size * gap, alignItems: align === 'left' ? 'flex-start' : align === 'right' ? 'flex-end' : 'center'}}>
        {g.items.map((it, i) => {
          const ks = it.strike !== undefined ? draw(f, fps, it.strike, 8) : 0;
          const kd = it.done !== undefined ? draw(f, fps, it.done, 8) : 0;
          return (
            <div key={i} style={{position: 'relative', display: 'flex', alignItems: 'center', gap: size * 0.28, opacity: ks > 0 ? 1 - 0.55 * ks : 1}}>
              {it.done !== undefined && <span style={{width: size * 0.2, height: size * 0.2, borderRadius: '50%', border: `2px solid ${c}`, background: kd > 0.5 ? c : 'transparent', opacity: draw(f, fps, it.at, 6)}} />}
              <Word w={{t: it.t, at: it.at, italic: it.italic}} kind="hero" style={{fontFamily: SERIF, fontSize: size, lineHeight: 0.98, letterSpacing: '-0.03em', color: c}} />
              {ks > 0 && <div style={{position: 'absolute', left: -8, right: -8, top: '54%', height: 4, background: C.red, transform: `scaleX(${ks})`, transformOrigin: 'left'}} />}
            </div>
          );
        })}
      </div>
    );
  }
  // ring: a circle that half-fills
  const cx = g.x * width, cy = g.y * height;
  const k = draw(f, fps, g.at, 18), kf = draw(f, fps, g.fillAt, 18);
  const circ = 2 * Math.PI * g.r;
  return (
    <svg width={width} height={height} style={{position: 'absolute', inset: 0}}>
      <defs><clipPath id="ringHalf"><rect x={cx - g.r - 4} y={cy - g.r - 4} width={(g.r + 4) * kf} height={g.r * 2 + 8} /></clipPath></defs>
      <circle cx={cx} cy={cy} r={g.r} fill={accent(g.tone)} clipPath="url(#ringHalf)" />
      <circle cx={cx} cy={cy} r={g.r} fill="none" stroke={ink(g.tone)} strokeWidth={2} strokeDasharray={circ} strokeDashoffset={circ * (1 - k)} transform={`rotate(-90 ${cx} ${cy})`} />
    </svg>
  );
};


// ---------- small stroke icons (24-unit viewBox) ----------
const ICON: Record<string, string> = {
  camera: 'M4 8h3l2-2.5h6L17 8h3v11H4z M12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z',
  search: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13z M15.5 15.5L20 20',
  barcode: 'M4 5v14 M7 5v14 M9.5 5v14 M13 5v14 M15 5v14 M18 5v14 M20 5v14',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  pencil: 'M5 19l1-4L16 5l3 3L9 18z M14 7l3 3',
  gift: 'M4 10h16v10H4z M3 7h18v3H3z M12 7v13 M12 7c-2-4-6-3-5 0 M12 7c2-4 6-3 5 0',
  link: 'M10 14a4 4 0 0 0 5.6 0l3-3a4 4 0 0 0-5.6-5.6l-1 1 M14 10a4 4 0 0 0-5.6 0l-3 3a4 4 0 0 0 5.6 5.6l1-1',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 7v5l3 2',
  x: 'M6 6l12 12 M18 6L6 18',
  spark: 'M12 3v5 M12 16v5 M3 12h5 M16 12h5 M6 6l3 3 M15 15l3 3 M18 6l-3 3 M9 15l-3 3',
  bolt: 'M13 3L5 14h6l-1 7 8-11h-6z',
  plate: 'M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16z M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  heart: 'M12 20s-7.5-4.6-7.5-10.2A4.2 4.2 0 0 1 12 7.3a4.2 4.2 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20z',
  pulse: 'M3 12h4l2-5 4 10 2-5h6',
  gut: 'M9 3v3.5c0 2.5 7 1 7 5.5s-9 2-9 6c0 2.5 3 3 6 3',
  run: 'M14.5 5.5a1.6 1.6 0 1 0 0-.1 M8 21l2.5-5.5 3 2.5V21 M6 11l3.5-3 4 .8 2 3H19 M10.5 15.5L12 10',
  dumbbell: 'M3 10v4 M6 7.5v9 M18 7.5v9 M21 10v4 M6 12h12',
  flame: 'M12 3c1 3.5 5 5.5 5 10.5a5 5 0 0 1-10 0c0-2.8 1.6-4 2-6.5 1.6 1 2.6 2.6 3 4.5',
  moon: 'M19.5 14.5A8 8 0 1 1 9.5 4.5a6.5 6.5 0 0 0 10 10z',
  pill: 'M10.5 20.5a5 5 0 0 1-7-7l6-6a5 5 0 0 1 7 7z M7 10.5l6.5 6.5',
  scale: 'M4 4.5h16v15H4z M8.5 10a3.5 3.5 0 0 1 7 0z M12 10l1.6-2.4',
  brain: 'M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 6 1V5a2 2 0 0 0-3-1z M15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-6 1',
  walk: 'M13 4.5a1.6 1.6 0 1 0 0-.1 M9 21l2-6 2.5 2.5 1 3.5 M8 12l2.5-4h3l2 3.5 2.5 1 M11 15l1-5',
};
const Icon: React.FC<{name?: string; size: number; color: string}> = ({name, size, color}) =>
  name && ICON[name] ? (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{flex: 'none'}}>
      <path d={ICON[name]} fill="none" stroke={color} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ) : null;
const glass = (tone?: 'light' | 'dark'): React.CSSProperties => tone === 'light'
  ? {background: 'rgba(255,255,255,0.92)', border: '1.5px solid rgba(20,22,28,0.10)', boxShadow: '0 18px 50px rgba(20,22,28,0.12)'}
  : {background: 'linear-gradient(180deg, rgba(40,44,54,0.78), rgba(18,20,26,0.78))', border: '1.5px solid rgba(255,255,255,0.16)', boxShadow: '0 24px 60px rgba(0,0,0,0.45)'};
const pop = (f: number, fps: number, at: number) => draw(f, fps, at, 9);

const UiGraphic: React.FC<{g: Extract<Graphic, {type: 'phone' | 'pills' | 'search' | 'coupon'}>}> = ({g}) => {
  const {f, fps} = useT();
  const {width, height} = useVideoConfig();
  if (g.type === 'phone') {
    const k = draw(f, fps, g.at, 12);
    if (k <= 0) return null;
    const hh = g.h * height, ww = hh * (g.ar ?? 0.462), bz = ww * 0.045, rad = ww * 0.15;
    const float = Math.sin((f / fps) * 1.1) * 6;
    const st: React.CSSProperties = {width: '100%', height: '100%', objectFit: 'cover'};
    return (
      <div style={{position: 'absolute', left: g.x * width - ww / 2, top: g.y * height - hh / 2 + float + (1 - k) * 40, width: ww, height: hh, opacity: k,
        transform: `rotate(${g.rot ?? 0}deg)`}}>
        <div style={{position: 'absolute', inset: -bz, borderRadius: rad + bz, background: 'linear-gradient(145deg,#3a3d44,#0d0e11 45%,#2a2c31)',
          boxShadow: '0 50px 120px rgba(0,0,0,0.55), inset 0 0 0 1.5px rgba(255,255,255,0.18)'}} />
        <div style={{position: 'absolute', inset: 0, borderRadius: rad, overflow: 'hidden', background: '#000'}}>
          {g.isVideo ? <OffthreadVideo src={staticFile(g.src)} startFrom={Math.round((g.in ?? 0) * fps)} muted style={st} /> : <Img src={staticFile(g.src)} style={st} />}
          <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(115deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0) 32%)'}} />
        </div>
        {g.label && <div style={{position: 'absolute', top: '100%', marginTop: 34, width: '100%', textAlign: 'center', fontFamily: SANS, fontWeight: 500, fontSize: 28, letterSpacing: '0.1em', color: ink(g.tone)}}>{g.label}</div>}
      </div>
    );
  }
  if (g.type === 'pills') {
    const size = g.size ?? 40, align = g.align ?? 'left', row = g.dir === 'row';
    const fg = g.tone === 'light' ? C.ink : C.white;
    return (
      <div style={{position: 'absolute', left: g.x * width, top: g.y * height, transform: `translate(${align === 'left' ? '0' : align === 'right' ? '-100%' : '-50%'}, -50%)`,
        display: 'flex', flexDirection: row ? 'row' : 'column', gap: size * 0.45, alignItems: align === 'left' ? 'flex-start' : align === 'right' ? 'flex-end' : 'center'}}>
        {g.items.map((it, i) => {
          const k = pop(f, fps, it.at);
          if (k <= 0) return <div key={i} style={{height: size * 1.9, opacity: 0}} />;
          return (
            <div key={i} style={{...glass(g.tone), display: 'flex', alignItems: 'center', gap: size * 0.4, padding: `${size * 0.42}px ${size * 0.7}px ${size * 0.42}px ${size * 0.5}px`,
              borderRadius: size * 2, opacity: k, filter: k < 1 ? `blur(${(1 - k) * 8}px)` : undefined, transform: `translateY(${(1 - k) * 14}px) scale(${0.94 + 0.06 * k})`}}>
              {it.icon && <div style={{width: size * 1.05, height: size * 1.05, borderRadius: '50%', background: C.blue, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                <Icon name={it.icon} size={size * 0.62} color="#fff" /></div>}
              <div style={{display: 'flex', flexDirection: 'column'}}>
                <span style={{fontFamily: SANS, fontWeight: 500, fontSize: size, color: fg, letterSpacing: '-0.01em', whiteSpace: 'nowrap', lineHeight: 1.05}}>{it.t}</span>
                {it.sub && <span style={{fontFamily: SANS, fontWeight: 400, fontSize: size * 0.56, color: fg, opacity: 0.6, whiteSpace: 'nowrap', marginTop: 4}}>{it.sub}</span>}
              </div>
            </div>
          );
        })}
      </div>
    );
  }
  if (g.type === 'search') {
    const k = pop(f, fps, g.at);
    if (k <= 0) return null;
    const W = (g.w ?? 0.42) * width, fg = g.tone === 'light' ? C.ink : C.white;
    const chars = Math.max(0, Math.floor((f / fps - g.at - 0.25) * 16));
    const q = g.query.slice(0, chars);
    const caret = Math.floor(f / 8) % 2 === 0 && chars < g.query.length + 6;
    const cnt = g.countAt !== undefined ? interpolate(f, [g.countAt * fps, (g.countAt + 0.8) * fps], [0, g.count ?? 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) : null;
    return (
      <div style={{position: 'absolute', left: g.x * width - W / 2, top: g.y * height, transform: `translateY(-50%) translateY(${(1 - k) * 24}px)`, width: W, opacity: k}}>
        <div style={{...glass(g.tone), borderRadius: 26, padding: '22px 26px', display: 'flex', alignItems: 'center', gap: 18}}>
          <Icon name="search" size={40} color={fg} />
          <span style={{fontFamily: SANS, fontSize: 40, color: fg, whiteSpace: 'pre'}}>{q}<span style={{opacity: caret ? 1 : 0, color: C.blue}}>|</span></span>
          {cnt !== null && f / fps >= (g.countAt ?? 0) && <span style={{marginLeft: 'auto', fontFamily: SANS, fontWeight: 500, fontSize: 28, color: fg, opacity: 0.6}}>{Math.round(cnt)} results</span>}
        </div>
        <div style={{marginTop: 14, display: 'flex', flexDirection: 'column', gap: 10}}>
          {(g.rows ?? []).map((r, i) => {
            const kr = pop(f, fps, r.at);
            if (kr <= 0) return null;
            return (
              <div key={i} style={{...glass(g.tone), borderRadius: 20, padding: '16px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', opacity: kr * (1 - i * 0.12),
                transform: `translateY(${(1 - kr) * 12}px)`}}>
                <span style={{fontFamily: SANS, fontSize: 32, color: fg}}>{r.t}</span>
                {r.sub && <span style={{fontFamily: SANS, fontSize: 26, color: fg, opacity: 0.55}}>{r.sub}</span>}
              </div>
            );
          })}
        </div>
      </div>
    );
  }
  // coupon ticket
  const k = pop(f, fps, g.at);
  if (k <= 0) return null;
  const chars = Math.max(0, Math.floor((f / fps - g.at - 0.15) * 14));
  const ks = g.subAt !== undefined ? pop(f, fps, g.subAt) : 0;
  const fg = g.tone === 'light' ? C.ink : C.white;
  return (
    <div style={{position: 'absolute', left: g.x * width, top: g.y * height, transform: `translate(-50%,-50%) scale(${0.92 + 0.08 * k})`, opacity: k, textAlign: 'center'}}>
      <div style={{fontFamily: SANS, fontWeight: 500, fontSize: 26, letterSpacing: '0.16em', color: fg, opacity: 0.7, marginBottom: 18}}>USE CODE</div>
      <div style={{padding: '26px 56px', borderRadius: 26, border: `3px dashed ${g.tone === 'light' ? C.blue : 'rgba(255,255,255,0.75)'}`, background: g.tone === 'light' ? 'rgba(3,54,239,0.06)' : 'rgba(3,54,239,0.35)',
        boxShadow: '0 0 80px rgba(3,54,239,0.45)'}}>
        <span style={{fontFamily: SERIF, fontSize: 170, lineHeight: 0.9, letterSpacing: '0.01em', color: fg, whiteSpace: 'pre'}}>{g.code.slice(0, chars).padEnd(g.code.length, ' ')}</span>
      </div>
      {g.sub && <div style={{marginTop: 26, fontFamily: SERIF, fontStyle: 'italic', fontSize: 72, color: fg, opacity: ks, transform: `translateY(${(1 - ks) * 10}px)`}}>{g.sub}</div>}
    </div>
  );
};

// ---------- documentary graphics: study paper, stamp, chapter tiles, fake reel, energy balance ----------
const rnd = (i: number) => { const x = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return x - Math.floor(x); };
const StampView: React.FC<{t: string; at: number; size: number; rot: number; color: string}> = ({t, at, size, rot, color}) => {
  const {f, fps} = useT();
  const d = f - at * fps;
  if (d < 0) return null;
  const k = interpolate(d, [0, 5], [0, 1], {extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  return (
    <div style={{transform: `rotate(${rot}deg) scale(${1.7 - 0.7 * k})`, opacity: Math.min(1, k * 1.4), padding: `${size * 0.16}px ${size * 0.4}px`, border: `${Math.max(4, size * 0.09)}px solid ${color}`,
      borderRadius: size * 0.16, fontFamily: SANS, fontWeight: 600, fontSize: size, letterSpacing: '0.1em', color, whiteSpace: 'nowrap', lineHeight: 1,
      mixBlendMode: color === C.white ? 'normal' : 'multiply'}}>{t}</div>
  );
};
const stampCol = (c?: string) => (c === 'blue' ? C.blue : c === 'white' ? C.white : C.red);

const StoryGraphic: React.FC<{g: StoryG}> = ({g}) => {
  const {f, fps, t} = useT();
  const {width, height} = useVideoConfig();
  if (g.type === 'stamp') {
    return (
      <div style={{position: 'absolute', left: g.x * width, top: g.y * height, transform: 'translate(-50%,-50%)'}}>
        <StampView t={g.t} at={g.at} size={g.size ?? 64} rot={g.rot ?? -10} color={stampCol(g.color)} />
      </div>
    );
  }
  if (g.type === 'paper') {
    const k = draw(f, fps, g.at, 12);
    if (k <= 0) return null;
    const ko = g.out !== undefined ? interpolate(t, [g.out - 0.2, g.out], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) : 1;
    const hh = g.h * height, ww = hh * 0.74, pad = ww * 0.085, u = ww / 100;
    const nl = g.lines ?? 9;
    const kk = g.key ? draw(f, fps, g.key.at, 10) : 0;
    return (
      <div style={{position: 'absolute', left: g.x * width - ww / 2, top: g.y * height - hh / 2 + (1 - k) * 70, width: ww, height: hh, opacity: k * ko,
        transform: `rotate(${g.rot ?? 0}deg)`, background: '#FBFAF6', borderRadius: u * 0.8, boxShadow: '0 40px 90px rgba(0,0,0,0.42), 0 2px 0 rgba(0,0,0,0.05)',
        padding: pad, boxSizing: 'border-box', display: 'flex', flexDirection: 'column', overflow: 'hidden'}}>
        <div style={{display: 'flex', justifyContent: 'space-between', fontFamily: SANS, fontWeight: 500, fontSize: u * 2.9, letterSpacing: '0.12em', color: g.redact ? C.red : C.blue}}>
          <span>{g.journal.toUpperCase()}</span><span style={{color: C.ink, opacity: 0.55}}>{g.year}</span>
        </div>
        <div style={{height: 1.5, background: C.line, margin: `${u * 2.4}px 0 ${u * 4}px`}} />
        <div style={{fontFamily: SERIF, fontSize: u * (g.title.length > 90 ? 5.6 : g.title.length > 50 ? 7 : 9.5), lineHeight: 1.02, letterSpacing: '-0.02em', color: C.ink}}>{g.title}</div>
        {g.authors && <div style={{fontFamily: SANS, fontSize: u * 2.8, color: C.ink, opacity: 0.6, marginTop: u * 3}}>{g.authors}</div>}
        <div style={{fontFamily: SANS, fontWeight: 600, fontSize: u * 2.5, letterSpacing: '0.14em', color: C.ink, opacity: 0.75, marginTop: u * 5, marginBottom: u * 2}}>{g.redact ? 'CONTENTS' : 'ABSTRACT'}</div>
        <div style={{display: 'flex', flexDirection: 'column', gap: u * (g.redact ? 2.6 : 1.9)}}>
          {Array.from({length: nl}, (_, i) => (
            <div key={i} style={{height: u * (g.redact ? 3.6 : 1.5), width: `${(i === nl - 1 ? 45 : 78 + rnd(i + g.title.length) * 22).toFixed(1)}%`, borderRadius: 2,
              background: g.redact ? C.ink : 'rgba(20,22,28,0.16)'}} />
          ))}
        </div>
        {g.key && kk > 0 && (
          <div style={{marginTop: u * 4, alignSelf: 'flex-start', background: C.blue, color: C.white, borderRadius: u, padding: `${u * 1.6}px ${u * 3}px`, opacity: kk,
            transform: `translateY(${(1 - kk) * 10}px)`, fontFamily: SERIF, fontSize: u * 6.2, lineHeight: 1, letterSpacing: '-0.02em'}}>{g.key.t}</div>
        )}
        {g.stamp && (
          <div style={{position: 'absolute', left: '50%', top: g.redact ? '84%' : '62%', transform: 'translate(-50%,-50%)'}}>
            <StampView t={g.stamp.t} at={g.stamp.at} size={u * 7.5} rot={-12} color={stampCol(g.stamp.color)} />
          </div>
        )}
      </div>
    );
  }
  if (g.type === 'tiles') {
    const cols = g.cols ?? 4, n = g.items.length, tw = 330, th = 190, gap = 26;
    const rows = Math.ceil(n / cols);
    const dark = g.tone !== 'light';
    return (
      <div style={{position: 'absolute', left: (g.x ?? 0.5) * width, top: (g.y ?? 0.55) * height, transform: 'translate(-50%,-50%)', display: 'flex', flexDirection: 'column', gap, alignItems: 'center'}}>
        {Array.from({length: rows}, (_, r) => (
          <div key={r} style={{display: 'flex', gap}}>
            {g.items.slice(r * cols, r * cols + cols).map((it, j) => {
              const i = r * cols + j;
              const kin = draw(f, fps, g.at + i * 0.04, 8), kl = draw(f, fps, it.at, 8);
              return (
                <div key={j} style={{width: tw, height: th, borderRadius: 14, position: 'relative', boxSizing: 'border-box', padding: 22, opacity: kin,
                  border: `1.5px solid ${kl > 0.5 ? C.blue : dark ? 'rgba(255,255,255,0.22)' : C.line}`, transform: `scale(${0.97 + 0.03 * kl}) translateY(${(1 - kin) * 14}px)`,
                  background: kl > 0 ? `rgba(3,54,239,${0.95 * kl})` : 'transparent', boxShadow: kl > 0.5 ? '0 20px 60px rgba(3,54,239,0.45)' : 'none'}}>
                  <div style={{fontFamily: SANS, fontWeight: 500, fontSize: 24, letterSpacing: '0.1em', color: kl > 0.5 || dark ? C.white : C.ink, opacity: 0.4 + 0.5 * kl}}>{String(i + 1).padStart(2, '0')}</div>
                  <div style={{position: 'absolute', left: 22, bottom: 18, fontFamily: SERIF, fontSize: 54, lineHeight: 0.95, letterSpacing: '-0.03em',
                    color: kl > 0.5 || dark ? C.white : C.ink, opacity: 0.35 + 0.65 * kl}}>{it.t}</div>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    );
  }
  if (g.type === 'reel') {
    const k = draw(f, fps, g.at, 12);
    if (k <= 0) return null;
    const hh = g.h * height, ww = hh * 0.462, bz = ww * 0.045, rad = ww * 0.15;
    const ks = g.strikeAt !== undefined ? draw(f, fps, g.strikeAt, 8) : 0;
    const st: React.CSSProperties = {width: '100%', height: '100%', objectFit: 'cover', filter: `saturate(${1 - 0.8 * ks}) brightness(${1 - 0.35 * ks})`};
    const icon = (n: string, c: string, i: number) => (
      <div key={n} style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4}}>
        <Icon name={n} size={ww * 0.1} color="#fff" />
        <span style={{fontFamily: SANS, fontWeight: 600, fontSize: ww * 0.035, color: '#fff'}}>{c}</span>
      </div>
    );
    return (
      <div style={{position: 'absolute', left: g.x * width - ww / 2, top: g.y * height - hh / 2 + (1 - k) * 40, width: ww, height: hh, opacity: k, transform: `rotate(${g.rot ?? 0}deg)`}}>
        <div style={{position: 'absolute', inset: -bz, borderRadius: rad + bz, background: 'linear-gradient(145deg,#3a3d44,#0d0e11 45%,#2a2c31)',
          boxShadow: '0 50px 120px rgba(0,0,0,0.55), inset 0 0 0 1.5px rgba(255,255,255,0.18)'}} />
        <div style={{position: 'absolute', inset: 0, borderRadius: rad, overflow: 'hidden', background: '#000'}}>
          {g.isVideo ? <OffthreadVideo src={staticFile(g.src)} startFrom={Math.round((g.in ?? 0) * fps)} muted style={st} /> : <Img src={staticFile(g.src)} style={st} />}
          <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(0,0,0,0.45) 0%, rgba(0,0,0,0) 30%, rgba(0,0,0,0) 60%, rgba(0,0,0,0.6) 100%)'}} />
          <div style={{position: 'absolute', left: ww * 0.07, top: ww * 0.1, fontFamily: SANS, fontWeight: 600, fontSize: ww * 0.055, color: '#fff'}}>Reels</div>
          <div style={{position: 'absolute', left: ww * 0.07, right: ww * 0.07, top: hh * 0.2, textAlign: 'center', fontFamily: SANS, fontWeight: 600, fontSize: ww * 0.085,
            lineHeight: 1.08, color: '#fff', textTransform: 'uppercase', textShadow: '0 4px 20px rgba(0,0,0,0.6)'}}>{g.caption}</div>
          <div style={{position: 'absolute', right: ww * 0.05, bottom: hh * 0.12, display: 'flex', flexDirection: 'column', gap: ww * 0.06}}>
            {icon('heart', '1.2M', 0)}{icon('link', '48K', 1)}
          </div>
          {g.sub && <div style={{position: 'absolute', left: ww * 0.07, bottom: hh * 0.06, fontFamily: SANS, fontSize: ww * 0.042, color: '#fff', opacity: 0.9, width: ww * 0.7}}>{g.sub}</div>}
          {ks > 0 && (
            <svg width={ww} height={hh} style={{position: 'absolute', inset: 0}}>
              <line x1={ww * 0.12} y1={hh * 0.12} x2={ww * 0.12 + ww * 0.76 * ks} y2={hh * 0.12 + hh * 0.76 * ks} stroke={C.red} strokeWidth={ww * 0.03} strokeLinecap="round" />
              <line x1={ww * 0.88} y1={hh * 0.12} x2={ww * 0.88 - ww * 0.76 * ks} y2={hh * 0.12 + hh * 0.76 * ks} stroke={C.red} strokeWidth={ww * 0.03} strokeLinecap="round" />
            </svg>
          )}
        </div>
      </div>
    );
  }
  if (g.type === 'bars') {
    const dark = g.tone === 'dark', fg = dark ? C.white : C.ink, hl = dark ? 'rgba(255,255,255,0.3)' : C.line;
    const W = (g.w ?? 0.6) * width, H = (g.h ?? 0.42) * height, cx = (g.x ?? 0.5) * width, base = (g.y ?? 0.62) * height + H / 2;
    const nb = g.groups.reduce((n, gr) => n + gr.bars.length, 0), gapG = 120, bw = Math.min(170, (W - gapG * (g.groups.length - 1)) / nb - 30);
    const kin = draw(f, fps, g.at, 14);
    let x = cx - W / 2;
    const els: React.ReactNode[] = [];
    g.groups.forEach((gr, gi) => {
      const gx0 = x;
      gr.bars.forEach((b, bi) => {
        const k = interpolate(t, [b.at, b.at + 0.9], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
        const bh = (b.v / g.max) * H * k, bx = x + 15;
        els.push(
          <div key={`${gi}-${bi}`} style={{position: 'absolute', left: bx, top: base - bh, width: bw, height: bh, background: b.hi ? C.blue : 'transparent',
            border: b.hi ? 'none' : `2px solid ${dark ? 'rgba(255,255,255,0.65)' : C.ink}`, boxSizing: 'border-box', borderRadius: '6px 6px 0 0', opacity: k > 0 ? 1 : 0,
            boxShadow: b.hi ? '0 20px 60px rgba(3,54,239,0.35)' : 'none'}} />,
          <div key={`v${gi}-${bi}`} style={{position: 'absolute', left: bx + bw / 2, top: base - bh - 18, transform: 'translate(-50%,-100%)', fontFamily: SERIF, fontSize: 76,
            lineHeight: 0.9, letterSpacing: '-0.03em', color: b.hi && !dark ? C.blue : fg, opacity: k, whiteSpace: 'nowrap'}}>
            {(b.v * k).toFixed(g.dec ?? 1)}<span style={{fontFamily: SANS, fontSize: 26, marginLeft: 6, letterSpacing: 0}}>{g.unit ?? ''}</span></div>,
          <div key={`l${gi}-${bi}`} style={{position: 'absolute', left: bx + bw / 2, top: base + 16, transform: 'translateX(-50%)', fontFamily: SANS, fontWeight: 500, fontSize: 26,
            color: fg, opacity: 0.85 * kin, whiteSpace: 'nowrap'}}>{b.label}</div>);
        x += bw + 30;
      });
      els.push(<div key={`g${gi}`} style={{position: 'absolute', left: (gx0 + x) / 2, top: base + 62, transform: 'translateX(-50%)', fontFamily: SANS, fontWeight: 500, fontSize: 24,
        letterSpacing: '0.14em', color: fg, opacity: 0.6 * kin, whiteSpace: 'nowrap'}}>{gr.label.toUpperCase()}</div>);
      x += gapG;
    });
    return (
      <AbsoluteFill>
        <div style={{position: 'absolute', left: cx - W / 2 - 20, top: base, width: (W + 40) * kin, height: 1.5, background: hl}} />
        {els}
      </AbsoluteFill>
    );
  }
  if (g.type === 'strip') {
    const dark = g.tone === 'dark', fg = dark ? C.white : C.ink;
    const x0 = width * 0.12, W = width * 0.76, y = (g.y ?? 0.6) * height, H = 110;
    let acc = 0;
    return (
      <AbsoluteFill>
        <div style={{position: 'absolute', left: x0, top: y - H / 2, width: W, height: H, border: `1.5px solid ${dark ? 'rgba(255,255,255,0.35)' : C.line}`, borderRadius: 16,
          opacity: draw(f, fps, g.at, 10), boxSizing: 'border-box'}} />
        {g.segs.map((sg, i) => {
          const k = interpolate(t, [sg.at, sg.at + 1.0], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
          const left = x0 + acc * W, w = sg.frac * W * k; acc += sg.frac;
          return (
            <React.Fragment key={i}>
              <div style={{position: 'absolute', left: left + 4, top: y - H / 2 + 4, width: Math.max(0, w - 8), height: H - 8, borderRadius: 12,
                background: sg.hi ? C.blue : dark ? 'rgba(255,255,255,0.85)' : 'rgba(20,22,28,0.82)'}} />
              <div style={{position: 'absolute', left: left + (sg.frac * W) / 2, top: y + H / 2 + 26, transform: 'translateX(-50%)', fontFamily: SANS, fontWeight: 500, fontSize: 28,
                letterSpacing: '0.12em', color: sg.hi && !dark ? C.blue : fg, opacity: draw(f, fps, sg.at + 0.3, 8), whiteSpace: 'nowrap'}}>{sg.t.toUpperCase()}</div>
            </React.Fragment>
          );
        })}
      </AbsoluteFill>
    );
  }
  if (g.type === 'cycle') {
    const dark = g.tone === 'dark', fg = dark ? C.white : C.ink;
    const cx = (g.x ?? 0.5) * width, cy = (g.y ?? 0.56) * height, R = g.r ?? 250, n = g.nodes.length;
    const ring = draw(f, fps, g.at, 20), circ = 2 * Math.PI * R;
    const last = g.nodes[n - 1].at;
    const run = Math.max(0, t - last - 0.4);
    const ang = -Math.PI / 2 + run * 1.6;
    return (
      <AbsoluteFill>
        <svg width={width} height={height} style={{position: 'absolute', inset: 0}}>
          <circle cx={cx} cy={cy} r={R} fill="none" stroke={dark ? 'rgba(255,255,255,0.35)' : C.line} strokeWidth={2} strokeDasharray={circ} strokeDashoffset={circ * (1 - ring)} transform={`rotate(-90 ${cx} ${cy})`} />
          {run > 0 && <circle cx={cx + Math.cos(ang) * R} cy={cy + Math.sin(ang) * R} r={12} fill={C.blue} />}
        </svg>
        {g.nodes.map((nd, i) => {
          const a = -Math.PI / 2 + (i / n) * Math.PI * 2, k = pop(f, fps, nd.at);
          if (k <= 0) return null;
          return (
            <div key={i} style={{position: 'absolute', left: cx + Math.cos(a) * R, top: cy + Math.sin(a) * R, transform: `translate(-50%,-50%) scale(${0.9 + 0.1 * k})`, opacity: k,
              ...glass(dark ? 'dark' : 'light'), display: 'flex', alignItems: 'center', gap: 16, padding: '16px 30px 16px 18px', borderRadius: 60}}>
              {nd.icon && <div style={{width: 52, height: 52, borderRadius: '50%', background: C.blue, display: 'flex', alignItems: 'center', justifyContent: 'center'}}><Icon name={nd.icon} size={32} color="#fff" /></div>}
              <span style={{fontFamily: SANS, fontWeight: 500, fontSize: 38, color: fg, whiteSpace: 'nowrap'}}>{nd.t}</span>
            </div>
          );
        })}
      </AbsoluteFill>
    );
  }
  if (g.type === 'meter') {
    const dark = g.tone === 'dark', fg = dark ? C.white : C.ink;
    const W = (g.w ?? 0.56) * width, x0 = (g.x ?? 0.5) * width - W / 2, y = (g.y ?? 0.55) * height, H = 120;
    let v = 0;
    g.keys.forEach((k) => { const q = interpolate(t, [k.at, k.at + 1.1], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)}); v = v + (k.v - v) * q; });
    const low = v < 0.6;
    return (
      <AbsoluteFill style={{opacity: draw(f, fps, g.at, 10)}}>
        <div style={{position: 'absolute', left: x0, top: y - 70 - 40, fontFamily: SANS, fontWeight: 500, fontSize: 28, letterSpacing: '0.14em', color: fg, opacity: 0.75}}>{g.label.toUpperCase()}</div>
        <div style={{position: 'absolute', left: x0 + W - 4, top: y - 70 - 52, transform: 'translateX(-100%)', fontFamily: SERIF, fontSize: 64, color: low ? C.red : fg, letterSpacing: '-0.03em'}}>{Math.round(v * 100)}%</div>
        <div style={{position: 'absolute', left: x0, top: y - H / 2, width: W, height: H, borderRadius: 20, border: `2px solid ${dark ? 'rgba(255,255,255,0.6)' : C.ink}`, boxSizing: 'border-box'}} />
        <div style={{position: 'absolute', left: x0 + W, top: y - 24, width: 16, height: 48, borderRadius: '0 6px 6px 0', background: dark ? 'rgba(255,255,255,0.6)' : C.ink}} />
        <div style={{position: 'absolute', left: x0 + 8, top: y - H / 2 + 8, width: Math.max(0, (W - 16) * v), height: H - 16, borderRadius: 14, background: low ? C.red : C.blue}} />
        {g.note && <div style={{position: 'absolute', left: x0, top: y + H / 2 + 24, fontFamily: SANS, fontSize: 26, color: fg, opacity: 0.6}}>{g.note}</div>}
      </AbsoluteFill>
    );
  }
  // balance: a seesaw. Chips stack on each end; tilt keys (deg, + = the right side goes down).
  const dark = g.tone === 'dark';
  const cx = (g.x ?? 0.5) * width, cy = (g.y ?? 0.66) * height, L = ((g.w ?? 0.62) * width) / 2;
  const kin = draw(f, fps, g.at, 16);
  let deg = 0;
  (g.tilt ?? []).forEach((k) => { const q = interpolate(t, [k.at, k.at + 0.9], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)}); deg = deg + (k.deg - deg) * q; });
  const a = (deg * Math.PI) / 180;
  const end = (side: -1 | 1, r = 1) => ({x: cx + side * L * r * Math.cos(a), y: cy + side * L * r * Math.sin(a)});
  const lc = dark ? 'rgba(255,255,255,0.55)' : C.ink, fg = dark ? C.white : C.ink;
  const stack = (side: -1 | 1, s: {label: string; items: Chip[]}) => {
    const p = end(side, 0.74);
    return (
      <>
        {s.items.map((it, i) => {
          const k = pop(f, fps, it.at);
          if (k <= 0) return null;
          return (
            <div key={i} style={{position: 'absolute', left: p.x, top: p.y - 68 - i * 92 - (1 - k) * 30, transform: 'translate(-50%,-50%)', opacity: k, ...glass(dark ? 'dark' : 'light'),
              display: 'flex', alignItems: 'center', gap: 16, padding: '14px 28px 14px 16px', borderRadius: 60}}>
              <div style={{width: 46, height: 46, borderRadius: '50%', background: C.blue, display: 'flex', alignItems: 'center', justifyContent: 'center'}}><Icon name={it.icon} size={28} color="#fff" /></div>
              <span style={{fontFamily: SANS, fontWeight: 500, fontSize: 34, color: fg, whiteSpace: 'nowrap'}}>{it.t}</span>
            </div>
          );
        })}
        <div style={{position: 'absolute', left: end(side, 0.74).x, top: end(side, 0.74).y + 44, transform: 'translateX(-50%)', fontFamily: SANS, fontWeight: 500, fontSize: 26,
          letterSpacing: '0.14em', color: fg, opacity: 0.7 * kin, whiteSpace: 'nowrap'}}>{s.label.toUpperCase()}</div>
      </>
    );
  };
  const l = end(-1), r = end(1);
  return (
    <AbsoluteFill>
      <svg width={width} height={height} style={{position: 'absolute', inset: 0}}>
        <polygon points={`${cx},${cy + 8} ${cx - 46},${cy + 92} ${cx + 46},${cy + 92}`} fill="none" stroke={lc} strokeWidth={2} opacity={kin} />
        <line x1={cx - 300 * kin} y1={cy + 92} x2={cx + 300 * kin} y2={cy + 92} stroke={dark ? 'rgba(255,255,255,0.25)' : C.line} strokeWidth={1.5} />
        <line x1={cx + (l.x - cx) * kin} y1={cy + (l.y - cy) * kin} x2={cx + (r.x - cx) * kin} y2={cy + (r.y - cy) * kin} stroke={C.blue} strokeWidth={6} strokeLinecap="round" />
        <circle cx={cx} cy={cy} r={11 * kin} fill={C.blue} />
      </svg>
      {stack(-1, g.lhs)}{stack(1, g.rhs)}
    </AbsoluteFill>
  );
};

const CounterView: React.FC<{c: NonNullable<CleanPlan['counter']>}> = ({c}) => {
  const {f, fps, t} = useT();
  const {width, height} = useVideoConfig();
  if (t < c.start || t >= c.end) return null;
  const cur = [...c.items].reverse().find((it) => t >= it.at);
  if (!cur) return null;
  const k = draw(f, fps, cur.at, 7);
  const out = interpolate(f, [c.end * fps - 5, c.end * fps], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <div style={{position: 'absolute', left: width / 2, top: (c.y ?? 0.14) * height, transform: 'translate(-50%,-50%)', display: 'flex', alignItems: 'baseline', gap: 10, opacity: out,
      textShadow: '0 2px 18px rgba(0,0,0,0.35)'}}>
      <span style={{fontFamily: SERIF, fontSize: 84, lineHeight: 1, color: '#fff', letterSpacing: '-0.02em', display: 'inline-block', opacity: k,
        filter: k < 1 ? `blur(${(1 - k) * 8}px)` : undefined, transform: `translateY(${(1 - k) * 10}px)`}}>{String(cur.n).padStart(2, '0')}</span>
      <span style={{fontFamily: SANS, fontWeight: 500, fontSize: 28, letterSpacing: '0.1em', color: '#fff', opacity: 0.7}}>/ {c.total}</span>
    </div>
  );
};

const BadgeView: React.FC<{b: {start: number; end: number; src: string; x: number; y: number; w: number}}> = ({b}) => {
  const {f, fps, t} = useT();
  const {width, height} = useVideoConfig();
  if (t < b.start || t >= b.end) return null;
  const k = Math.min(draw(f, fps, b.start, 10), interpolate(f, [b.end * fps - 8, b.end * fps], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}));
  return (
    <div style={{position: 'absolute', left: b.x * width, top: b.y * height, width: b.w * width, transform: `translate(-50%,-50%) translateY(${(1 - k) * 16}px) scale(${0.96 + 0.04 * k})`,
      opacity: k, filter: `drop-shadow(0 24px 50px rgba(0,0,0,0.45))`}}>
      <Img src={staticFile(b.src)} style={{width: '100%', display: 'block'}} />
    </div>
  );
};

const TagView: React.FC<{tag: {start: number; end: number; text: string}}> = ({tag}) => {
  const {f, fps, t} = useT();
  if (t < tag.start || t >= tag.end) return null;
  const k = Math.min(draw(f, fps, tag.start, 8), interpolate(f, [tag.end * fps - 8, tag.end * fps], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}));
  return (
    <div style={{position: 'absolute', right: 64, top: 56, ...glass('dark'), borderRadius: 40, padding: '12px 24px', display: 'flex', alignItems: 'center', gap: 12, opacity: k}}>
      <div style={{width: 10, height: 10, borderRadius: 5, background: '#fff'}} />
      <span style={{fontFamily: SANS, fontWeight: 500, fontSize: 24, letterSpacing: '0.12em', color: '#fff'}}>{tag.text}</span>
    </div>
  );
};

// ---------- shots ----------
const ShotView: React.FC<{s: Shot; plan: CleanPlan}> = ({s, plan}) => {
  const {f, fps} = useT();
  const local = f - Math.round(s.start * fps);
  const dur = Math.max(1, Math.round((s.end - s.start) * fps));
  const p = s.push ?? (s.kind === 'image' || s.kind === 'video' ? [1, 1.06] : [1, 1]);
  const sc = (s.zoom ?? 1) * interpolate(local, [0, dur], p, {extrapolateRight: 'clamp'});
  const g = plan.grade ?? {};
  const bl = s.blur ? interpolate(f / fps, [s.blur.at, s.blur.at + s.blur.dur], [s.blur.from, s.blur.to], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease}) : 0;
  const filt = [s.flat ? '' : `contrast(${g.contrast ?? 1.08}) saturate(${s.bw ? 0 : g.saturate ?? 0.8}) brightness(${g.brightness ?? 0.97})`, bl > 0.1 ? `blur(${bl}px)` : ''].filter(Boolean).join(' ') || 'none';
  const media: React.CSSProperties = {width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${sc})`,
    transformOrigin: `${(s.fx ?? 0.5) * 100}% ${(s.fy ?? 0.5) * 100}%`, filter: filt};
  if (s.kind === 'page') {
    const bg = s.bg === 'blue' ? C.blue : s.bg === 'ink' ? C.ink : C.paper;
    return (
      <AbsoluteFill style={{background: s.bg === 'split' ? `linear-gradient(90deg, ${C.paper} 50%, ${C.blue} 50%)` : bg}}>
        {s.glow && (
          <div style={{position: 'absolute', left: `${s.glow.x * 100}%`, top: `${s.glow.y * 100}%`, width: (s.glow.r ?? 520) * 2, height: (s.glow.r ?? 520) * 2,
            transform: 'translate(-50%,-50%)', borderRadius: '50%', background: `radial-gradient(closest-side, ${s.bg === 'blue' ? '#5f7dff' : C.blue}, transparent)`,
            opacity: s.glow.o ?? 0.28, filter: 'blur(40px)'}} />
        )}
        {s.graphics?.map((gr, i) => <GraphicView key={i} g={gr} shot={s} />)}
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{background: C.ink, overflow: 'hidden'}}>
      {s.kind === 'aroll' && <OffthreadVideo src={staticFile(plan.aroll)} startFrom={Math.round(s.start * fps)} muted style={media} />}
      {s.kind === 'video' && <OffthreadVideo src={staticFile(s.src!)} startFrom={Math.round((s.in ?? 0) * fps)} muted style={media} />}
      {s.kind === 'image' && <Img src={staticFile(s.src!)} style={media} />}
      {!s.flat && <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.38) 100%)'}} />}
      {s.graphics?.map((gr, i) => <GraphicView key={i} g={gr} shot={s} />)}
    </AbsoluteFill>
  );
};

const Grain: React.FC = () => {
  const f = useCurrentFrame();
  const {width, height} = useVideoConfig();
  return (
    <svg width={width} height={height} style={{position: 'absolute', inset: 0, mixBlendMode: 'overlay', opacity: 0.22, pointerEvents: 'none'}}>
      <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={f % 12} /><feColorMatrix type="saturate" values="0" /></filter>
      <rect width="100%" height="100%" filter="url(#grain)" />
    </svg>
  );
};

export const Clean: React.FC<{plan: CleanPlan}> = ({plan}) => {
  STACK = plan.captions === 'stack';
  const {fps} = useVideoConfig();
  const fr = (s: number) => Math.round(s * fps);
  return (
    <AbsoluteFill style={{background: C.ink}}>
      {plan.shots.map((s, i) => (
        <Sequence key={i} from={fr(s.start)} durationInFrames={Math.max(1, fr(s.end) - fr(s.start))} layout="none">
          <Offset.Provider value={fr(s.start)}><AbsoluteFill><ShotView s={s} plan={plan} /></AbsoluteFill></Offset.Provider>
        </Sequence>
      ))}
      <Grain />
      {plan.lockups.map((l, i) => <LockupView key={i} l={l} />)}
      {(plan.tags ?? []).map((tg, i) => <TagView key={`t${i}`} tag={tg} />)}
      {(plan.badges ?? []).map((b, i) => <BadgeView key={`b${i}`} b={b} />)}
      {plan.counter && <CounterView c={plan.counter} />}
      {plan.aroll && <Audio src={staticFile(plan.aroll)} />}
      {(plan.sfx ?? []).map((s, i) => (
        <Sequence key={`x${i}`} from={Math.max(0, fr(s.at))} layout="none"><Audio src={staticFile(s.src)} volume={s.volume ?? 0.3} /></Sequence>
      ))}
    </AbsoluteFill>
  );
};
