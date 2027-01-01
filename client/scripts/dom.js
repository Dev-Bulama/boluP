export const $ = (s, r = document) => r.querySelector(s); export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const on = (el, ev, f, o) => el?.addEventListener(ev, f, o);
export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const base = document.documentElement.dataset.base || ''; export const csrf = () => $('meta[name=csrf]')?.content || '';
export const el = (tag, props = {}, ...kids) => { const n = document.createElement(tag); for (const [k, v] of Object.entries(props)) { if (k === 'class') n.className = v; else if (k === 'html') n.innerHTML = v; else if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (v === true) n.setAttribute(k, ''); else if (v !== false && v != null) n.setAttribute(k, v); } n.append(...kids.filter((x) => x != null)); return n; };
export async function api(path, { method = 'POST', body } = {}) { let r; try { r = await fetch(`${base}${path}`, { method, headers: { 'X-CSRF-Token': csrf(), Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined }); } catch { throw Object.assign(new Error('You seem to be offline. Check your connection and try again.'), { offline: true }); } const d = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(d.error || 'Something went wrong. Please try again.'), d, { message: d.error || 'Something went wrong. Please try again.' }); return d; }
export const say = (text) => { const n = $('#live'); if (n) { n.textContent = ''; setTimeout(() => { n.textContent = text; }, 40); } };
export const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export const json = (id, r = document) => { try { return JSON.parse($(id, r)?.textContent || 'null'); } catch { return null; } };
// Runs when something nears the viewport, and returns a stop function.
export const whenNear = (node, f, margin = '300px') => { const o = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { o.disconnect(); f(); } }, { rootMargin: margin }); o.observe(node); return () => o.disconnect(); };
export const cleanups = new Set(); export const cleanup = (f) => cleanups.add(f);
// Without graphics hardware a 3D scene would stutter, so those devices keep the flat version.
export const canWebGL = () => { try { const c = document.createElement('canvas'); const g = c.getContext('webgl2', { failIfMajorPerformanceCaveat: true }); if (!g) return false; const i = g.getExtension('WEBGL_debug_renderer_info'); const name = String(g.getParameter(i ? i.UNMASKED_RENDERER_WEBGL : g.RENDERER)); g.getExtension('WEBGL_lose_context')?.loseContext(); return !/swiftshader|llvmpipe|software|basic render/i.test(name); } catch { return false; } };
export const strong = () => (navigator.deviceMemory || 8) >= 4 && (navigator.hardwareConcurrency || 8) >= 4 && !navigator.connection?.saveData;
export const force3d = () => document.documentElement.dataset.force3d === '1' || /[?&]3d=1/.test(location.search) || (() => { try { return sessionStorage.force3d === '1'; } catch { return false; } })();
