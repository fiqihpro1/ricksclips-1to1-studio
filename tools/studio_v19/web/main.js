// Entry point: asks the server what to do, loads the library, and runs the job.
import { T } from './util.js';
import { LIB, Signs } from './surface.js';
const send = (p, b) => fetch(p, { method: 'POST', body: b });
const log = (...a) => send('/log', a.map(x => x instanceof Error || x instanceof DOMException ? x.stack && x.stack.includes(x.message) ? x.stack : x.name + ': ' + x.message : typeof x === 'object' ? JSON.stringify(x) : String(x)).join(' ')).catch(() => { });
window.addEventListener('error', e => log('FATAL', e.error || e.message)); window.addEventListener('unhandledrejection', e => log('FATAL', e.reason)); for (const k of ['warn', 'error']) { const o = console[k]; console[k] = (...a) => { o(...a); const t = String(a[0]); if (/Shader Error/.test(t)) return log('FATAL a surface could not be drawn:', a.join(' ').replace(/\s+/g, ' ').slice(0, 1400)); if (!/Program Info Log/.test(t)) log(k.toUpperCase(), ...a) } }
const job = await (await fetch('/job')).json();
for (const [n, f] of [['Body', 'Montserrat-ExtraBold.ttf'], ['Poster', 'Inter-ExtraBold.otf']]) { const x = new FontFace(n, `url(/fonts/${f})`); document.fonts.add(await x.load()) }
LIB.tex = await (await fetch('/pack/tex/tex.json')).json(); LIB.models = await (await fetch('/pack/models/models.json')).json();
const canvas = document.getElementById('film');
/** Saves what the canvas shows now. */
const save = async (name, q = .93) => { const b = await new Promise(r => canvas.toBlob(r, name.endsWith('png') ? 'image/png' : 'image/jpeg', q)); await send('/file?name=' + encodeURIComponent(name), b) };
const ctx = { job, canvas, log, send, save, T, Signs };
const mod = await import(job.dev ? `./dev/${job.dev}.js` : './app.js'); const r = await mod.run(ctx); if (!job.stay) await send('/done', JSON.stringify(r ?? null));
