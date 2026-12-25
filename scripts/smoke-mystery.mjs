import { createServer } from 'vite';
import React from 'react';
import { renderToString } from 'react-dom/server';

const KEY = 'tayemnytsia-opivnochi-save-v1';
const store = {};
globalThis.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => (store[k] = v), removeItem: (k) => delete store[k] };
globalThis.window = { location: { hash: '' }, addEventListener() {}, removeEventListener() {} };

const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
let fails = 0;
const ok = (name) => console.log('ok   ' + name);
const bad = (name, e) => { fails++; console.log('FAIL ' + name + '\n     ' + String(e?.stack ?? e).split('\n').slice(0, 4).join('\n     ')); };
const check = (name, cond) => (cond ? ok(name) : bad(name, 'condition false'));

try {
  const D = await server.ssrLoadModule('/src/mystery/data.ts');
  const P = await server.ssrLoadModule('/src/mystery/puzzles.tsx');
  const { default: App } = await server.ssrLoadModule('/src/App.tsx');
  const { CLUES, SUSPECT_LIST, SCENES, LOBBY_ITEMS, LETTER_STRIPS, TIMELINE_EVENTS, TRACKS, nextStep, endingOf } = D;
  const h = React.createElement;

  // ── узгодженість даних
  for (const s of SUSPECT_LIST) {
    for (const [clue, c] of Object.entries(s.confront)) {
      check(`confront ${s.id}:${clue} exists`, !!CLUES[clue] && c.gives.every((g) => !!CLUES[g]));
    }
    for (const t of s.topics) if (t.gives) check(`topic gives ${t.gives}`, !!CLUES[t.gives]);
  }
  for (const it of LOBBY_ITEMS) check(`lobby item ${it.clue}`, !!CLUES[it.clue]);
  for (const sc of Object.values(SCENES)) for (const sp of sc.spots) if (sp.clue) check(`spot clue ${sp.id}`, !!CLUES[sp.clue]);
  check('letter strips = 6', LETTER_STRIPS.length === 6);
  check('timeline = 6', TIMELINE_EVENTS.length === 6);
  check('tracks owners unique', new Set(TRACKS.map((t) => t.owner)).size === 3);

  // ── симуляція повного проходження
  const s0 = { v: 1, started: true, screen: 'play', name: 'Т', wish: '', scene: 'lobby', found: [], done: [], confessed: [], tones: {}, asked: [], hints: 0, muted: true, startedAt: 1 };
  const sim = { ...s0, found: [], done: [], confessed: [], tones: {}, asked: [] };
  const find = (...ids) => ids.forEach((i) => !sim.found.includes(i) && sim.found.push(i));
  const spotsNeeding = Object.values(SCENES).flatMap((x) => x.spots).filter((x) => x.needs);
  const gate = (id) => spotsNeeding.find((x) => x.id === id).needs(sim);
  find('c_invite', 'c_flour', 'c_wet');
  for (const s of SUSPECT_LIST) sim.tones[s.id] = 'kind';
  find('c_tea', 'c_stopped', 'c_oil', 'c_cabinet');
  check('safe locked before letter', !gate('pz_safe'));
  check('signal locked before numbers', !gate('pz_signal'));
  find('c_letter', 'c_tracks');
  find('c_numbers');
  check('signal open after numbers', gate('pz_signal'));
  find('c_light');
  for (const s of SUSPECT_LIST) {
    const key = Object.keys(s.confront).find((k) => sim.found.includes(k));
    check(`confession possible: ${s.id}`, !!key);
    sim.confessed.push(s.id);
    find(...s.confront[key].gives);
  }
  const tests = Object.keys(CLUES).filter((k) => CLUES[k].kind === 'testimony');
  check('all testimonies gathered', tests.every((t) => sim.found.includes(t)));
  check('cabinet locked before timeline', !gate('pz_cabinet'));
  sim.done.push('timeline');
  check('safe open', gate('pz_safe'));
  find('c_key');
  check('cabinet open', gate('pz_cabinet'));
  sim.done.push('cabinet', 'passage', 'door');
  check('next step = tower', nextStep(sim).scene === 'tower');
  check('ending golden possible', endingOf({ ...sim, choice: 'kind', hints: 0 }) === 'golden');
  check('ending bright possible', endingOf({ ...sim, confessed: ['a', 'b', 'c'], choice: 'harsh' }) === 'bright');
  check('ending quiet possible', endingOf({ ...sim, confessed: [], choice: 'harsh' }) === 'quiet');
  check('nextStep fresh = lobby', nextStep(s0).scene === 'lobby');

  // ── рендер екранів
  const render = (state) => { store[KEY] = JSON.stringify(state); return renderToString(h(App)); };
  try { delete store[KEY]; renderToString(h(App)); ok('start screen'); } catch (e) { bad('start screen', e); }
  try { render({ ...s0, screen: 'start' }); ok('start screen (with save)'); } catch (e) { bad('start (save)', e); }
  try { render({ ...s0, screen: 'intro' }); ok('intro screen'); } catch (e) { bad('intro', e); }
  for (const scene of Object.keys(SCENES)) {
    try { render({ ...s0, scene }); render({ ...sim, scene, screen: 'play' }); ok('scene ' + scene); } catch (e) { bad('scene ' + scene, e); }
  }
  try { render({ ...sim, screen: 'finale', choice: 'kind', finishedAt: 5 }); ok('finale'); } catch (e) { bad('finale', e); }
  try { render({ ...s0, screen: 'finale', choice: 'harsh', finishedAt: 5 }); ok('finale (quiet)'); } catch (e) { bad('finale quiet', e); }

  // ── завдання
  const noop = () => {};
  const comps = {
    hidden: h(P.HiddenScene, { image: 'x', filter: '', items: LOBBY_ITEMS, found: [], onFind: noop, onHint: noop, onDone: noop }),
    order: h(P.OrderPuzzle, { items: LETTER_STRIPS, hint: 'h', doneText: 'd', onSolve: noop }),
    clock: h(P.ClockCabinet, { onSolve: noop }),
    safe: h(P.SafePuzzle, { code: '0101', onSolve: noop }),
    tracks: h(P.TracksPuzzle, { onSolve: noop }),
    signal: h(P.SignalPuzzle, { numbers: [3, 7, 9, 1], answer: 'ВЕЖА', onSolve: noop }),
    simon: h(P.SimonPuzzle, { onSolve: noop }),
  };
  for (const [k, el] of Object.entries(comps)) { try { renderToString(el); ok('puzzle ' + k); } catch (e) { bad('puzzle ' + k, e); } }

  // ВЕЖА = 3,7,9,1 за українським алфавітом
  const ALPHA = 'АБВГҐДЕЄЖЗИІЇЙКЛМНОПРСТУФХЦЧШЩЬЮЯ';
  check('ВЕЖА = 3-7-9-1', [3, 7, 9, 1].map((n) => ALPHA[n - 1]).join('') === 'ВЕЖА');
} finally {
  await server.close();
}
console.log(fails ? `FAILED: ${fails}` : 'ALL OK');
process.exit(fails ? 1 : 0);
