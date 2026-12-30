// Bt 个人主页 + GitHub 热门雷达（实时版）
// /radar 与 /api/radar 在请求时抓取 GitHub Trending（本周），边缘缓存 30 分钟；
// 抓取失败时回退到下面的静态快照，保证页面永远可用。
const SNAPSHOT = {
  source: 'git-homed.org/weekly',
  updated: '2026-12-30',
  repos: [
    { rank: 1, repo: 'stablyai/orca', lang: 'TypeScript', stars: 224709, weekly: 18635, cat: 'Agent编排', desc: '用自己订阅跑一队 AI bot（Claude Code/Grok/Codex），桌面、手机、远程都能管' },
    { rank: 2, repo: 'ccch1mneyyy/dsh-Go', lang: 'Dart', stars: 85421, weekly: 15216, cat: '手机遥控', desc: '把 DeepSeek、Claude Code、Codex 等 Agent 装进口袋，手机本机运行也能遥控电脑' },
    { rank: 3, repo: 'Ray-lea/Argus', lang: 'Rust', stars: 44607, weekly: 10896, cat: '系统工具', desc: '现代化的 Windows 任务管理器，快、准、好看' },
    { rank: 4, repo: 'nextlevelbuilder/ui-ux-pro-max-skill', lang: 'Python', stars: 176203, weekly: 8920, cat: '设计技能', desc: '给 AI 的 UI/UX 设计智能技能，让 AI 做出专业级界面' },
    { rank: 5, repo: 'BaaRai/ARTEX', lang: 'Go', stars: 58953, weekly: 8766, cat: '安全', desc: 'AI 自主渗透测试（仅授权安全测试场景）' },
    { rank: 6, repo: 'kalil0321/reverse-api-engineer', lang: 'Python', stars: 15689, weekly: 8120, cat: '逆向API', desc: '把任意网站逆向成类型化 API 客户端，配合编码 Agent 使用' },
    { rank: 7, repo: 'Thysrael/Horizon', lang: 'Python', stars: 24336, weekly: 7285, cat: '新闻雷达', desc: '个人 AI 新闻雷达，少噪音、多信号' },
    { rank: 8, repo: 'BitterSecurity/Decepticon', lang: 'Python', stars: 31195, weekly: 7201, cat: '安全', desc: '红队自主 Agent（仅授权安全测试场景）' },
    { rank: 9, repo: 'NVIDIA/NOCA', lang: 'Python', stars: 14763, weekly: 7007, cat: '电脑操作', desc: 'NVIDIA 电脑操作 Agent，能操作桌面、浏览器和终端' },
    { rank: 10, repo: 'Panniantong/Agent-Reach', lang: 'Python', stars: 130951, weekly: 6938, cat: '信息获取', desc: '让 Agent 读 Twitter/Reddit/YouTube/GitHub/B站/小红书，一个 CLI 零 API 费' },
  ],
};

const CAT_RULES = [
  [/agent|bot|claude|codex|cursor/i, 'AI Agent'],
  [/skill/i, 'AI 技能'],
  [/security|pentest|red team|hack/i, '安全'],
  [/news|radar|feed/i, '信息获取'],
  [/ui|ux|design|image|video|art|gallery/i, '设计创作'],
  [/api|cli|sdk|developer|code/i, '开发工具'],
  [/document|pdf|markdown|ocr/i, '文档处理'],
  [/home|iot|echo/i, '智能家居'],
];

function guessCat(repo, desc) {
  const known = SNAPSHOT.repos.find(r => r.repo.toLowerCase() === repo.toLowerCase());
  if (known) return known.cat;
  const text = repo + ' ' + desc;
  for (const [re, cat] of CAT_RULES) if (re.test(text)) return cat;
  return '开源项目';
}

function decodeHtml(s) {
  return s
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ').trim();
}

export function parseTrending(html) {
  const chunks = html.split(/<article[^>]*class="[^"]*Box-row[^"]*"[^>]*>/).slice(1);
  const repos = [];
  for (const chunk of chunks) {
    const href = chunk.match(/<h2[^>]*>[\s\S]*?href="\/([^"/]+\/[^"/]+)"/);
    if (!href) continue;
    const repo = href[1];
    const descM = chunk.match(/<p[^>]*class="[^"]*col-9[^"]*"[^>]*>([\s\S]*?)<\/p>/);
    let desc = descM ? decodeHtml(descM[1]) : '';
    const known = SNAPSHOT.repos.find(r => r.repo.toLowerCase() === repo.toLowerCase());
    if (known) desc = known.desc;
    const langM = chunk.match(/itemprop="programmingLanguage">([^<]+)</);
    const starsM = chunk.match(/\/stargazers"[^>]*>[\s\S]*?([\d,]+)\s*<\/a>/);
    const weeklyM = chunk.match(/([\d,]+)\s+stars?\s+this\s+week/i);
    repos.push({
      rank: repos.length + 1,
      repo,
      lang: langM ? langM[1].trim() : '—',
      stars: starsM ? Number(starsM[1].replace(/,/g, '')) : 0,
      weekly: weeklyM ? Number(weeklyM[1].replace(/,/g, '')) : 0,
      cat: guessCat(repo, desc),
      desc: desc || '暂无简介',
    });
    if (repos.length >= 10) break;
  }
  return repos;
}

function buildInsights(repos) {
  const totalWeekly = repos.reduce((s, r) => s + r.weekly, 0);
  const langs = {};
  repos.forEach(r => { if (r.lang !== '—') langs[r.lang] = (langs[r.lang] || 0) + 1; });
  const topLang = Object.entries(langs).sort((a, b) => b[1] - a[1])[0];
  const fresh = repos.filter(r => !SNAPSHOT.repos.some(s => s.repo.toLowerCase() === r.repo.toLowerCase())).length;
  return [
    { title: '本周榜首', text: repos[0] ? repos[0].repo + ' 本周新增 ' + repos[0].weekly.toLocaleString('en-US') + ' stars，领跑本周热门。' : '暂无数据' },
    { title: '热度总量', text: 'Top10 本周合计新增 ' + totalWeekly.toLocaleString('en-US') + ' stars。' },
    { title: '语言分布', text: topLang ? '上榜项目里 ' + topLang[0] + ' 最多（' + topLang[1] + ' 个），其余语言分布见卡片标签。' : '语言信息暂缺。' },
    { title: '新面孔', text: '与上一期快照相比，本期有 ' + fresh + ' 个新上榜项目。' },
  ];
}

async function getRadar() {
  const cacheKey = new Request('https://cache.bt.local/api/radar-v1');
  const cache = typeof caches !== 'undefined' ? caches.default : null;
  if (cache) {
    const hit = await cache.match(cacheKey);
    if (hit) return hit.json();
  }
  let data = null;
  try {
    const resp = await fetch('https://github.com/trending?since=weekly', {
      headers: {
        'user-agent': 'Mozilla/5.0 (compatible; BtRadar/1.0; +https://home.ginb3989.workers.dev/radar)',
        'accept-language': 'zh-CN,zh;q=0.9,en;q=0.8',
      },
      cf: { cacheTtl: 1800, cacheEverything: true },
    });
    if (resp.ok) {
      const repos = parseTrending(await resp.text());
      if (repos.length >= 5) {
        data = {
          source: 'github.com/trending?since=weekly',
          live: true,
          updated: new Date().toISOString(),
          note: '实时抓取 GitHub Trending 本周榜，边缘缓存 30 分钟',
          insights: buildInsights(repos),
          repos,
        };
      }
    }
  } catch (e) { /* fall through to snapshot */ }
  if (!data) {
    data = {
      source: SNAPSHOT.source,
      live: false,
      updated: SNAPSHOT.updated,
      note: '实时抓取暂时不可用，显示 ' + SNAPSHOT.updated + ' 快照',
      insights: buildInsights(SNAPSHOT.repos),
      repos: SNAPSHOT.repos,
    };
  }
  if (cache && data.live) {
    await cache.put(cacheKey, new Response(JSON.stringify(data), {
      headers: { 'content-type': 'application/json', 'cache-control': 's-maxage=1800' },
    }));
  }
  return data;
}

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const homeHtml = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Bt 的个人主页</title>
<meta name="description" content="Bt 的个人主页 · 实时热门软件雷达">
<style>
  :root { color-scheme: light dark; }
  * { box-sizing: border-box; margin: 0; }
  body {
    font-family: -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif;
    min-height: 100vh; display: grid; place-items: center; padding: 24px;
    background: linear-gradient(160deg, #0f2027, #203a43, #2c5364);
    color: #f5f7fa;
  }
  main { max-width: 560px; width: 100%; text-align: center; }
  .avatar {
    width: 96px; height: 96px; margin: 0 auto 20px; border-radius: 50%;
    display: grid; place-items: center; font-size: 40px; font-weight: 700;
    background: linear-gradient(135deg, #f6d365, #fda085); color: #203a43;
  }
  h1 { font-size: 36px; letter-spacing: 1px; }
  .tagline { margin-top: 10px; opacity: .85; line-height: 1.7; }
  .cards { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-top: 32px; }
  .card {
    background: rgba(255,255,255,.08); border: 1px solid rgba(255,255,255,.14);
    border-radius: 16px; padding: 18px 14px; backdrop-filter: blur(6px);
  }
  .card .label { font-size: 13px; opacity: .7; }
  .card .value { font-size: 22px; font-weight: 600; margin-top: 6px; }
  .hotbox { margin-top: 14px; text-align: left; background: rgba(255,255,255,.08); border: 1px solid rgba(255,255,255,.14); border-radius: 16px; padding: 18px; backdrop-filter: blur(6px); }
  .hotbox h2 { font-size: 16px; margin-bottom: 12px; }
  .hotbox h2 span { font-size: 12px; font-weight: 400; opacity: .65; margin-left: 8px; }
  .hotrow { display: flex; justify-content: space-between; gap: 12px; padding: 8px 0; border-top: 1px solid rgba(255,255,255,.1); font-size: 15px; }
  .hotrow:first-of-type { border-top: none; }
  .hotrow a { color: #fff; text-decoration: none; font-weight: 600; word-break: break-all; }
  .hotrow .wk { color: #7ee2a8; white-space: nowrap; }
  .links { margin-top: 28px; display: flex; gap: 12px; justify-content: center; flex-wrap: wrap; }
  .links a {
    color: #fff; text-decoration: none; padding: 10px 22px; border-radius: 999px;
    border: 1px solid rgba(255,255,255,.35); transition: background .2s;
  }
  .links a:hover { background: rgba(255,255,255,.15); }
  .links a.hot { background: linear-gradient(135deg,#f6d365,#fda085); color:#203a43; font-weight:700; border:none; }
  footer { margin-top: 40px; font-size: 13px; opacity: .55; }
</style>
</head>
<body>
<main>
  <div class="avatar">Bt</div>
  <h1>你好，我是 Bt</h1>
  <p class="tagline">对科技和市场保持好奇。<br>这里是我的小站，慢慢添东西。</p>
  <div class="cards">
    <div class="card"><div class="label">BTC / USDT</div><div class="value" id="btc">加载中…</div></div>
    <div class="card"><div class="label">北京时间</div><div class="value" id="clock">--:--:--</div></div>
  </div>
  <section class="hotbox">
    <h2>📡 本周热门软件 Top3<span id="hot-updated">加载中…</span></h2>
    <div id="hot-list"><p style="opacity:.7;font-size:14px">正在抓取 GitHub Trending…</p></div>
  </section>
  <div class="links">
    <a class="hot" href="/radar">📡 热门软件雷达</a>
    <a href="https://github.com" target="_blank" rel="noopener">GitHub</a>
    <a href="/api/hello">API 接口</a>
  </div>
  <footer>Powered by Cloudflare Workers · 免费托管</footer>
</main>
<script>
  const clock = document.getElementById('clock');
  const tick = () => clock.textContent = new Date().toLocaleTimeString('zh-CN', { timeZone: 'Asia/Shanghai', hour12: false });
  tick(); setInterval(tick, 1000);
  fetch('https://api.binance.com/api/v3/ticker/price?symbol=BTCUSDT')
    .then(r => r.json())
    .then(d => document.getElementById('btc').textContent = '$' + Number(d.price).toLocaleString('en-US', { maximumFractionDigits: 0 }))
    .catch(() => document.getElementById('btc').textContent = '暂不可用');
  const escH = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  fetch('/api/radar').then(r => r.json()).then(d => {
    document.getElementById('hot-updated').textContent = d.live ? '实时更新' : '快照数据';
    document.getElementById('hot-list').innerHTML = d.repos.slice(0, 3).map(r =>
      '<div class="hotrow"><a href="https://github.com/' + escH(r.repo) + '" target="_blank" rel="noopener">' +
      r.rank + '. ' + escH(r.repo) + '</a><span class="wk">本周 +' + r.weekly.toLocaleString('en-US') + ' ★</span></div>'
    ).join('');
  }).catch(() => {
    document.getElementById('hot-list').innerHTML = '<p style="opacity:.7;font-size:14px">热门榜暂时加载失败，点下方雷达页看看。</p>';
  });
</script>
</body>
</html>`;

function radarHtml(data) {
  const updatedText = data.live
    ? '更新于 ' + new Date(data.updated).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai', hour12: false }) + '（实时抓取，缓存 30 分钟）'
    : '快照数据（' + esc(data.updated) + '），实时抓取暂时不可用';
  const insightsHtml = data.insights.map(i =>
    '<div class="ins"><b>' + esc(i.title) + '</b><p>' + esc(i.text) + '</p></div>').join('');
  const dataJson = JSON.stringify(data).replace(/</g, '\\u003c');
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>热门软件雷达 · Bt 的小站</title>
<meta name="description" content="实时更新的 GitHub 本周热门软件 Top10">
<style>
  *{box-sizing:border-box;margin:0}
  body{font-family:-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;background:radial-gradient(1000px 500px at 80% -10%,#1d3a5f,transparent),linear-gradient(160deg,#0a0f1e,#101a2e 55%,#0d1526);color:#eef2f8;min-height:100vh;padding:28px 16px 60px}
  .wrap{max-width:880px;margin:0 auto}
  a{color:#8ec5ff;text-decoration:none}
  .back{font-size:14px;opacity:.8}
  h1{font-size:34px;margin:14px 0 6px;letter-spacing:1px}
  .sub{opacity:.75;line-height:1.7;font-size:14px}
  .live{display:inline-block;width:8px;height:8px;border-radius:50%;background:#7ee2a8;margin-right:6px;box-shadow:0 0 10px #7ee2a8}
  .insights{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px;margin:24px 0}
  .ins{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);border-radius:16px;padding:16px}
  .ins b{display:block;margin-bottom:6px;color:#ffd98a}
  .ins p{font-size:14px;line-height:1.65;opacity:.88}
  .bar{display:flex;gap:10px;flex-wrap:wrap;margin:18px 0}
  input,select{background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.2);color:#fff;border-radius:999px;padding:10px 16px;font-size:15px;outline:none}
  input{flex:1;min-width:180px}
  select option{color:#111}
  .cats{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:18px}
  .chip{padding:7px 14px;border-radius:999px;border:1px solid rgba(255,255,255,.25);background:transparent;color:#dbe7f5;cursor:pointer;font-size:14px}
  .chip.on{background:linear-gradient(135deg,#f6d365,#fda085);color:#203a43;font-weight:700;border:none}
  .card{display:flex;gap:14px;background:rgba(255,255,255,.055);border:1px solid rgba(255,255,255,.11);border-radius:18px;padding:18px;margin-bottom:12px;align-items:flex-start}
  .rank{font-size:26px;font-weight:800;min-width:44px;text-align:center;color:#ffd98a}
  .rank.top{color:#ffb35c;text-shadow:0 0 18px rgba(255,160,60,.55)}
  .body{flex:1;min-width:0}
  .repo{font-size:18px;font-weight:700;word-break:break-all}
  .desc{margin:6px 0 10px;line-height:1.65;opacity:.9;font-size:15px}
  .meta{display:flex;gap:8px;flex-wrap:wrap;font-size:13px}
  .tag{background:rgba(142,197,255,.15);border:1px solid rgba(142,197,255,.35);padding:3px 10px;border-radius:999px}
  .num{opacity:.85;padding:3px 0}
  .num b{color:#7ee2a8}
  .fav{background:none;border:none;font-size:22px;cursor:pointer;color:#5b6b82;padding:2px}
  .fav.on{color:#ffd166}
  .btn{background:linear-gradient(135deg,#f6d365,#fda085);color:#203a43;font-weight:700;border:none;border-radius:999px;padding:11px 22px;font-size:15px;cursor:pointer}
  .empty{text-align:center;opacity:.6;padding:40px 0}
  footer{margin-top:34px;font-size:13px;opacity:.55;line-height:1.8;text-align:center}
</style>
</head>
<body>
<div class="wrap">
  <a class="back" href="/">← 回主页</a>
  <h1>📡 热门软件雷达</h1>
  <p class="sub">${data.live ? '<span class="live"></span>' : ''}GitHub 本周热门 Top10 · 数据来源 ${esc(data.source)} · ${updatedText}</p>
  <section class="insights">${insightsHtml}</section>
  <div class="bar">
    <input id="q" type="search" placeholder="搜索仓库、描述、语言…">
    <select id="sort">
      <option value="rank">按热门排名排序</option>
      <option value="weekly">按本周新增排序</option>
      <option value="stars">按总 stars 排序</option>
    </select>
    <button class="btn" id="copy">复制本周简报</button>
    <button class="btn" id="refresh">↻ 刷新数据</button>
  </div>
  <div class="cats" id="cats"></div>
  <main id="list"></main>
  <footer>按 GitHub Trending 本周新增 stars 排名，每次打开自动更新（边缘缓存 30 分钟）<br>安全类项目仅作信息展示，请在授权场景下使用 · 接口：<a href="/api/radar">/api/radar</a></footer>
</div>
<script>
const DATA = ${dataJson};
const fmt = n => n.toLocaleString('en-US');
const escH = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
let favs = new Set(JSON.parse(localStorage.getItem('radar-favs') || '[]'));
let cat = '全部';
const cats = ['全部', '★ 我的收藏'].concat([...new Set(DATA.repos.map(r => r.cat))]);
function renderCats(){
  document.getElementById('cats').innerHTML = cats.map(c =>
    '<button class="chip' + (c === cat ? ' on' : '') + '" data-cat="' + escH(c) + '">' + escH(c) + '</button>').join('');
  document.querySelectorAll('.chip').forEach(el => el.onclick = () => { cat = el.dataset.cat; renderCats(); render(); });
}
function render(){
  const q = document.getElementById('q').value.trim().toLowerCase();
  const sort = document.getElementById('sort').value;
  let rows = DATA.repos.filter(r =>
    (cat === '全部' || (cat === '★ 我的收藏' ? favs.has(r.repo) : r.cat === cat)) &&
    (!q || (r.repo + ' ' + r.desc + ' ' + r.lang + ' ' + r.cat).toLowerCase().includes(q)));
  rows.sort((a, b) => sort === 'rank' ? a.rank - b.rank : b[sort] - a[sort]);
  document.getElementById('list').innerHTML = rows.length ? rows.map(r =>
    '<article class="card"><div class="rank' + (r.rank <= 3 ? ' top' : '') + '">' + r.rank + '</div>' +
    '<div class="body"><a class="repo" href="https://github.com/' + escH(r.repo) + '" target="_blank" rel="noopener">' + escH(r.repo) + '</a>' +
    '<p class="desc">' + escH(r.desc) + '</p><div class="meta">' +
    '<span class="tag">' + escH(r.cat) + '</span><span class="tag">' + escH(r.lang) + '</span>' +
    '<span class="num">★ ' + fmt(r.stars) + '</span><span class="num">本周 <b>+' + fmt(r.weekly) + '</b></span>' +
    '</div></div>' +
    '<button class="fav' + (favs.has(r.repo) ? ' on' : '') + '" data-repo="' + escH(r.repo) + '" title="收藏">' + (favs.has(r.repo) ? '★' : '☆') + '</button></article>'
  ).join('') : '<p class="empty">没有匹配的项目，换个关键词试试</p>';
  document.querySelectorAll('.fav').forEach(el => el.onclick = () => {
    const repo = el.dataset.repo;
    favs.has(repo) ? favs.delete(repo) : favs.add(repo);
    localStorage.setItem('radar-favs', JSON.stringify([...favs]));
    render();
  });
}
document.getElementById('q').oninput = render;
document.getElementById('sort').onchange = render;
document.getElementById('refresh').onclick = () => location.reload();
document.getElementById('copy').onclick = async e => {
  const lines = ['📡 GitHub 本周热门 Top10（' + (DATA.live ? '实时' : '快照') + '，来源 ' + DATA.source + '）', ''];
  DATA.repos.forEach(r => lines.push(r.rank + '. ' + r.repo + '（' + r.cat + '）本周 +' + fmt(r.weekly) + ' ★ — ' + r.desc));
  try { await navigator.clipboard.writeText(lines.join('\\n')); e.target.textContent = '已复制 ✓'; }
  catch { e.target.textContent = '复制失败'; }
  setTimeout(() => e.target.textContent = '复制本周简报', 2000);
};
renderCats(); render();
</script>
</body>
</html>`;
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === '/api/hello') {
      return Response.json({ message: '你好，我是 Bt', time: new Date().toISOString() });
    }
    if (url.pathname === '/api/radar') {
      const data = await getRadar();
      return Response.json(data, {
        headers: { 'access-control-allow-origin': '*', 'cache-control': 'public, max-age=300' },
      });
    }
    if (url.pathname === '/radar') {
      const data = await getRadar();
      return new Response(radarHtml(data), { headers: { 'content-type': 'text/html; charset=utf-8' } });
    }
    return new Response(homeHtml, { headers: { 'content-type': 'text/html; charset=utf-8' } });
  },
};
