import { createServer } from 'vite';
import React from 'react';
import { renderToString } from 'react-dom/server';

const KEY = 'ekspedytsiia-2027-save-v1';
const store = {};
globalThis.localStorage = {
  getItem: (k) => (k in store ? store[k] : null),
  setItem: (k, v) => (store[k] = v),
  removeItem: (k) => delete store[k],
};

const ALL_ITEMS = ['ticket_forest', 'ticket_city', 'bell', 'ticket_library', 'star_ticket', 'seed', 'ticket_workshop', 'bronze_key', 'ticket_obs', 'crowbar', 'lens', 'gear_key', 'star_map', 'sand', 'wish_star'];
const SIX = ['peace', 'hope', 'unity', 'wisdom', 'kindness', 'dream'];
const ALL_TASKS = Object.fromEntries(['st_hidden', 'st_sequence', 'st_clock', 'st_vault', 'st_dialogue', 'fo_hidden', 'fo_maze', 'fo_match', 'fo_glade', 'fo_dialogue', 'ci_lanterns', 'ci_diff', 'ci_gears', 'ci_depot', 'ci_dialogue', 'li_cipher', 'li_sequence', 'li_lock', 'li_archive', 'li_dialogue', 'ws_pipes', 'ws_clock', 'ws_hidden', 'ws_cellar', 'ws_dialogue', 'ob_const', 'ob_telescope', 'ob_memory', 'ob_dome', 'ob_dialogue'].map((id) => [id, true]));
const KIND_FLAGS = Object.fromEntries(['station', 'forest', 'city', 'library', 'workshop', 'observatory'].map((k) => [`choice_${k}`, 'kind']));

const save = (over = {}) => JSON.stringify({ version: 1, started: true, screen: 'scene', playerName: 'Тест', playerWish: 'мир', current: 'station', fires: [], items: [], tasks: {}, flags: {}, secrets: [], visited: ['station'], muted: true, events: [], eventSeq: 0, startedAt: Date.now(), ...over });

const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
let fails = 0;
const h = React.createElement;
const wrap = (el) => renderToString(h(GameProvider, null, el));
let GameProvider;
const t = async (name, fn) => {
  delete store[KEY];
  try {
    await fn();
    console.log('ok   ' + name);
  } catch (e) {
    fails++;
    console.log('FAIL ' + name + '\n     ' + String(e?.stack ?? e).split('\n').slice(0, 5).join('\n     '));
  }
};
const quiet = async (name, fn) => {
  try {
    await fn();
  } catch (e) {
    fails++;
    console.log('FAIL ' + name + '\n     ' + String(e?.stack ?? e).split('\n').slice(0, 5).join('\n     '));
  }
};

try {
  const state = await server.ssrLoadModule('/src/game/state.tsx');
  GameProvider = state.GameProvider;
  const { default: App } = await server.ssrLoadModule('/src/ExpeditionApp.tsx');
  const { TASKS, LOCATIONS } = await server.ssrLoadModule('/src/game/data/locations.ts');
  const { PuzzleShell } = await server.ssrLoadModule('/src/components/puzzles/PuzzleShell.tsx');
  const { Inventory } = await server.ssrLoadModule('/src/components/Inventory.tsx');
  const { Dialogue } = await server.ssrLoadModule('/src/components/Dialogue.tsx');
  const { NPCS } = await server.ssrLoadModule('/src/game/data/dialogues.ts');
  const { computeEnding, suggestNext, objectiveText, canTravel } = state;

  await t('start-screen (no save)', () => wrap(h(App)));
  await t('start-screen (with save)', () => { store[KEY] = save(); return wrap(h(App)); });

  const locs = Object.keys(LOCATIONS);
  for (const loc of locs) {
    await quiet('scene:' + loc + ' (fresh)', () => { store[KEY] = save({ current: loc }); return wrap(h(App)); });
    await quiet('scene:' + loc + ' (all items, 6 fires)', () => { store[KEY] = save({ current: loc, items: ALL_ITEMS, fires: SIX, visited: locs }); return wrap(h(App)); });
    await quiet('scene:' + loc + ' (everything done)', () => { store[KEY] = save({ current: loc, items: ALL_ITEMS, fires: [...SIX, 'rebirth'], tasks: { ...ALL_TASKS, ga_ritual: true }, flags: KIND_FLAGS, visited: locs, finaleSeen: true, secrets: ['st_vault'] }); return wrap(h(App)); });
  }
  console.log('ok   scenes x' + locs.length * 3);

  await t('map', () => { store[KEY] = save({ screen: 'map', items: ALL_ITEMS, fires: SIX, visited: locs }); return wrap(h(App)); });
  await t('finale', () => { store[KEY] = save({ screen: 'finale', items: ALL_ITEMS, fires: [...SIX, 'rebirth'], tasks: { ...ALL_TASKS, ga_ritual: true }, flags: KIND_FLAGS, secrets: ['st_vault', 'fo_glade', 'ci_depot', 'li_archive'] }); return wrap(h(App)); });
  await t('finale (dim)', () => { store[KEY] = save({ screen: 'finale', fires: [...SIX, 'rebirth'], tasks: { ga_ritual: true } }); return wrap(h(App)); });

  let dlg = 0;
  const variants = [
    { tasks: {}, flags: {} },
    { tasks: { st_hidden: true, st_sequence: true, fo_hidden: true, fo_maze: true, fo_match: true, ci_lanterns: true, ci_diff: true, ci_gears: true, li_cipher: true, li_sequence: true, li_lock: true, ws_pipes: true, ws_clock: true, ws_hidden: true, ob_const: true, ob_telescope: true, ob_memory: true }, flags: { or_met: '1', ash_met: '1', teo_met: '1', my_met: '1', sev_met: '1', zor_met: '1' } },
    { tasks: { ...ALL_TASKS }, flags: KIND_FLAGS },
    { tasks: {}, flags: { or_met: '1', choice_station: 'kind' } },
  ];
  for (const npc of Object.keys(NPCS))
    for (const loc of locs)
      for (const v of variants)
        await quiet(`dialogue ${npc}@${loc}`, () => { store[KEY] = save({ current: loc, items: ALL_ITEMS, fires: SIX, ...v }); return wrap(h(Dialogue, { npc, onClose() {}, onAction() {} })); }) || dlg++;
  console.log('ok   dialogues x' + dlg);

  for (const task of TASKS) {
    await quiet('puzzle:' + task.kind + ':' + task.id, () => { store[KEY] = save({ current: task.loc, items: ALL_ITEMS, fires: SIX }); return wrap(h(PuzzleShell, { task, hasItem: (id) => ALL_ITEMS.includes(id), onSolve() {}, onClose() {} })); });
  }
  console.log('ok   puzzles x' + TASKS.length);

  for (const tab of ['items', 'fires', 'journal'])
    await quiet('inventory:' + tab, () => { store[KEY] = save({ items: ALL_ITEMS, fires: [...SIX, 'rebirth'], tasks: ALL_TASKS, secrets: ['st_vault'] }); return wrap(h(Inventory, { tab, onTab() {}, onClose() {}, onMap() {} })); });
  console.log('ok   inventory x3');

  // selectors
  const s = { fires: SIX, items: ALL_ITEMS, visited: [], flags: KIND_FLAGS, secrets: ['a', 'b'], tasks: {}, current: 'station' };
  console.log('ending:', computeEnding(s), '| next:', suggestNext(s), '| gate travel:', canTravel(s, 'gate'), '| objective:', objectiveText(s, 'gate'));
  console.log('objective station:', objectiveText({ ...s, fires: [], items: [], visited: ['station'] }, 'station'));
} finally {
  await server.close();
}
console.log(fails ? `FAILED: ${fails}` : 'ALL OK');
process.exit(fails ? 1 : 0);
