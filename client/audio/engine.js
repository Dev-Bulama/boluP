import { playVoice, output } from './voices.js';
// One AudioContext for the whole site. It is created by the first gesture and never before.
const MAX = 24; let ctx = null; let bus = null; let analyser = null; const live = []; const listeners = new Set();
const state = { muted: false, volume: 0.9 }; try { state.muted = localStorage.getItem('bolupona.muted') === '1'; } catch { /* storage blocked */ }
export const started = () => !!ctx;
export function audio() {
  if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); bus = output(ctx); analyser = ctx.createAnalyser(); analyser.fftSize = 1024; bus.master.connect(analyser); bus.master.gain.value = state.muted ? 0 : state.volume; document.documentElement.dataset.sound = 'on'; listeners.forEach((f) => f()); }
  if (ctx.state !== 'running') ctx.resume(); return ctx;
}
export const mainBus = () => { audio(); return bus; }; export const getAnalyser = () => analyser; export const onStart = (f) => (ctx ? f() : listeners.add(f));
export const isMuted = () => state.muted;
export function setMuted(m) { state.muted = m; try { localStorage.setItem('bolupona.muted', m ? '1' : '0'); } catch { /* storage blocked */ } if (ctx) bus.master.gain.setTargetAtTime(m ? 0 : state.volume, ctx.currentTime, 0.015); document.dispatchEvent(new CustomEvent('sound:muted', { detail: m })); }
export function setVolume(v) { state.volume = v; if (ctx && !state.muted) bus.master.gain.setTargetAtTime(v, ctx.currentTime, 0.02); }
export function noteOn(midi, vel = 0.8, voice = 'grand') { const c = audio(); for (let i = live.length - 1; i >= 0; i--) if (live[i].ended) live.splice(i, 1); while (live.length >= MAX) live.shift().kill(); const v = playVoice(c, bus.input, midi, vel, c.currentTime, voice); live.push(v); return v; }
