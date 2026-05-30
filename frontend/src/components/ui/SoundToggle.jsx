/**
 * SoundToggle.jsx
 * Ambient sound via the Web Audio API (no external library). A deep ocean hum
 * plus a periodic sonar ping. Muted by default; the user opts in (browser
 * autoplay policy). Fixed top-right, always on top.
 */

import { useEffect, useRef } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { useRovStore } from '../../store/rovStore';

export default function SoundToggle() {
  const soundEnabled = useRovStore((s) => s.soundEnabled);
  const toggleSound = useRovStore((s) => s.toggleSound);
  const audioRef = useRef({ ctx: null, hum: null, gain: null, pingTimer: null });

  useEffect(() => {
    const a = audioRef.current;
    if (soundEnabled) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return undefined;
      const ctx = new AudioCtx();
      const gain = ctx.createGain();
      gain.gain.value = 0.04;
      gain.connect(ctx.destination);
      const hum = ctx.createOscillator();
      hum.type = 'sine';
      hum.frequency.value = 48;
      hum.connect(gain);
      hum.start();

      const ping = () => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(800, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(200, ctx.currentTime + 0.8);
        g.gain.setValueAtTime(0.06, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.8);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.85);
      };
      const timer = setInterval(ping, 9000);

      a.ctx = ctx; a.hum = hum; a.gain = gain; a.pingTimer = timer;
    }
    return () => {
      const cur = audioRef.current;
      if (cur.pingTimer) clearInterval(cur.pingTimer);
      if (cur.hum) try { cur.hum.stop(); } catch { /* noop */ }
      if (cur.ctx) try { cur.ctx.close(); } catch { /* noop */ }
      audioRef.current = { ctx: null, hum: null, gain: null, pingTimer: null };
    };
  }, [soundEnabled]);

  return (
    <button
      onClick={toggleSound}
      className="glass-panel fixed right-4 top-4 z-[200] flex h-10 w-10 items-center justify-center text-sonar-cyan hover:bg-sonar-cyan/10"
      aria-label={soundEnabled ? 'Mute ambient sound' : 'Enable ambient sound'}
      title={soundEnabled ? 'Mute ambient sound' : 'Enable ambient sound'}
    >
      {soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
    </button>
  );
}
