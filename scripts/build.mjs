// サイトを組み立てるスクリプト（GitHub が自動で実行します。通常は触る必要はありません）
// content/countries/ の Markdown ファイルを読み込み、_site/ に HTML を書き出します。
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.join(ROOT, '_site');
const SITE_NAME = '世界を旅しよう';
const HISTORY_BASE = 'https://acojapon-cmyk.github.io/world.history/country/';
const MOFA = 'https://www.anzen.mofa.go.jp/';
const errors = [];

const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/countries.json'), 'utf8'));

// 基本情報の表に出す項目（この順に並ぶ）
const FACTS = [
  ['正式名称', '🏛️'], ['首都', '📍'], ['言語', '🗣️'], ['通貨', '💴'], ['宗教', '🛐'],
  ['時差', '🕒'], ['飛行時間', '✈️'], ['ビザ', '🛂'], ['電圧・プラグ', '🔌'], ['チップ', '🪙'],
  ['ベストシーズン', '🌤️'], ['治安の目安', '🛡️'],
];
const SECTION_ICON = { '概要': '🌍', '国・地域ごとの基本情報': '🗺️', '主な観光スポット': '📸', 'ゲル体験': '⛺', '星空体験': '🌌', '知っておくべきこと': '💡', 'マナー・タブー': '🙏',
  '食べ物・名物': '🍽️', '治安・健康': '🩺', 'お金・支払い': '💳', '旅のヒント': '🧳',
  'ロード・オブ・ザ・リングのロケ地': '💍', 'グルメエリア': '🍜', 'お祭り': '🎉' };

// ---------- 読み込み ----------
const rel = f => path.relative(ROOT, f);
function readMd(file) {
  const raw = fs.readFileSync(file, 'utf8').replace(/^﻿/, '').replace(/\r\n?/g, '\n');
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) { errors.push(`${rel(file)}: 先頭の「---」で囲まれた部分が見つかりません。`); return null; }
  const meta = {};
  for (const line of m[1].split('\n')) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    const i = line.search(/[:：]/);
    if (i < 0) { errors.push(`${rel(file)}: 「${line}」に「:」がありません。`); continue; }
    meta[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  const sections = []; let cur = null;
  for (const line of m[2].split('\n')) {
    const h = line.match(/^##\s+(.+?)\s*$/);
    if (h) { cur = { heading: h[1], body: '' }; sections.push(cur); continue; }
    if (cur) cur.body += line + '\n';
  }
  return { meta, sections };
}

// ---------- かんたん Markdown ----------
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const inline = s => esc(s)
  .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
function md(body) {
  const out = []; let para = []; let list = null;
  const flush = () => {
    if (para.length) { out.push(`<p>${inline(para.join(''))}</p>`); para = []; }
    if (list) { out.push(`<ul>${list.map(li => `<li>${inline(li)}</li>`).join('')}</ul>`); list = null; }
  };
  for (const line of body.split('\n')) {
    const t = line.trim();
    if (!t) { flush(); continue; }
    const h4 = t.match(/^####\s+(.+)$/);
    if (h4) { // 「#### 地域名」→ スポットを地域ごとにまとめる見出し
      flush();
      out.push(`</div><div class="area"><h3>📍 ${inline(h4[1])}</h3>`); continue;
    }
    const loc = t.match(/^場所[：:]\s*(.+)$/);
    if (loc) { flush(); out.push(`<p class="loc">📍 ${inline(loc[1])}</p>`); continue; }
    const site = t.match(/^公式[：:]\s*(\[.+)$/); // 「公式：[名前](URL)／[名前](URL)」→ カードの下に公式サイトのリンクを並べる
    if (site) { flush(); out.push(`<p class="official">🔗 公式サイト：${inline(site[1])}</p>`); continue; }
    const h3 = t.match(/^###\s+(.+)$/);
    if (h3) { // 「### 名称｜English name」→ 英語名を小さく併記
      flush();
      const [name, en] = h3[1].split(/\s*[｜|]\s*(?=[^｜|]*$)/);
      out.push(`</div><div class="spot"><h3>${inline(name)}${en ? ` <small class="en">${inline(en)}</small>` : ''}</h3>`); continue;
    }
    const li = t.match(/^[-・]\s*(.+)$/);
    if (li) { if (para.length) flush(); (list ||= []).push(li[1]); continue; }
    if (list) flush();
    para.push(t);
  }
  flush();
  let html = out.join('\n');
  // ### が使われた節は、見出しごとにカードで囲む
  if (html.includes('<div class="spot">') || html.includes('<div class="area">')) html = (`<div class="lead">` + html + `</div>`).replace(/<div class="lead">\s*<\/div>/, '');
  return html;
}

// 国・島（地域）を選ぶボタン（動きは site/assets/search.js）。ボタンの文字からは英語名を省く
const areaPicker = areas => `<div class="picker" role="group" aria-label="国・島を選ぶ"><button type="button" data-area="" aria-pressed="true">すべて</button>${areas.map(a =>
  `<button type="button" data-area="${esc(a)}" aria-pressed="false">${esc(a.replace(/\s+[A-Za-z].*$/, ''))}</button>`).join('')}</div>`;

// ---------- 共通の枠 ----------
const ver = f => { let h = 0; for (const x of fs.readFileSync(path.join(ROOT, 'site/assets', f))) h = (h * 31 + x) >>> 0; return h.toString(36); };
const V = { css: ver('style.css'), js: ver('search.js') };
function page({ title, base, body, desc }) {
  return `<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc || '世界各国の観光スポット・通貨・宗教・ビザ・マナーなど、旅行に必要な情報をまとめたガイドです。')}">
<link rel="stylesheet" href="${base}assets/style.css?v=${V.css}">
<link rel="icon" href="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>🌏</text></svg>">
</head>
<body>
<header class="site"><a href="${base}"><span class="logo">🌏</span><span><b>${SITE_NAME}</b><small>世界の国々の旅行ガイド</small></span></a></header>
<main>
${body}
</main>
<footer class="site">
<p>掲載情報は ${esc(BUILD_DATE)} 時点で確認した目安です。ビザ・治安・入国条件は変わることがあるので、出発前に必ず<a href="${MOFA}" target="_blank" rel="noopener">外務省 海外安全ホームページ</a>や各国大使館の最新情報を確認してください。</p>
<p>各国の歴史は <a href="https://acojapon-cmyk.github.io/world.history/modern.html" target="_blank" rel="noopener">世界史を知ろう（近現代）</a> もご覧ください。</p>
</footer>
<script src="${base}assets/search.js?v=${V.js}"></script>
</body>
</html>
`;
}
const BUILD_DATE = (() => { const d = new Date(); return `${d.getFullYear()}年${d.getMonth() + 1}月`; })();

// ---------- 国ページ ----------
const countries = new Map(); // slug -> { meta, sections, region, flag }
for (const r of data.regions) for (const [slug, name, flag, extra] of r.countries) {
  const file = path.join(ROOT, 'content/countries', `${slug}.md`);
  if (!fs.existsSync(file)) continue;
  const doc = readMd(file); if (!doc) continue;
  if (doc.meta.name && doc.meta.name !== name) errors.push(`${rel(file)}: name「${doc.meta.name}」が一覧の「${name}」と違います。`);
  countries.set(slug, { ...doc, region: r, flag, name, extra: extra === 'extra' });
}
for (const f of fs.readdirSync(path.join(ROOT, 'content/countries'))) {
  const slug = f.replace(/\.md$/, '');
  if (f.endsWith('.md') && !countries.has(slug)) errors.push(`content/countries/${f}: data/countries.json に「${slug}」がありません。`);
}

function countryPage(slug, c) {
  const m = c.meta;
  const facts = FACTS.filter(([k]) => m[k]).map(([k, ic]) =>
    `<div class="fact"><dt>${ic} ${esc(k)}</dt><dd>${inline(m[k])}</dd></div>`).join('\n');
  const toc = c.sections.map((s, i) => `<a href="#s${i}">${SECTION_ICON[s.heading] || '•'} ${esc(s.heading)}</a>`).join('');
  // 先頭に「地域ボタン: 節の名前」と書いた国は、その節に「#### 地域名」を選ぶボタンを付ける
  const areas = c.sections.flatMap(s => [...s.body.matchAll(/^####\s+(.+?)\s*$/gm)].map(x => x[1]));
  const secBody = s => s.heading === m['地域ボタン'] ? md(s.body).replace('<div class="spot">', () => areaPicker(areas) + '<div class="spot">') : md(s.body);
  const secs = c.sections.map((s, i) => `<section id="s${i}" class="sec"><h2>${SECTION_ICON[s.heading] || ''} ${esc(s.heading)}</h2>\n${secBody(s)}</section>`).join('\n');
  // 同じ地域の国
  const near = c.region.countries.filter(([s]) => s !== slug).map(([s, n, f]) =>
    countries.has(s) ? `<a href="../${s}/">${f} ${esc(n)}</a>` : `<span class="soon">${f} ${esc(n)}</span>`).join('');
  const body = `
<nav class="crumbs"><a href="../../">トップ</a> › <a href="../../#${c.region.id}">${c.region.icon} ${esc(c.region.name)}</a> › ${esc(c.name)}</nav>
<div class="hero"><div class="flag">${c.flag}</div><div><h1>${esc(c.name)}</h1><p class="en">${esc(m.name_en || '')}</p></div></div>
<section class="facts-box"><h2>📋 基本情報</h2><dl class="facts">${facts}</dl></section>
<nav class="toc">${toc}</nav>
${secs}
<section class="links">
${c.extra ? '' : `<a class="btn" href="${HISTORY_BASE}${slug}.html" target="_blank" rel="noopener">📜 ${esc(c.name)}の歴史（世界史を知ろう）</a>`}
<a class="btn alt" href="${MOFA}" target="_blank" rel="noopener">⚠️ 外務省 海外安全ホームページ</a>
</section>
<section class="near"><h2>${c.region.icon} ${esc(c.region.name)}のほかの国</h2><div class="chips">${near}</div></section>`;
  const summary = (c.sections.find(s => s.heading === '概要')?.body || '').replace(/^公式[：:].*$/gm, '').replace(/\s+/g, '').slice(0, 110);
  return page({ title: `${c.name}の旅行ガイド｜${SITE_NAME}`, base: '../../', body, desc: summary });
}

// ---------- テーマ別ページ ----------
// content/themes/<slug>.md … 「## 国のスラッグ」の下に「- 名前｜英語名：説明」（【時期】で始めると時期を強調表示）を並べる
// 行末に「[公式サイト](URL)」を付けると、説明の下に公式リンクとして表示する
// 国の見出しの下に「@折りたたみ」と書くと、その国の一覧をまとめてタップで開閉できる。「@地域ボタン」も書くと、開いた中に「### 地域名」を選ぶボタンが並ぶ
// このサイトに国ページがない国・地域は「## + 国旗 名前｜英語名」と書くと、最後の「そのほかの国・地域」に並ぶ
const THEMES = [ // トップページに並ぶ順
  { slug: 'food', icon: '🍽️', name: '世界の食事', sub: '各国の代表的な料理・食べ物', unit: '品', anchor: '食べ物・名物', ph: '料理名・国名で探す（英語でもOK）' },
  { slug: 'festivals', icon: '🎉', name: '世界のお祭り', sub: '各国の代表的なお祭り・イベント', unit: '件', anchor: 'お祭り', ph: 'お祭り名・国名で探す（英語でもOK）' },
  { slug: 'heritage', icon: '🏛️', name: '世界遺産', sub: '各国のユネスコ世界遺産を地域別・国別に一覧', unit: '件', anchor: '主な観光スポット', ph: '世界遺産名・国名で探す（英語でもOK）', page: heritagePage },
  { slug: 'beaches', icon: '🏖️', name: '世界の美しいビーチリゾート', sub: '各国の美しいビーチとベストシーズン', unit: 'か所', anchor: '主な観光スポット', ph: 'ビーチ名・国名で探す（英語でもOK）' },
];
const themes = THEMES.filter(t => fs.existsSync(path.join(ROOT, 'content/themes', `${t.slug}.md`))).map(t => {
  const file = path.join(ROOT, 'content/themes', `${t.slug}.md`);
  const doc = readMd(file);
  const bySlug = new Map();
  const others = []; // 国ページがない国・地域
  for (const s of doc?.sections || []) {
    const other = s.heading.match(/^\+\s*(\S+)\s+(.+?)(?:\s*[｜|]\s*(.+))?$/);
    if (!other && !countries.has(s.heading)) { errors.push(`${rel(file)}: 「## ${s.heading}」は国のスラッグではありません。`); continue; }
    let area = ''; // 「### 地域名」の下の行は、その地域のものとしてまとめて表示する
    const items = s.body.split('\n').map(l => l.trim()).flatMap(l => {
      const h = l.match(/^###\s+(.+)$/);
      if (h) area = h[1];
      return l.startsWith('- ') ? [{ l, area }] : [];
    }).map(({ l, area }) => {
      const k = l.indexOf('：【'); // 英語名に「:」が入る場合は「：【」で区切る
      const i = k >= 0 ? k : l.search(/[:：]/);
      const [name, en = ''] = (i < 0 ? l.slice(2) : l.slice(2, i)).split(/[｜|]/).map(x => x.trim());
      const desc = i < 0 ? '' : l.slice(i + 1).trim();
      const link = desc.match(/\s*\[(公式[^\]]*)\]\((https?:\/\/[^)\s]+)\)$/); // 行末の「[公式サイト](URL)」は独立したリンクにする
      return { name, en, area, desc: link ? desc.slice(0, link.index) : desc, link: link && { label: link[1], url: link[2] } };
    });
    items.notes = s.body.split('\n').map(l => l.trim()).filter(l => l.startsWith('※'));
    items.fold = /^@折りたたみ\s*$/m.test(s.body);
    items.pick = /^@地域ボタン\s*$/m.test(s.body);
    if (other) others.push({ flag: other[1], name: other[2], en: other[3] || '', items });
    else bySlug.set(s.heading, items);
  }
  return { ...t, meta: doc?.meta || {}, bySlug, others };
});

// カードの中の1件
const themeItem = x => `<li data-item="${esc(`${x.area} ${x.name} ${x.en} ${x.desc}`)}"><b>${inline(x.name)}${x.en ? ` <i class="en">${inline(x.en)}</i>` : ''}</b>${x.desc ? `<span>${inline(x.desc).replace(/^【(.+?)】/, '<em class="when">$1</em>')}</span>` : ''}${x.link ? `<a class="official" href="${esc(x.link.url)}" target="_blank" rel="noopener" aria-label="${esc(`${x.name}の${x.link.label}`)}">🔗 ${esc(x.link.label)}</a>` : ''}</li>`;

// 1か国分のカード（href がなければ国名はリンクにしない）
function themeCard({ name, en, flag, items, href, unit = '件' }) {
  const list = `<ul>${items.map((x, i) => `${x.area && x.area !== items[i - 1]?.area ? `<li class="area">📍 ${esc(x.area)}</li>` : ''}${themeItem(x)}`).join('')}</ul>`;
  const who = `<span class="f">${flag}</span>${esc(name)}${en ? ` <small class="en">${esc(en)}</small>` : ''}`;
  return `<li><div class="dishes" data-name="${esc([name, en, ...new Set(items.map(x => x.area).filter(Boolean)), ...items.flatMap(x => [x.name, x.en, x.desc])].join(' '))}">
${href ? `<a class="who" href="${href}">${who}</a>` : `<span class="who">${who}</span>`}
${items.fold ? `<details class="fold"><summary><span>一覧を見る</span><span class="num">${items.length}${esc(unit)}</span></summary>${items.pick ? areaPicker([...new Set(items.map(x => x.area))]) : ''}${list}</details>` : list}${items.notes.map(n => `<p class="note">${inline(n)}</p>`).join('')}</div></li>`;
}

function themePage(t) {
  const groups = data.regions.map(r => ({ id: r.id, icon: r.icon, name: r.name,
    cards: r.countries.filter(([s]) => t.bySlug.has(s)).map(([s, name, flag]) => {
      const c = countries.get(s);
      const sec = t.anchor ? c.sections.findIndex(x => x.heading === t.anchor) : -1;
      return themeCard({ name, flag, en: c.meta.name_en || '', items: t.bySlug.get(s), unit: t.unit, href: `../../countries/${s}/${sec >= 0 ? '#s' + sec : ''}` });
    }) }));
  groups.push({ id: 'others', icon: '🗺️', name: 'そのほかの国・地域', cards: t.others.map(themeCard) });
  const shown = groups.filter(g => g.cards.length);
  const regions = shown.map(g => `<section class="region" id="${g.id}"><h2>${g.icon} ${esc(g.name)} <span class="cnt">${g.cards.length}</span></h2><ul class="theme-list">${g.cards.join('\n')}</ul></section>`).join('\n');
  const nav = shown.map(g => `<a href="#${g.id}">${g.icon} ${esc(g.name)}</a>`).join('');
  const dishCount = [...t.bySlug.values(), ...t.others.map(o => o.items)].reduce((a, x) => a + x.length, 0);
  const body = `
<nav class="crumbs"><a href="../../">トップ</a> › テーマ別 › ${esc(t.name)}</nav>
<div class="intro theme"><h1>${t.icon} ${esc(t.meta.title || t.name)}</h1><p>${inline(t.meta.lead || '')}</p><p class="small-w">${t.bySlug.size + t.others.length} の国と地域 ／ ${dishCount} ${t.unit || '件'}</p></div>
<div class="search"><input type="search" id="q" placeholder="${esc(t.ph)}" aria-label="${esc(t.ph)}"></div>
<nav class="regions-nav">${nav}</nav>
${regions}`;
  return page({ title: `${t.name}｜${SITE_NAME}`, base: '../../', body, desc: `${t.name}：${t.sub}。${t.meta.lead || ''}`.slice(0, 120) });
}

// 世界遺産：地域 → 国（タップで開く）→ 遺産カード の順に表示する
const WH_TYPES = { 文化: 'c', 自然: 'n', 複合: 'm' };
function heritagePage(t) {
  const parse = x => {
    const m = x.desc.match(/^【(文化|自然|複合)・(\d{4})】(.*)$/);
    if (!m) { errors.push(`content/themes/${t.slug}.md: 「${x.name}」は「：【文化・1990】説明」の形で書いてください。`); return { ...x, type: '文化', year: '' }; }
    return { ...x, type: m[1], year: m[2], desc: m[3] };
  };
  const num = { 文化: 0, 自然: 0, 複合: 0 };
  const shown = data.regions.map(r => ({ r, list: r.countries.filter(([s]) => t.bySlug.has(s)) })).filter(x => x.list.length);
  const regions = shown.map(({ r, list }) => {
    let sum = 0;
    const items = list.map(([s, n, f]) => {
      const c = countries.get(s); const raw = t.bySlug.get(s); const items = raw.map(parse);
      sum += items.length; for (const x of items) num[x.type]++;
      const sec = c.sections.findIndex(x => x.heading === t.anchor);
      const cards = items.map(x => `<li data-item="${esc(`${x.name} ${x.en} ${x.desc}`)}"><p class="wh-tag"><span class="wh-${WH_TYPES[x.type]}">${x.type}遺産</span>${x.year}年</p><b>${inline(x.name)}</b><i class="en">${inline(x.en)}</i><span class="d">${inline(x.desc)}</span></li>`).join('');
      return `<li><details class="wh" id="${s}" data-name="${esc([n, c.meta.name_en || '', ...items.flatMap(x => [x.name, x.en, x.desc])].join(' '))}" data-country="${esc(`${n} ${c.meta.name_en || ''}`)}">
<summary><span class="f">${f}</span><span class="n">${esc(n)}${c.meta.name_en ? `<small class="en">${esc(c.meta.name_en)}</small>` : ''}</span><span class="num">${items.length}件</span></summary>
<ul class="wh-list">${cards}</ul>${raw.notes.map(n => `<p class="note">${inline(n)}</p>`).join('')}
<p class="more"><a href="../../countries/${s}/${sec >= 0 ? '#s' + sec : ''}">${f} ${esc(n)}の旅行ガイドを見る →</a></p></details></li>`;
    }).join('\n');
    const none = r.countries.filter(([s]) => countries.has(s) && !t.bySlug.has(s)).map(([, n]) => n);
    return `<section class="region" id="${r.id}"><h2>${r.icon} ${esc(r.name)} <span class="cnt">${list.length}の国と地域・${sum}件</span></h2><ul class="wh-countries">${items}</ul>${none.length ? `<p class="small">登録なし：${none.map(esc).join('、')}</p>` : ''}</section>`;
  }).join('\n');
  const total = num['文化'] + num['自然'] + num['複合'];
  const body = `
<nav class="crumbs"><a href="../../">トップ</a> › テーマ別 › ${esc(t.name)}</nav>
<div class="intro theme"><h1>${t.icon} ${esc(t.meta.title || t.name)}</h1><p>${inline(t.meta.lead || '')}</p><p class="small-w">${t.bySlug.size} の国と地域 ／ のべ ${total} 件（文化遺産 ${num['文化']}・自然遺産 ${num['自然']}・複合遺産 ${num['複合']}）。2026年の新規登録まで反映しています。複数の国で共同登録された遺産は、それぞれの国に載せています。年は、その国での登録年です。</p><p class="intro-links"><a class="intro-link" href="https://whc.unesco.org/en/list/" target="_blank" rel="noopener">🔗 ユネスコ公式 世界遺産リスト（英語）</a><a class="intro-link" href="https://pamon.sekaken.jp" target="_blank" rel="noopener">🔗 世界遺産ナビ pamon（日本語）</a></p></div>
<div class="search"><input type="search" id="q" placeholder="${esc(t.ph)}" aria-label="${esc(t.ph)}"></div>
<nav class="regions-nav">${shown.map(({ r }) => `<a href="#${r.id}">${r.icon} ${esc(r.name)}</a>`).join('')}</nav>
<p class="wh-tools"><button type="button" id="wh-open">すべて開く</button><button type="button" id="wh-close">すべて閉じる</button></p>
${regions}`;
  return page({ title: `${t.name}｜${SITE_NAME}`, base: '../../', body, desc: `${t.name}：${t.sub}。${t.meta.lead || ''}`.slice(0, 120) });
}

// ---------- トップページ ----------
function indexPage() {
  const total = data.regions.reduce((a, r) => a + r.countries.length, 0);
  const regionNav = data.regions.map(r => `<a href="#${r.id}">${r.icon} ${esc(r.name)}</a>`).join('');
  const regions = data.regions.map(r => {
    const items = r.countries.map(([s, n, f]) => countries.has(s)
      ? `<li><a href="countries/${s}/" data-name="${esc(n)} ${esc(countries.get(s).meta.name_en || '')} ${esc(countries.get(s).meta['首都'] || '')}"><span class="f">${f}</span><span class="n">${esc(n)}${countries.get(s).meta.name_en ? `<small class="en">${esc(countries.get(s).meta.name_en)}</small>` : ''}<small>${esc(countries.get(s).meta['首都'] || '')}</small></span></a></li>`
      : `<li><span class="card soon" data-name="${esc(n)}"><span class="f">${f}</span><span class="n">${esc(n)}<small>準備中</small></span></span></li>`).join('');
    return `<section class="region" id="${r.id}"><h2>${r.icon} ${esc(r.name)} <span class="cnt">${r.countries.length}</span></h2><ul class="countries">${items}</ul></section>`;
  }).join('\n');
  const body = `
<div class="intro">
<h1>世界の国々 旅行ガイド</h1>
<p>「世界史を知ろう」近現代に登場する国々を中心に、${total} の国と地域について、観光スポット・通貨・宗教・ビザ・マナーなど、旅行の前に知っておきたい情報をまとめています。</p>
</div>
<div class="search"><input type="search" id="q" placeholder="国名・首都で探す（例：タイ、パリ）" aria-label="国名で探す"></div>
${countries.size && countries.size < total ? `<section class="ready"><h2>✅ 公開中の国</h2><div class="chips">${[...countries].map(([s, c]) => `<a href="countries/${s}/">${c.flag} ${esc(c.name)}</a>`).join('')}</div></section>` : ''}
${themes.length ? `<section class="themes"><h2>🗂️ テーマ別</h2><div class="theme-btns">${themes.map(t => `<a class="theme-btn" href="themes/${t.slug}/"><span class="ic">${t.icon}</span><span><b>${esc(t.name)}</b><small>${esc(t.sub)}</small></span></a>`).join('')}</div></section>` : ''}
<nav class="regions-nav">${regionNav}</nav>
${regions}
${countries.size < total ? `<p class="small">公開済み ${countries.size} か国 ／ 全 ${total} か国・地域</p>` : ''}`;
  return page({ title: `${SITE_NAME}｜世界の国々の旅行ガイド`, base: '', body });
}

// ---------- 書き出し ----------
const themeHtml = themes.map(t => [t.slug, (t.page || themePage)(t)]);
if (errors.length) { console.error('次の問題を直してください:\n- ' + errors.join('\n- ')); process.exit(1); }
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'assets'), { recursive: true });
for (const f of fs.readdirSync(path.join(ROOT, 'site/assets'))) fs.copyFileSync(path.join(ROOT, 'site/assets', f), path.join(OUT, 'assets', f));
fs.writeFileSync(path.join(OUT, 'index.html'), indexPage());
for (const [slug, c] of countries) {
  const dir = path.join(OUT, 'countries', slug); fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), countryPage(slug, c));
}
for (const [slug, html] of themeHtml) {
  const dir = path.join(OUT, 'themes', slug); fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), html);
}
fs.writeFileSync(path.join(OUT, '.nojekyll'), '');
console.log(`完成: ${countries.size} か国のページを書き出しました。`);
