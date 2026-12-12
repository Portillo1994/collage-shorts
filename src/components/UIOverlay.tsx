import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import type {Video} from '../types';
import {clamp} from '../lib/anim';
import {H, W, fonts} from '../theme';

/**
 * Modo "meta": el video va dentro de una tarjeta sobre fondo oscuro, con un comentario,
 * una tarjeta de chat, una etiqueta y un timeline de edición generado desde el JSON.
 * Útil para videos tipo "mira lo que hice con código". Se activa con "ui" en el JSON.
 */
export const UIFrame: React.FC<{video: Video; children: React.ReactNode}> = ({video, children}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const ui = video.ui!;
  const cardW = 720;
  const cardH = cardW * (H / W);
  const cardTop = 470;
  const pop = (d: number) => interpolate(frame, [d, d + 10], [0, 1], clamp);

  return (
    <AbsoluteFill style={{background: 'linear-gradient(160deg,#1b1d22,#08090b)', fontFamily: fonts.ui}}>
      {/* rayas verticales del fondo */}
      <AbsoluteFill
        style={{
          backgroundImage: 'repeating-linear-gradient(90deg, rgba(255,255,255,0.03) 0 60px, rgba(0,0,0,0.12) 60px 120px)',
        }}
      />
      {ui.comment && (
        <div style={{...card, top: 70, opacity: pop(0), transform: `translateY(${(1 - pop(0)) * -30}px)`}}>
          <div style={{width: 56, height: 56, borderRadius: 28, background: '#555'}} />
          <div>
            <div style={{fontSize: 24, color: '#aaa'}}>{ui.comment.user} · 2h</div>
            <div style={{fontSize: 32, color: '#fff'}}>{ui.comment.text}</div>
          </div>
        </div>
      )}
      {ui.chat && (
        <div style={{...card, top: 230, flexDirection: 'column', alignItems: 'stretch', gap: 12, opacity: pop(6)}}>
          <div style={{color: '#e8643c', fontSize: 22, letterSpacing: 2, fontWeight: 700}}>✦ CHAT</div>
          <div style={{alignSelf: 'center', background: '#2a2c31', color: '#fff', padding: '10px 22px', borderRadius: 12, fontSize: 28}}>
            {ui.chat.prompt}
          </div>
          <div style={{display: 'flex', gap: 12, fontSize: 24, color: '#ccc'}}>
            <span style={{color: '#e8643c'}}>✦</span> Listo ·
            {(ui.chat.files ?? ['video.mp4', 'timeline']).map((f, i) => (
              <span
                key={f}
                style={{
                  background: '#173a22',
                  color: '#5be38a',
                  padding: '2px 10px',
                  borderRadius: 6,
                  opacity: pop(14 + i * 6),
                }}
              >
                {f} ✓
              </span>
            ))}
          </div>
        </div>
      )}
      {ui.badge && (
        <div
          style={{
            position: 'absolute',
            right: 40,
            top: cardTop - 40,
            zIndex: 10,
            background: '#f4f1ea',
            color: '#1b1b1b',
            padding: '12px 22px',
            borderRadius: 14,
            fontSize: 28,
            fontWeight: 700,
            boxShadow: '0 10px 24px rgba(0,0,0,0.4)',
            opacity: pop(10),
          }}
        >
          <span style={{color: '#e8643c'}}>✦</span> {ui.badge}
        </div>
      )}
      <div
        style={{
          position: 'absolute',
          left: (W - cardW) / 2 + 60,
          top: cardTop,
          width: cardW,
          height: cardH,
          borderRadius: 18,
          overflow: 'hidden',
          boxShadow: '0 30px 60px rgba(0,0,0,0.6)',
        }}
      >
        <div style={{width: W, height: H, transform: `scale(${cardW / W})`, transformOrigin: '0 0'}}>{children}</div>
      </div>
      {ui.timeline && <Timeline video={video} frame={frame} fps={fps} total={durationInFrames} />}
    </AbsoluteFill>
  );
};

const card: React.CSSProperties = {
  position: 'absolute',
  left: 50,
  right: 50,
  background: 'rgba(28,30,34,0.92)',
  border: '1px solid rgba(255,255,255,0.12)',
  borderRadius: 18,
  padding: '18px 24px',
  display: 'flex',
  alignItems: 'center',
  gap: 18,
};

const Timeline: React.FC<{video: Video; frame: number; fps: number; total: number}> = ({video, frame, fps, total}) => {
  const left = 120;
  const width = W - left - 50;
  const top = 1700;
  const px = (sec: number) => left + (sec * fps * width) / total;
  let t = 0;
  const scenes = video.scenes.map((s) => {
    const r = {s, start: t};
    t += s.duration;
    return r;
  });
  const row = (y: number, label: string) => (
    <div style={{position: 'absolute', left: 50, top: y, color: '#999', fontSize: 20}}>{label}</div>
  );
  const clip = (x0: number, x1: number, y: number, text: string, bg: string, key: string) => (
    <div
      key={key}
      style={{
        position: 'absolute',
        left: x0,
        top: y,
        width: Math.max(30, x1 - x0 - 4),
        height: 28,
        background: bg,
        borderRadius: 5,
        color: '#111',
        fontSize: 17,
        fontWeight: 700,
        padding: '4px 8px',
        overflow: 'hidden',
        whiteSpace: 'nowrap',
      }}
    >
      {text}
    </div>
  );
  return (
    <div style={{position: 'absolute', left: 0, top, width: W, height: 170}}>
      <div style={{position: 'absolute', left: 40, right: 40, top: -10, bottom: 0, background: 'rgba(20,22,26,0.9)', borderRadius: 14}} />
      {row(20, 'V3')}
      {row(60, 'V2')}
      {row(100, 'V1')}
      {row(140, 'A1')}
      {scenes.flatMap(({s, start}) =>
        (s.words ?? []).map((w, i) =>
          clip(px(start + w.at), px(start + (w.until ?? Math.min(s.duration, w.at + 0.8))), top * 0 + 20, (w.split ? w.split.join('') : w.text).slice(0, 10), '#e9e9ea', `${s.id}-w${i}`),
        ),
      )}
      {scenes
        .filter(({s}) => s.transition === 'tear' || s.rgbAt?.length)
        .map(({s, start}) => clip(px(start), px(start + 0.6), 60, s.transition === 'tear' ? 'paper' : 'rgb', '#c9ccd2', `${s.id}-fx`))}
      {scenes.map(({s, start}) => clip(px(start), px(start + s.duration), 100, s.id, '#5b8def', `${s.id}-v`))}
      {clip(px(0), px(t), 140, video.voiceover ? 'voz' : 'audio', '#e8805e', 'a1')}
      <div style={{position: 'absolute', left: px(frame / fps), top: 4, width: 3, height: 170, background: '#7aa7ff'}} />
    </div>
  );
};
