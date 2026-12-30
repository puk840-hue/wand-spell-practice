// 기록을 파일로 저장하고 불러온다. 불러올 때는 지금 기록과 합치므로 어느 쪽의 기록도 사라지지 않는다. 목소리 녹음은 들어가지 않는다
import { byId, LAB } from './spells.js';
import { MISSIONS } from './missions.js';
import { store } from './store.js';
import { S } from './state.js';
import { chosen, decide } from './lab.js';
import { setWand, parts, unlock } from './wand.js';
import { have, put } from './purse.js';
import { mine, setOwn } from './museum.js';
import { LV } from './bank.js';
const APP = 'wand-spell-practice', whole = (v, top) => Number.isInteger(v) && v >= 0 && v <= top;

export function pack() { return { app: APP, v: 1, saved: new Date().toISOString(), stars: S.stars, solved: S.solved, got: S.got, know: S.know, lab: chosen, exam: S.pass, quiz: S.log, level: S.lv, purse: have(), museum: mine(), parts: Object.keys(parts()), wand: store.get('wand', null) }; }
export function download() {
  const a = document.createElement('a'), u = URL.createObjectURL(new Blob([JSON.stringify(pack())], { type: 'application/json' }));
  a.href = u; a.download = `${APP}-${new Date().toLocaleDateString('sv')}.json`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000);
}
// 알 수 없는 이름이나 값은 버린다
export function merge(d) {
  if (!d || typeof d !== 'object' || d.app !== APP) return false; const has = (o, k) => o && typeof o === 'object' && Object.hasOwn(o, k), spell = id => Object.hasOwn(byId, id), top = (to, from, ok, max) => { for (const k in from && typeof from === 'object' ? from : {}) if (has(from, k) && ok(k) && whole(from[k], max)) to[k] = Math.max(to[k] || 0, from[k]); };
  for (const s of LAB) if (!chosen[s.id] && has(d.lab, s.id) && typeof d.lab[s.id] === 'string') decide(s.id, d.lab[s.id]);          // 연구실에서 정한 시작점과 방향. 이 기기에서 이미 정했으면 그대로 둔다
  const real = new Set(MISSIONS.map(m => m.id)); top(S.stars, d.stars, spell, 3); top(S.solved, d.solved, k => real.has(k), 3); top(S.got, d.got, spell, 1); top(S.know, d.know, spell, 99); top(S.pass, d.exam, k => /^[1-7]$/.test(k), 5);
  for (const s of LAB) if (!chosen[s.id]) for (const o of [S.stars, S.got, S.know]) delete o[s.id];
  const q = d.quiz && typeof d.quiz === 'object' ? d.quiz : {};
  // 퀴즈: 문제마다 나중에 푼 쪽의 기록을 남긴다
  const name = k => /^[a-z]+:[\w.]+$/.test(k), note = v => Array.isArray(v) && v.slice(0, 3).every(n => whole(n, 1e9)) && v.length >= 3 && v.length <= 4 && (v.length < 4 || typeof v[3] === 'string');
  for (const k in q.seen && typeof q.seen === 'object' ? q.seen : {}) if (has(q.seen, k) && name(k) && whole(q.seen[k], 1)) { const a = S.log.note[k], b = has(q.note, k) && note(q.note[k]) ? q.note[k] : null; if (a && b ? b[0] > a[0] : S.log.seen[k] === undefined || (!a && b)) { S.log.seen[k] = q.seen[k]; if (b) S.log.note[k] = b; } else if (!a && !b) S.log.seen[k] = Math.max(S.log.seen[k], q.seen[k]); }
  if (whole(q.best, 10)) S.log.best = Math.max(S.log.best, q.best); if (whole(q.rounds, 1e6)) S.log.rounds = Math.max(S.log.rounds, q.rounds);
  // 돈은 많은 쪽을 따르고, 전시품과 지팡이 부품은 양쪽을 합친다
  if (whole(d.purse, 1e7)) put(Math.max(have(), d.purse)); if (Array.isArray(d.museum)) setOwn([...mine(), ...d.museum]); if (Array.isArray(d.parts)) unlock(d.parts.filter(q => typeof q === 'string')); if (LV.includes(d.level) && !store.get('quizlv', null)) { S.lv = d.level; store.set('quizlv', S.lv); }
  if (d.wand && typeof d.wand === 'object' && !store.get('wand', null)) setWand(d.wand);          // 이 기기에서 지팡이를 꾸민 적이 없을 때만 바꾼다
  for (const [k, v] of [['stars', S.stars], ['solved', S.solved], ['got', S.got], ['know', S.know], ['exam', S.pass], ['quiz', S.log]]) store.set(k, v); return true;
}
export async function read(file) { try { if (file.size > 2e6) return false; return merge(JSON.parse(await file.text())); } catch { return false; } }
