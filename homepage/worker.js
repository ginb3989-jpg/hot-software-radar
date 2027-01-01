// Bt 个人主页 v12：v11 + Workers AI 协作接口 /api/ai（GLM-4.7-Flash，免费额度，2027-01-02）
// v11：v10 + 办公类工具导航（做PPT）/ 搜索别名 / 精选池扩充（2027-01-02 内容运营学习）
// v10：参考热门科技/AI 网站系统改进——按任务找工具、每日简报/RSS回访、Hub-Spoke长尾指南、结构化数据与精简sitemap；保留 v8 极简高级视觉
// 学习笔记见 ~/workspace/learning/热门网站学习与v10改进-2027-01-02.md
// 学习依据见 ~/workspace/learning/网站搭建学习-2026-12-31.md
// 保留 v1 路由与数据逻辑：/ 、/radar、/api/radar、/api/hello；
// 新增 /robots.txt、/sitemap.xml、/favicon.svg 与真 404。
// /radar 与 /api/radar 在请求时抓取 GitHub Trending（本周），边缘缓存 30 分钟；
// 抓取失败时回退到静态快照，保证页面永远可用。
const SITE = 'https://home.ginb3989.workers.dev';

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
  const cacheKey = new Request('https://cache.bt.local/api/radar-v2');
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

/* ---------- 安全与缓存响应头 ---------- */
// CSP 用每请求 nonce 授权内联 script/style，避免 'unsafe-inline'；
// connect-src 只放行本站 API 与 BTC 行情接口。
function securityHeaders(nonce) {
  return {
    'content-security-policy':
      "default-src 'self'; " +
      "script-src 'nonce-" + nonce + "'; " +
      "style-src 'nonce-" + nonce + "'; " +
      "img-src 'self' data:; " +
      "connect-src 'self' https://api.binance.com; " +
      "base-uri 'self'; form-action 'self'; frame-ancestors 'none'; object-src 'none'",
    'strict-transport-security': 'max-age=31536000; includeSubDomains',
    'x-content-type-options': 'nosniff',
    'x-frame-options': 'DENY',
    'referrer-policy': 'strict-origin-when-cross-origin',
    'permissions-policy': 'camera=(), microphone=(), geolocation=(), payment=()',
  };
}

const HTML_CACHE = 'public, max-age=60, s-maxage=300, stale-while-revalidate=3600';

function htmlResponse(body, nonce, status = 200) {
  return new Response(body, {
    status,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': status === 200 ? HTML_CACHE : 'no-store',
      ...securityHeaders(nonce),
    },
  });
}

function jsonResponse(data, cacheControl, extra = {}) {
  return Response.json(data, {
    headers: { 'cache-control': cacheControl, ...extra },
  });
}

/* ---------- 共享样式（深色高对比、系统字体、零外部依赖） ---------- */
const baseCss = `
:root{
  color-scheme:dark;
  --bg:#0a0e14; --surface:transparent;
  --surface2:rgba(255,255,255,.04); --border:rgba(255,255,255,.09);
  --text:#ece7dd; --muted:#9aa3ad; --faint:#6e7680;
  --gold:#c9a86a; --gold2:#c9a86a; --ink:#0a0e14;
  --link:#ece7dd; --green:#8fae94; --radius:2px;
}
*{box-sizing:border-box;margin:0}
html{scroll-behavior:smooth;scroll-padding-top:84px}
body{
  font-family:-apple-system,BlinkMacSystemFont,"PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif;
  background:var(--bg);
  color:var(--text);line-height:1.75;min-height:100vh;font-weight:400;
  -webkit-font-smoothing:antialiased;overflow-x:hidden;
}
a{color:var(--link);text-decoration-color:rgba(201,168,106,.5);text-underline-offset:4px}
a:hover{color:var(--gold)}
:focus-visible{outline:1px solid var(--gold);outline-offset:4px}
.skip{position:absolute;left:16px;top:-64px;z-index:50;background:var(--gold);color:var(--ink);
  font-weight:600;padding:12px 20px;transition:top .2s}
.skip:focus{top:0;color:var(--ink)}
.wrap{max-width:880px;margin:0 auto;padding:0 24px}
header.site{position:sticky;top:0;z-index:40;background:rgba(10,14,20,.92);
  border-bottom:1px solid var(--border)}
.nav{display:flex;align-items:center;gap:4px;flex-wrap:wrap;padding:14px 0}
.brand{display:flex;align-items:center;gap:12px;color:var(--text);text-decoration:none;
  font-weight:600;font-size:16px;letter-spacing:.06em;margin-right:auto;min-height:44px}
.brand .mark{width:30px;height:30px;border:1px solid var(--gold);display:grid;place-items:center;flex:none;
  color:var(--gold);font-size:12px;letter-spacing:.08em}
.nav a.item{color:var(--muted);text-decoration:none;padding:10px 12px;font-size:14px;letter-spacing:.04em;
  min-height:44px;display:inline-flex;align-items:center;transition:color .2s}
.nav a.item:hover{color:var(--text)}
.nav a.item[aria-current="page"]{color:var(--gold)}
@media (max-width:640px){.nav{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;padding:8px 0}
.nav::-webkit-scrollbar{display:none}.brand{margin-right:4px;flex:none;white-space:nowrap}
.nav a.item{white-space:nowrap;padding:10px 9px}}
footer.site{border-top:1px solid var(--border);margin-top:96px;padding:32px 0 48px;color:var(--faint);font-size:13px;letter-spacing:.03em}
footer.site .wrap{display:flex;gap:12px 28px;flex-wrap:wrap;justify-content:space-between}
footer.site a{color:var(--muted);text-decoration:none}
footer.site a:hover{color:var(--gold)}
.btn{display:inline-flex;align-items:center;gap:8px;min-height:48px;padding:12px 26px;border-radius:2px;
  text-decoration:none;font-weight:500;letter-spacing:.05em;border:1px solid var(--border);color:var(--text);
  background:transparent;transition:border-color .2s,color .2s;cursor:pointer;font-size:15px;font-family:inherit}
.btn:hover{border-color:var(--gold);color:var(--gold)}
.btn.primary{background:var(--gold);color:var(--ink);border-color:var(--gold)}
.btn.primary:hover{color:var(--ink);opacity:.88}
.btn svg{flex:none}
.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;
  clip:rect(0 0 0 0);white-space:nowrap;border:0}
@media (prefers-reduced-motion:reduce){
  html{scroll-behavior:auto}
  *,*::before,*::after{animation-duration:.01ms!important;animation-iteration-count:1!important;
    transition-duration:.01ms!important}
}
`;

const iconRadar = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="2" fill="currentColor" stroke="none"/><path d="M7.5 7.5a6.4 6.4 0 0 0 0 9M16.5 7.5a6.4 6.4 0 0 1 0 9M4.9 4.9a10 10 0 0 0 0 14.2M19.1 4.9a10 10 0 0 1 0 14.2"/></svg>';
const iconCode = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m8 7-5 5 5 5M16 7l5 5-5 5"/></svg>';
const iconChart = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/></svg>';
const iconClock = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
const iconArrow = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

function headMeta({ title, description, path }) {
  const url = SITE + path;
  return `
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${url}">
<meta name="theme-color" content="#0a0e14">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Bt 的小站">
<meta property="og:locale" content="zh_CN">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="' + SITE + '/og.svg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Bt 的小站：雷达、AI 与 AI 提示词">
<link rel="alternate" type="application/rss+xml" title="Bt 的小站 · 每日简报" href="/feed.xml">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="' + SITE + '/og.svg">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">`;
}

function siteHeader(current) {
  const item = (href, label, key) =>
    '<a class="item" href="' + href + '"' + (current === key ? ' aria-current="page"' : '') + '>' + label + '</a>';
  return `
<header class="site"><div class="wrap"><nav class="nav" aria-label="主导航">
  <a class="brand" href="/" aria-label="Bt 的小站，回到主页"><span class="mark" aria-hidden="true">Bt</span>Bt 的小站</a>
  ${item('/radar', '雷达', 'radar')}
  ${item('/prompt', 'AI提示词', 'prompt')}
  ${item('/lab', '实验室', 'lab')}
  ${item('/ai', 'AI', 'ai')}
  ${item('/daily', '每日', 'daily')}
  <a class="item" href="https://github.com/ginb3989-jpg" target="_blank" rel="noopener">GitHub</a>
</nav></div></header>`;
}

const siteFooter = `
<footer class="site"><div class="wrap">
  <span>Bt 的小站</span>
  <span><a href="/radar">雷达</a> · <a href="/prompt">AI提示词</a> · <a href="/lab">实验室</a> · <a href="/ai">AI</a> · <a href="/daily">每日简报</a> · <a href="/feed.xml">RSS</a> · <a href="/api/radar">API</a></span>
</div></footer>`;

/* ---------- 主页 ---------- */
function homeHtml(nonce) {
  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebSite', name: 'Bt 的小站', url: SITE + '/',
        description: 'AI 工具导航、热门软件雷达、AI 提示词与每日科技简报。',
        inLanguage: 'zh-CN' },
      { '@type': 'Person', name: 'Bt', url: SITE + '/',
        description: '对科技和市场保持好奇。',
        sameAs: ['https://github.com/ginb3989-jpg'] },
    ],
  }).replace(/</g, '\\u003c');
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>${headMeta({
    title: 'Bt 的小站 · AI工具导航、热门软件雷达与AI提示词',
    description: 'Bt 的小站：按任务找免费 AI 工具、看 GitHub 本周热门软件雷达、用 8 场景 AI 提示词拼装器，每天一份科技简报。',
    path: '/',
  })}
<script nonce="${nonce}" type="application/ld+json">${jsonLd}</script>
<style nonce="${nonce}">${baseCss}
.hero{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:56px;align-items:start;
  padding:112px 0 72px}
.eyebrow{color:var(--gold);font-weight:500;letter-spacing:.32em;font-size:12px;text-transform:uppercase}
h1{font-size:clamp(40px,6vw,64px);line-height:1.12;margin:22px 0 24px;font-weight:600;letter-spacing:.02em}
.lead{color:var(--muted);font-size:17px;max-width:32em;line-height:1.9}
.cta{display:flex;gap:12px;flex-wrap:wrap;margin-top:40px}
.panel{border-top:1px solid var(--gold);padding:24px 0 0}
.panel .avatar{display:none}
.panel ul{list-style:none;display:grid;gap:0;color:var(--faint);font-size:13px;letter-spacing:.03em}
.panel li{display:flex;justify-content:space-between;gap:16px;border-bottom:1px solid var(--border);padding:12px 0}
.panel li b{color:var(--text);font-weight:600;text-align:right;overflow-wrap:anywhere}
section.block{padding:64px 0 8px;border-top:1px solid var(--border)}
section.block h2{font-size:15px;font-weight:600;letter-spacing:.28em;color:var(--gold);margin-bottom:14px}
section.block .sub{color:var(--muted);margin-bottom:36px;max-width:40em;font-size:15px}
.live-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:40px}
.card{padding:4px 0}
.card .label{display:flex;align-items:center;gap:8px;color:var(--faint);font-size:12px;letter-spacing:.18em}
.card .value{font-size:30px;font-weight:500;margin-top:14px;min-height:44px;font-variant-numeric:tabular-nums;letter-spacing:.01em}
.card .note{color:var(--faint);font-size:13px;margin-top:6px;min-height:20px}
.hot-list{list-style:none;display:grid;gap:4px;margin-top:12px;min-height:132px}
.hot-list li{display:flex;justify-content:space-between;gap:12px;padding:9px 0;border-top:1px solid var(--border)}
.hot-list li:first-child{border-top:none}
.hot-list a{color:var(--text);text-decoration:none;font-weight:600;overflow-wrap:anywhere;min-height:24px}
.hot-list a:hover{color:var(--gold)}
.hot-list .wk{color:var(--green);white-space:nowrap;font-variant-numeric:tabular-nums}
.loading{color:var(--faint);font-size:15px}
.proj-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:40px 48px}
.proj{display:flex;flex-direction:column;gap:10px;border-top:1px solid var(--border);padding:24px 0 0}
.proj .ic{color:var(--gold);display:flex}
.proj h3{font-size:18px;font-weight:600;letter-spacing:.03em}
.proj p{color:var(--muted);font-size:15px;flex:1}
.proj .go{display:inline-flex;align-items:center;gap:6px;font-weight:500;text-decoration:none;min-height:44px;color:var(--gold);font-size:14px;letter-spacing:.05em}
.proj .go:hover{text-decoration:underline}
.about-box{color:var(--muted);font-size:17px;max-width:38em;line-height:2}
.about-box strong{color:var(--text)}
@media (max-width:820px){
  .hero{grid-template-columns:minmax(0,1fr);padding:44px 0 28px}
  .live-grid,.proj-grid{grid-template-columns:minmax(0,1fr)}
  .hot-list{min-height:0}
}
</style>
</head>
<body>
<a class="skip" href="#main">跳到主要内容</a>
${siteHeader('home')}
<main id="main" class="wrap">
  <div class="hero">
    <div>
      <p class="eyebrow">Personal Homepage</p>
      <h1>你好，我是 Bt</h1>
      <p class="lead">对科技和市场保持好奇。这里是我的小站：按任务找免费 AI 工具，实时追踪 GitHub 本周热门软件，用提示词拼装器做图做视频，每天一份科技简报。</p>
      <div class="cta">
        <a class="btn primary" href="/radar">${iconRadar}看热门软件雷达</a>
        <a class="btn" href="/daily">看今日简报</a>
        <a class="btn" href="https://github.com/ginb3989-jpg/hot-software-radar" target="_blank" rel="noopener">${iconCode}GitHub 仓库</a>
      </div>
    </div>
    <aside class="panel" aria-label="站点概览">
      <div class="avatar" aria-hidden="true">Bt</div>
      <ul>
        <li><span>站点</span><b>home.ginb3989.workers.dev</b></li>
        <li><span>托管</span><b>Cloudflare Workers · 免费</b></li>
        <li><span>雷达数据</span><b>GitHub Trending 本周榜</b></li>
        <li><span>小工具</span><b>/lab · 本地运行不上传</b></li>
        <li><span>每日更新</span><b>/daily · RSS 订阅</b></li>
        <li><span>开放接口</span><b>/api/radar · /api/hello</b></li>
      </ul>
    </aside>
  </div>

  <section class="block" id="live" aria-labelledby="live-h">
    <h2 id="live-h">实时信息</h2>
    <p class="sub">打开页面自动更新；某个数据源暂时不可用时，这里会如实标注，不会假装有数据。</p>
    <div class="live-grid">
      <article class="card">
        <p class="label">${iconChart}BTC / USDT</p>
        <p class="value" id="btc" aria-live="polite">加载中…</p>
        <p class="note" id="btc-note">正在获取实时价格</p>
      </article>
      <article class="card">
        <p class="label">${iconClock}北京时间</p>
        <p class="value" id="clock">--:--:--</p>
        <p class="note" id="date">Asia/Shanghai</p>
      </article>
      <article class="card">
        <p class="label">${iconRadar}本周热门软件 Top3</p>
        <ol class="hot-list" id="hot-list">
          <li class="loading">正在抓取 GitHub Trending…</li>
        </ol>
        <p class="note" id="hot-note">数据来源 /api/radar</p>
      </article>
    </div>
  </section>

  
  <section class="block" id="ai" aria-labelledby="ai-h">
    <h2 id="ai-h">科技 · AI</h2>
    <p class="sub">不玩小游戏了，这里只做科技和 AI：工具导航、每日精选、热门软件解读和学习日志。</p>
    <div class="live-grid">
      <article class="card"><p class="label">每日 AI 精选</p><p class="value" style="font-size:22px" id="ai-pick">—</p><p class="note" id="ai-pick-note">按日期轮换的静态精选</p></article>
      <article class="card"><p class="label">AI 工具导航</p><p class="value" style="font-size:22px"><a href="/ai">对话 · 编程 · 图像 · 视频 →</a></p><p class="note">常用工具一页直达，标注免费情况</p></article>
      <article class="card"><p class="label">AI 提示词</p><p class="value" style="font-size:22px"><a href="/prompt">8 个场景一键拼装 →</a></p><p class="note">人物设定 / 视频分镜 / AI音乐 / 短剧…</p></article>
    </div>
    <p class="sub" style="margin-top:40px">按任务找工具：
      <a href="/ai?task=写文案">写文案</a> ·
      <a href="/ai?task=写代码">写代码</a> ·
      <a href="/ai?task=做图">做图</a> ·
      <a href="/ai?task=做视频">做视频</a> ·
      <a href="/ai?task=做PPT">做PPT</a> ·
      <a href="/ai?task=查资料">查资料</a> ·
      <a href="/ai?task=做音乐">做音乐</a>
    </p>
    <p class="sub">长尾指南：
      <a href="/guide/ai-video-prompt">AI 视频运镜提示词怎么写</a> ·
      <a href="/guide/character-consistency">AI 角色一致性怎么做</a> ·
      <a href="/guide/free-ai-tools">不用绑卡的免费 AI 工具清单</a>
    </p>
    <p class="sub">最近更新：<a href="/daily">每日简报（今天）</a> · <a href="/feed.xml">RSS</a> · <a href="/radar">本周热门榜</a>。明天精选轮换新条目，雷达每 30 分钟刷新。</p>
  </section>

  <section class="block" id="about" aria-labelledby="about-h">
    <h2 id="about-h">关于</h2>
    <div class="about-box">
      <p>我是 <strong>Bt</strong>，对科技和市场保持好奇。这个小站目前做两件事：用<strong>热门软件雷达</strong>追踪开源社区每周在热什么，用一张小卡片盯着 <strong>BTC 行情</strong>。内容不多，但都是真实在跑的东西。</p>
    </div>
  </section>

  <section class="block" id="projects" aria-labelledby="proj-h">
    <h2 id="proj-h">项目</h2>
    <p class="sub">都是已经上线、可以点开看的真实项目。</p>
    <div class="proj-grid">
      <article class="proj">
        <span class="ic">${iconRadar}</span>
        <h3>热门软件雷达</h3>
        <p>实时抓取 GitHub Trending 本周榜 Top10，带看点解读、搜索、分类筛选、收藏和一键复制简报；抓取失败自动回退快照。</p>
        <a class="go" href="/radar">打开雷达页 ${iconArrow}</a>
      </article>
      <article class="proj">
        <span class="ic">${iconCode}</span>
        <h3>hot-software-radar</h3>
        <p>雷达的开源仓库：Cloudflare Worker 单文件实现，含主页、雷达页与 JSON 接口，MIT 许可。</p>
        <a class="go" href="https://github.com/ginb3989-jpg/hot-software-radar" target="_blank" rel="noopener">在 GitHub 查看 ${iconArrow}</a>
      </article>
      <article class="proj">
        <span class="ic">${iconChart}</span>
        <h3>开放 API</h3>
        <p>本站数据以 JSON 接口开放：/api/radar 返回本周热门 Top10 与解读，/api/hello 是最简单的连通性检查。</p>
        <a class="go" href="/api/radar">查看 /api/radar ${iconArrow}</a>
      </article>
      <article class="proj">
        <span class="ic">${iconFlask}</span>
        <h3>小工具实验室</h3>
        <p>AI 提示词拼装器、配色方案生成器、强密码生成器，全部在浏览器本地运行，输入不上传，结果一键复制。</p>
        <a class="go" href="/lab">打开实验室 ${iconArrow}</a>
      </article>
      <article class="proj">
        <span class="ic">${iconWand}</span>
        <h3>AI 提示词小程序</h3>
        <p>选场景、点标签，一键拼装人物设定图、真人写真、视频分镜、封面标题、口播文案提示词，复制粘到即梦/可灵就能用。</p>
        <a class="go" href="/prompt">打开提示词小程序 ${iconArrow}</a>
      </article>
    </div>
  </section>
</main>
${siteFooter}
<script nonce="${nonce}">
(function () {
  var escH = function (s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  };
  function fetchTimeout(url, ms) {
    var ctrl = new AbortController();
    var timer = setTimeout(function () { ctrl.abort(); }, ms);
    return fetch(url, { signal: ctrl.signal }).finally(function () { clearTimeout(timer); });
  }

  // 北京时间（每秒走字，日期同步）
  var clock = document.getElementById('clock');
  var dateEl = document.getElementById('date');
  function tick() {
    var now = new Date();
    clock.textContent = now.toLocaleTimeString('zh-CN', { timeZone: 'Asia/Shanghai', hour12: false });
    dateEl.textContent = now.toLocaleDateString('zh-CN', {
      timeZone: 'Asia/Shanghai', year: 'numeric', month: 'long', day: 'numeric', weekday: 'long'
    });
  }
  tick(); setInterval(tick, 1000);

  // BTC 价格：6 秒超时、失败兜底、每分钟刷新（页面隐藏时跳过）
  var btcEl = document.getElementById('btc');
  var btcNote = document.getElementById('btc-note');
  function loadBtc() {
    if (document.hidden) return;
    fetchTimeout('https://api.binance.com/api/v3/ticker/price?symbol=BTCUSDT', 6000)
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) {
        btcEl.textContent = '$' + Number(d.price).toLocaleString('en-US', { maximumFractionDigits: 0 });
        btcNote.textContent = '实时价格 · 每分钟自动刷新';
      })
      .catch(function () {
        btcEl.textContent = '暂不可用';
        btcNote.textContent = '行情接口暂时无响应，稍后自动重试';
      });
  }
  loadBtc(); setInterval(loadBtc, 60000);

  // 本周热门 Top3
  var list = document.getElementById('hot-list');
  var note = document.getElementById('hot-note');
  fetchTimeout('/api/radar', 8000)
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (d) {
      note.textContent = d.live ? '实时更新 · 边缘缓存 30 分钟' : '快照数据（' + d.updated + '）';
      list.innerHTML = d.repos.slice(0, 3).map(function (r) {
        return '<li><a href="https://github.com/' + escH(r.repo) + '" target="_blank" rel="noopener">'
          + r.rank + '. ' + escH(r.repo) + '</a>'
          + '<span class="wk">本周 +' + r.weekly.toLocaleString('en-US') + ' ★</span></li>';
      }).join('');
    })
    .catch(function () {
      list.innerHTML = '<li class="loading">热门榜暂时加载失败。</li>';
      note.innerHTML = '可以直接打开 <a href="/radar">热门软件雷达</a> 查看';
    });

  // 每日 AI 精选（日期种子轮换静态池，与 /ai 页同池）
  var picks = ['Agent 编排：用自己的订阅跑一队 AI bot','AI 技能包：把方法论打包成可复用技能','信息获取：让 Agent 读全网公开信息','文档解析：PDF 转 Markdown 本地跑','运镜提示词：按情绪选镜位','角色一致性：锚点句锁定同一张脸','提示词系统：从设定图到口播全链路'];
  var dstr = new Date().toLocaleDateString('zh-CN',{timeZone:'Asia/Shanghai'});
  var seed = 0; for (var i=0;i<dstr.length;i++) seed = (seed*31 + dstr.charCodeAt(i)) >>> 0;
  document.getElementById('ai-pick').textContent = picks[seed % picks.length];
  document.getElementById('ai-pick-note').textContent = dstr + ' 精选 · 明天轮换下一条';
})();
</script>
</body>
</html>`;
}

/* ---------- 雷达页（保留 v1 全部功能，补无障碍与响应式） ---------- */
function radarHtml(data, nonce) {
  const updatedText = data.live
    ? '更新于 ' + new Date(data.updated).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai', hour12: false }) + '（实时抓取，缓存 30 分钟）'
    : '快照数据（' + esc(data.updated) + '），实时抓取暂时不可用';
  const insightsHtml = data.insights.map(i =>
    '<article class="ins"><h3>' + esc(i.title) + '</h3><p>' + esc(i.text) + '</p></article>').join('');
  const dataJson = JSON.stringify(data).replace(/</g, '\\u003c');
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>${headMeta({
    title: '热门软件雷达 · Bt 的小站',
    description: '实时更新的 GitHub 本周热门软件 Top10：排名、本周新增 stars、分类与看点解读，可搜索、筛选、收藏。',
    path: '/radar',
  })}
<style nonce="${nonce}">${baseCss}
.page-head{padding:44px 0 8px}
h1{font-size:clamp(30px,5vw,42px);line-height:1.2;display:flex;align-items:center;gap:12px;flex-wrap:wrap}
h1 .ic{color:var(--gold);display:inline-flex}
.sub{color:var(--muted);margin-top:10px;font-size:15px}
.live-dot{display:inline-block;width:9px;height:9px;border-radius:50%;background:var(--green);
  margin-right:7px;}
.insights{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:12px;margin:26px 0}
.ins{background:var(--surface);border:1px solid var(--border);border-radius:var(--radius);padding:18px}
.ins h3{color:var(--gold);font-size:16px;margin-bottom:6px}
.ins p{font-size:14px;color:var(--muted)}
.bar{display:flex;gap:10px;flex-wrap:wrap;align-items:end;margin:20px 0 14px}
.field{display:flex;flex-direction:column;gap:6px}
.field.grow{flex:1;min-width:min(100%,220px)}
.field label{font-size:13px;color:var(--faint);font-weight:600}
input,select{background:var(--surface2);border:1px solid var(--border);color:var(--text);
  border-radius:2px;padding:11px 18px;font-size:16px;min-height:48px;width:100%}
select option{color:#111}
.bar .btn{min-height:48px}
.cats{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px}
.chip{padding:9px 16px;min-height:44px;border-radius:2px;border:1px solid var(--border);
  background:transparent;color:var(--muted);cursor:pointer;font-size:14px;transition:background .2s,color .2s}
.chip:hover{background:var(--surface2);color:var(--text)}
.chip[aria-pressed="true"]{background:var(--gold);
  color:var(--ink);font-weight:700;border-color:transparent}
.count{color:var(--faint);font-size:14px;margin:10px 0 16px}
.card{display:flex;gap:16px;background:var(--surface);border:1px solid var(--border);
  border-radius:var(--radius);padding:20px;margin-bottom:12px;align-items:flex-start}
.rank{font-size:26px;font-weight:800;min-width:44px;text-align:center;color:var(--gold);
  font-variant-numeric:tabular-nums}
.rank.top{color:var(--gold2)}
.body{flex:1;min-width:0}
.repo{font-size:18px;font-weight:700;color:var(--text);text-decoration:none;overflow-wrap:anywhere}
.repo:hover{color:var(--gold);text-decoration:underline}
.desc{margin:6px 0 12px;color:var(--muted);font-size:15px}
.meta{display:flex;gap:8px;flex-wrap:wrap;font-size:13px;align-items:center}
.tag{background:rgba(159,208,255,.14);border:1px solid rgba(159,208,255,.4);
  color:var(--link);padding:4px 11px;border-radius:2px}
.num{color:var(--muted);font-variant-numeric:tabular-nums}
.num b{color:var(--green)}
.fav{background:none;border:none;font-size:24px;cursor:pointer;color:#7d8ea6;
  min-width:44px;min-height:44px;border-radius:2px;line-height:1}
.fav:hover{background:var(--surface2)}
.fav[aria-pressed="true"]{color:var(--gold)}
.empty{text-align:center;color:var(--faint);padding:44px 0}
.foot-note{margin-top:30px;font-size:13px;color:var(--faint);line-height:1.9;text-align:center}
@media (max-width:560px){
  .card{padding:16px;gap:10px}
  .rank{min-width:34px;font-size:22px}
  .bar .btn{flex:1;justify-content:center}
}
</style>
</head>
<body>
<a class="skip" href="#main">跳到主要内容</a>
${siteHeader('radar')}
<main id="main" class="wrap">
  <div class="page-head">
    <h1><span class="ic">${iconRadar}</span>热门软件雷达</h1>
    <p class="sub">${data.live ? '<span class="live-dot" aria-hidden="true"></span>' : ''}GitHub 本周热门 Top10 · 数据来源 ${esc(data.source)} · ${updatedText}</p>
  </div>
  <section class="insights" aria-label="本周看点">${insightsHtml}</section>
  <div class="bar">
    <div class="field grow">
      <label for="q">搜索项目</label>
      <input id="q" type="search" placeholder="仓库、描述、语言…" autocomplete="off">
    </div>
    <div class="field">
      <label for="sort">排序方式</label>
      <select id="sort">
        <option value="rank">按热门排名</option>
        <option value="weekly">按本周新增</option>
        <option value="stars">按总 stars</option>
      </select>
    </div>
    <button class="btn primary" id="copy" type="button">复制本周简报</button>
    <button class="btn" id="refresh" type="button">刷新数据</button>
  </div>
  <div class="cats" id="cats" role="group" aria-label="按分类筛选"></div>
  <p class="count" id="count" aria-live="polite"></p>
  <section id="list" aria-label="热门项目列表"></section>
  <p class="foot-note">按 GitHub Trending 本周新增 stars 排名，每次打开自动更新（边缘缓存 30 分钟）<br>
  安全类项目仅作信息展示，请在授权场景下使用 · 接口：<a href="/api/radar">/api/radar</a> · <a href="/">回主页</a></p>
</main>
${siteFooter}
<script nonce="${nonce}">
(function () {
  var DATA = ${dataJson};
  var fmt = function (n) { return n.toLocaleString('en-US'); };
  var escH = function (s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  };
  var favs;
  try { favs = new Set(JSON.parse(localStorage.getItem('radar-favs') || '[]')); }
  catch (e) { favs = new Set(); }
  var cat = '全部';
  var cats = ['全部', '★ 我的收藏'];
  DATA.repos.forEach(function (r) { if (cats.indexOf(r.cat) === -1) cats.push(r.cat); });
  var catsEl = document.getElementById('cats');
  var listEl = document.getElementById('list');
  var countEl = document.getElementById('count');

  function renderCats() {
    catsEl.innerHTML = cats.map(function (c) {
      return '<button type="button" class="chip" data-cat="' + escH(c)
        + '" aria-pressed="' + (c === cat) + '">' + escH(c) + '</button>';
    }).join('');
    Array.prototype.forEach.call(catsEl.querySelectorAll('.chip'), function (el) {
      el.addEventListener('click', function () { cat = el.dataset.cat; renderCats(); render(); });
    });
  }
  function render() {
    var q = document.getElementById('q').value.trim().toLowerCase();
    var sort = document.getElementById('sort').value;
    var rows = DATA.repos.filter(function (r) {
      var inCat = cat === '全部' || (cat === '★ 我的收藏' ? favs.has(r.repo) : r.cat === cat);
      var inQ = !q || (r.repo + ' ' + r.desc + ' ' + r.lang + ' ' + r.cat).toLowerCase().indexOf(q) !== -1;
      return inCat && inQ;
    });
    rows.sort(function (a, b) { return sort === 'rank' ? a.rank - b.rank : b[sort] - a[sort]; });
    countEl.textContent = '共 ' + rows.length + ' 个项目' + (cat !== '全部' ? '（分类：' + cat + '）' : '');
    listEl.innerHTML = rows.length ? rows.map(function (r) {
      var on = favs.has(r.repo);
      return '<article class="card"><div class="rank' + (r.rank <= 3 ? ' top' : '') + '" aria-label="第 ' + r.rank + ' 名">' + r.rank + '</div>'
        + '<div class="body"><a class="repo" href="https://github.com/' + escH(r.repo) + '" target="_blank" rel="noopener">' + escH(r.repo) + '</a>'
        + '<p class="desc">' + escH(r.desc) + '</p><div class="meta">'
        + '<span class="tag">' + escH(r.cat) + '</span><span class="tag">' + escH(r.lang) + '</span>'
        + '<span class="num">★ ' + fmt(r.stars) + '</span><span class="num">本周 <b>+' + fmt(r.weekly) + '</b></span>'
        + '</div></div>'
        + '<button type="button" class="fav" data-repo="' + escH(r.repo) + '" aria-pressed="' + on
        + '" aria-label="' + (on ? '取消收藏 ' : '收藏 ') + escH(r.repo) + '">' + (on ? '★' : '☆') + '</button></article>';
    }).join('') : '<p class="empty">没有匹配的项目，换个关键词试试</p>';
    Array.prototype.forEach.call(listEl.querySelectorAll('.fav'), function (el) {
      el.addEventListener('click', function () {
        var repo = el.dataset.repo;
        if (favs.has(repo)) favs.delete(repo); else favs.add(repo);
        try { localStorage.setItem('radar-favs', JSON.stringify(Array.from(favs))); } catch (e) {}
        render();
      });
    });
  }
  document.getElementById('q').addEventListener('input', render);
  document.getElementById('sort').addEventListener('change', render);
  document.getElementById('refresh').addEventListener('click', function () { location.reload(); });
  document.getElementById('copy').addEventListener('click', function (e) {
    var btn = e.currentTarget;
    var lines = ['GitHub 本周热门 Top10（' + (DATA.live ? '实时' : '快照') + '，来源 ' + DATA.source + '）', ''];
    DATA.repos.forEach(function (r) {
      lines.push(r.rank + '. ' + r.repo + '（' + r.cat + '）本周 +' + fmt(r.weekly) + ' ★ — ' + r.desc);
    });
    function done(ok) {
      btn.textContent = ok ? '已复制' : '复制失败';
      setTimeout(function () { btn.textContent = '复制本周简报'; }, 2000);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(lines.join('\\n')).then(function () { done(true); }, function () { done(false); });
    } else { done(false); }
  });
  renderCats(); render();
})();
</script>
</body>
</html>`;
}

/* ---------- 小工具实验室（/lab）：纯本地处理，输入不上传 ---------- */
// 以下纯函数同时供页面脚本（toString 注入）与本地测试使用，保持自包含。
export function buildPromptText(opts) {
  var scenes = {
    writing: { role: '一位资深中文编辑，擅长把想法写成结构清楚、读起来顺的文章', task: '完成一篇写作任务' },
    coding: { role: '一位资深软件工程师，写代码先讲思路、再给可运行的完整代码', task: '解决一个编程问题' },
    image: { role: '一位视觉设计师，擅长把画面想法拆成主体、构图、光线、风格等可执行细节', task: '生成一张图片的提示词' },
    video: { role: '一位短视频编导，擅长用前 3 秒钩子、节奏点和结尾互动设计 30 秒以内的脚本', task: '写一条短视频脚本' },
    study: { role: '一位耐心的老师，擅长用生活例子把复杂概念讲简单，并检查我是否真的懂了', task: '帮我学会一个知识点' },
  };
  var o = opts || {};
  var goal = String(o.goal || '').trim();
  if (!goal) return '';
  var scene = scenes[o.scene] || scenes.writing;
  var lines = [
    '你是' + scene.role + '。',
    '',
    '【任务】' + scene.task + '：' + goal,
  ];
  if (String(o.audience || '').trim()) lines.push('【面向对象】' + String(o.audience).trim());
  if (String(o.style || '').trim()) lines.push('【风格要求】' + String(o.style).trim());
  if (String(o.constraints || '').trim()) lines.push('【限制条件】' + String(o.constraints).trim());
  lines.push('【输出格式】' + (String(o.format || '').trim() || '先给结论或成品，再用简短条目说明理由；不要空话套话。'));
  lines.push('', '如果信息不够，先列出你需要我补充的 3 个以内的问题，不要自行编造关键事实。');
  return lines.join('\n');
}

export function hexToHsl(hex) {
  var m = String(hex || '').trim().match(/^#?([0-9a-fA-F]{6})$/);
  if (!m) return null;
  var n = parseInt(m[1], 16);
  var r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  var max = Math.max(r, g, b), min = Math.min(r, g, b);
  var l = (max + min) / 2, h = 0, s = 0;
  if (max !== min) {
    var d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0));
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  return { h: h, s: s, l: l };
}

export function hslToHex(h, s, l) {
  h = ((h % 360) + 360) % 360;
  s = Math.min(1, Math.max(0, s));
  l = Math.min(1, Math.max(0, l));
  var c = (1 - Math.abs(2 * l - 1)) * s;
  var x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  var m = l - c / 2, r = 0, g = 0, b = 0;
  if (h < 60) { r = c; g = x; }
  else if (h < 120) { r = x; g = c; }
  else if (h < 180) { g = c; b = x; }
  else if (h < 240) { g = x; b = c; }
  else if (h < 300) { r = x; b = c; }
  else { r = c; b = x; }
  function part(v) {
    var s2 = Math.round((v + m) * 255).toString(16);
    return s2.length === 1 ? '0' + s2 : s2;
  }
  return ('#' + part(r) + part(g) + part(b)).toUpperCase();
}

export function paletteFromHex(hex, mode) {
  var base = hexToHsl(hex);
  if (!base) return null;
  var rules = {
    complementary: [[0, 0, 0], [180, 0, 0], [0, -0.08, 0.22], [180, -0.05, -0.18], [30, -0.1, 0.3]],
    analogous: [[-40, 0, 0.08], [-20, 0, 0], [0, 0, 0], [20, 0, -0.06], [40, -0.05, -0.14]],
    triadic: [[0, 0, 0], [120, 0, 0], [240, 0, 0], [120, -0.1, 0.24], [240, -0.08, -0.16]],
    mono: [[0, 0, -0.28], [0, 0, -0.14], [0, 0, 0], [0, -0.08, 0.16], [0, -0.16, 0.3]],
  };
  var rule = rules[mode] || rules.complementary;
  var sat = Math.max(0.32, Math.min(0.85, base.s || 0.55));
  var lig = Math.max(0.32, Math.min(0.62, base.l));
  return rule.map(function (r) {
    return hslToHex(base.h + r[0], sat + r[1], lig + r[2]);
  });
}

export function passwordCharsetSize(opts) {
  var o = opts || {};
  var sets = {
    lower: 'abcdefghijkmnpqrstuvwxyz', upper: 'ABCDEFGHJKLMNPQRSTUVWXYZ',
    digits: '23456789', symbols: '!@#$%^&*()-_=+[]{}<>?',
  };
  var full = {
    lower: 'abcdefghijklmnopqrstuvwxyz', upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
    digits: '0123456789', symbols: '!@#$%^&*()-_=+[]{}<>?',
  };
  var src = o.excludeAmbiguous ? sets : full;
  var size = 0;
  ['lower', 'upper', 'digits', 'symbols'].forEach(function (k) { if (o[k]) size += src[k].length; });
  return size;
}

export function makePassword(opts) {
  var o = opts || {};
  var length = Math.max(8, Math.min(64, Math.floor(Number(o.length) || 16)));
  var sets = o.excludeAmbiguous
    ? { lower: 'abcdefghijkmnpqrstuvwxyz', upper: 'ABCDEFGHJKLMNPQRSTUVWXYZ', digits: '23456789', symbols: '!@#$%^&*()-_=+[]{}<>?' }
    : { lower: 'abcdefghijklmnopqrstuvwxyz', upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', digits: '0123456789', symbols: '!@#$%^&*()-_=+[]{}<>?' };
  var chosen = ['lower', 'upper', 'digits', 'symbols'].filter(function (k) { return o[k]; });
  if (!chosen.length) return '';
  function randInt(max) {
    var buf = new Uint32Array(1);
    var limit = Math.floor(4294967296 / max) * max;
    do { crypto.getRandomValues(buf); } while (buf[0] >= limit);
    return buf[0] % max;
  }
  var pool = chosen.map(function (k) { return sets[k]; }).join('');
  var chars = chosen.map(function (k) { return sets[k][randInt(sets[k].length)]; });
  while (chars.length < length) chars.push(pool[randInt(pool.length)]);
  for (var i = chars.length - 1; i > 0; i--) {
    var j = randInt(i + 1);
    var t = chars[i]; chars[i] = chars[j]; chars[j] = t;
  }
  return chars.join('');
}

const iconFlask = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 3h4M10 3v5.5L4.8 18a2 2 0 0 0 1.8 3h10.8a2 2 0 0 0 1.8-3L14 8.5V3"/><path d="M7.5 14h9"/></svg>';
const iconWand = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 19 9.5-9.5M15 4l.7 1.8L17.5 6.5l-1.8.7L15 9l-.7-1.8L12.5 6.5l1.8-.7L15 4ZM20 11l.5 1.2L21.7 12.7l-1.2.5L20 14.4l-.5-1.2-1.2-.5 1.2-.5L20 11ZM8 3l.5 1.2L9.7 4.7 8.5 5.2 8 6.4 7.5 5.2 6.3 4.7l1.2-.5L8 3Z"/></svg>';
const iconPalette = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 21a9 9 0 1 1 9-9c0 2-1.5 3-3.5 3H15a2.5 2.5 0 0 0-1.8 4.2c.4.6.2 1.8-1.2 1.8Z"/><circle cx="7.5" cy="10.5" r="1" fill="currentColor" stroke="none"/><circle cx="12" cy="7.5" r="1" fill="currentColor" stroke="none"/><circle cx="16.5" cy="10.5" r="1" fill="currentColor" stroke="none"/></svg>';
const iconKey = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="15" r="4.5"/><path d="m11.2 11.8 8.3-8.3M17 6l3 3M14 9l2.5 2.5"/></svg>';
const iconCopy = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';

function labHtml(nonce) {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>${headMeta({
    title: '小工具实验室 · Bt 的小站',
    description: 'Bt 小站的小工具实验室：AI 提示词拼装器、配色方案生成器、强密码生成器，全部在浏览器本地运行，输入不上传。',
    path: '/lab',
  })}
<style nonce="${nonce}">${baseCss}
.page-head{padding:44px 0 8px}
h1{font-size:clamp(30px,5vw,42px);line-height:1.2;display:flex;align-items:center;gap:12px;flex-wrap:wrap}
h1 .ic{color:var(--gold);display:inline-flex}
.sub{color:var(--muted);margin-top:10px;font-size:15px;max-width:46em}
.tool{background:var(--surface);border:1px solid var(--border);border-radius:2px;
  padding:28px;margin:22px 0}
.tool h2{font-size:24px;display:flex;align-items:center;gap:10px}
.tool h2 .ic{width:44px;height:44px;border-radius:2px;display:grid;place-items:center;
  background:var(--surface2);color:var(--gold);flex:none}
.tool .desc{color:var(--muted);margin:12px 0 20px;max-width:46em}
.form-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
.field{display:flex;flex-direction:column;gap:6px}
.field.full{grid-column:1/-1}
.field label,.field legend{font-size:14px;color:var(--faint);font-weight:600}
input[type="text"],input[type="number"],select,textarea{
  background:var(--surface2);border:1px solid var(--border);color:var(--text);
  border-radius:2px;padding:12px 16px;font-size:16px;min-height:48px;width:100%;
  font-family:inherit}
textarea{resize:vertical;line-height:1.6}
select option{color:#111}
input[type="color"]{width:64px;height:48px;border:1px solid var(--border);border-radius:2px;
  background:var(--surface2);padding:6px;cursor:pointer}
input[type="range"]{width:100%;min-height:44px;accent-color:var(--gold)}
.actions{display:flex;gap:10px;flex-wrap:wrap;margin-top:18px}
.output{margin-top:18px;background:rgba(0,0,0,.28);border:1px solid var(--border);
  border-radius:2px;padding:18px;white-space:pre-wrap;overflow-wrap:anywhere;
  font-size:15px;min-height:76px;color:var(--text)}
.output.empty{color:var(--faint)}
.status{margin-top:10px;font-size:14px;color:var(--faint);min-height:22px}
.status.err{color:#ffb4a2}
.swatches{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px;margin-top:18px}
.swatch{border:1px solid var(--border);border-radius:2px;min-height:118px;cursor:pointer;
  display:flex;align-items:flex-end;justify-content:center;padding:12px 6px;
  font-size:14px;font-weight:700;font-variant-numeric:tabular-nums}
.swatch:hover{filter:brightness(1.07)}
.checks{display:flex;gap:8px 20px;flex-wrap:wrap}
.checks label{display:inline-flex;align-items:center;gap:8px;min-height:44px;
  color:var(--muted);font-size:15px;cursor:pointer}
.checks input{width:20px;height:20px;accent-color:var(--gold)}
.pwd-out{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;
  font-size:19px;letter-spacing:.02em;word-break:break-all}
.meter{height:10px;border-radius:2px;background:var(--surface2);margin-top:14px;overflow:hidden}
.meter i{display:block;height:100%;border-radius:2px;
  background:var(--gold);transition:width .25s}
.seed-row{display:flex;gap:12px;align-items:end;flex-wrap:wrap}
.seed-row .field{flex:1;min-width:min(100%,180px)}
@media (max-width:680px){
  .tool{padding:22px 18px}
  .form-grid{grid-template-columns:minmax(0,1fr)}
  .swatches{grid-template-columns:repeat(2,minmax(0,1fr))}
  .swatch{min-height:88px}
  .actions .btn{flex:1;justify-content:center}
}
</style>
</head>
<body>
<a class="skip" href="#main">跳到主要内容</a>
${siteHeader('lab')}
<main id="main" class="wrap">
  <div class="page-head">
    <h1><span class="ic">${iconFlask}</span>小工具实验室</h1>
    <p class="sub">三个打开就能用的小工具，全部在你的浏览器本地运行，输入不会上传到任何服务器。挑一个试试，结果都能一键复制。</p>
  </div>

  <section class="tool" aria-labelledby="prompt-h">
    <h2 id="prompt-h"><span class="ic">${iconWand}</span>AI 提示词拼装器</h2>
    <p class="desc">把一句模糊的想法，拼装成结构清楚的提示词：角色、任务、面向对象、风格、限制和输出格式一次说清，再粘贴到你常用的 AI 里。做图和视频的专业版在 <a href="/prompt">AI 提示词小程序</a>。</p>
    <div class="form-grid">
      <div class="field">
        <label for="p-scene">使用场景</label>
        <select id="p-scene">
          <option value="writing">写作</option>
          <option value="coding">编程</option>
          <option value="image">图片生成</option>
          <option value="video">短视频脚本</option>
          <option value="study">学习辅导</option>
        </select>
      </div>
      <div class="field">
        <label for="p-audience">面向对象（可选）</label>
        <input id="p-audience" type="text" placeholder="例如：刚入门的新手、手机端读者">
      </div>
      <div class="field full">
        <label for="p-goal">你想让 AI 做什么？（必填）</label>
        <textarea id="p-goal" rows="3" placeholder="例如：写一篇介绍我小站的短文，讲清雷达和实时行情两个亮点"></textarea>
      </div>
      <div class="field">
        <label for="p-style">风格要求（可选）</label>
        <input id="p-style" type="text" placeholder="例如：口语化、短句、不要标题党">
      </div>
      <div class="field">
        <label for="p-constraints">限制条件（可选）</label>
        <input id="p-constraints" type="text" placeholder="例如：300 字以内、不编造数据">
      </div>
      <div class="field full">
        <label for="p-format">输出格式（可选）</label>
        <input id="p-format" type="text" placeholder="例如：先给 3 个标题选项，再给正文，最后附一句话总结">
      </div>
    </div>
    <div class="actions">
      <button class="btn primary" id="p-make" type="button">生成提示词</button>
      <button class="btn" id="p-example" type="button">填个示例</button>
      <button class="btn" id="p-copy" type="button">${iconCopy}复制结果</button>
    </div>
    <div class="output empty" id="p-out">生成结果会出现在这里。</div>
    <p class="status" id="p-status" aria-live="polite"></p>
  </section>

  <section class="tool" aria-labelledby="palette-h">
    <h2 id="palette-h"><span class="ic">${iconPalette}</span>配色方案生成器</h2>
    <p class="desc">给一个种子色，按色彩和谐规则生成 5 色方案。点任意色块复制色值，也可以一键复制成 CSS 变量，贴进你的网页或 PPT。</p>
    <div class="seed-row">
      <div class="field">
        <label for="c-hex">种子色（#RRGGBB）</label>
        <input id="c-hex" type="text" value="#F6D365" maxlength="7" autocomplete="off" spellcheck="false">
      </div>
      <div class="field">
        <label for="c-picker">或用取色器</label>
        <input id="c-picker" type="color" value="#f6d365" aria-label="用取色器选择种子色">
      </div>
      <div class="field">
        <label for="c-mode">和谐规则</label>
        <select id="c-mode">
          <option value="complementary">互补色</option>
          <option value="analogous">类似色</option>
          <option value="triadic">三角色</option>
          <option value="mono">单色阶</option>
        </select>
      </div>
    </div>
    <div class="actions">
      <button class="btn primary" id="c-make" type="button">生成配色</button>
      <button class="btn" id="c-random" type="button">随机种子色</button>
      <button class="btn" id="c-copy" type="button">${iconCopy}复制 CSS 变量</button>
    </div>
    <div class="swatches" id="c-swatches" aria-label="生成的配色方案"></div>
    <p class="status" id="c-status" aria-live="polite"></p>
  </section>

  <section class="tool" aria-labelledby="pwd-h">
    <h2 id="pwd-h"><span class="ic">${iconKey}</span>强密码生成器</h2>
    <p class="desc">用浏览器加密随机数在本地生成，不上传、不保存。生成后立刻存进密码管理器，每个网站用不同密码，不要只留在标签页里。</p>
    <div class="form-grid">
      <div class="field">
        <label for="w-len">长度：<span id="w-len-val">16</span> 位</label>
        <input id="w-len" type="range" min="8" max="64" step="1" value="16">
      </div>
      <fieldset class="field" style="border:none;padding:0">
        <legend>包含字符</legend>
        <div class="checks">
          <label><input type="checkbox" id="w-lower" checked>小写字母</label>
          <label><input type="checkbox" id="w-upper" checked>大写字母</label>
          <label><input type="checkbox" id="w-digits" checked>数字</label>
          <label><input type="checkbox" id="w-symbols" checked>符号</label>
          <label><input type="checkbox" id="w-ambig" checked>排除易混淆（0O1lI）</label>
        </div>
      </fieldset>
    </div>
    <div class="actions">
      <button class="btn primary" id="w-make" type="button">生成新密码</button>
      <button class="btn" id="w-copy" type="button">${iconCopy}复制密码</button>
    </div>
    <div class="output pwd-out empty" id="w-out">点「生成新密码」开始。</div>
    <div class="meter" aria-hidden="true"><i id="w-meter" style="width:0%"></i></div>
    <p class="status" id="w-status" aria-live="polite"></p>
  </section>

  <p class="sub">这三个工具都是原创实现，只借鉴了热门工具的品类思路，没有复制任何站点的代码或素材。想让我再加一个工具，告诉 Bt 就行。</p>
</main>
${siteFooter}
<script nonce="${nonce}">
${buildPromptText.toString()}
${hexToHsl.toString()}
${hslToHex.toString()}
${paletteFromHex.toString()}
${passwordCharsetSize.toString()}
${makePassword.toString()}
(function () {
  function $(id) { return document.getElementById(id); }
  function setStatus(el, msg, isErr) {
    el.textContent = msg || '';
    el.className = 'status' + (isErr ? ' err' : '');
  }
  function copyText(text, statusEl, okMsg) {
    if (!text) { setStatus(statusEl, '还没有可复制的内容，先生成一次。', true); return; }
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(ta);
      setStatus(statusEl, ok ? okMsg : '复制失败，请长按或手动选中结果复制。', !ok);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text)
        .then(function () { setStatus(statusEl, okMsg, false); })
        .catch(fallback);
    } else { fallback(); }
  }

  /* 提示词拼装器 */
  var pOut = $('p-out'), pStatus = $('p-status'), promptResult = '';
  $('p-make').addEventListener('click', function () {
    promptResult = buildPromptText({
      scene: $('p-scene').value, goal: $('p-goal').value,
      audience: $('p-audience').value, style: $('p-style').value,
      constraints: $('p-constraints').value, format: $('p-format').value,
    });
    if (!promptResult) {
      pOut.textContent = '生成结果会出现在这里。';
      pOut.className = 'output empty';
      setStatus(pStatus, '先填「你想让 AI 做什么」，再点生成。', true);
      $('p-goal').focus();
      return;
    }
    pOut.textContent = promptResult;
    pOut.className = 'output';
    setStatus(pStatus, '已生成，共 ' + promptResult.length + ' 字。复制后粘贴到你常用的 AI 即可。', false);
  });
  $('p-example').addEventListener('click', function () {
    $('p-scene').value = 'writing';
    $('p-goal').value = '写一篇介绍我个人小站的短文，讲清热门软件雷达和实时行情两个亮点';
    $('p-audience').value = '第一次点进来的手机端访客';
    $('p-style').value = '口语化、短句、不要标题党';
    $('p-constraints').value = '300 字以内、不编造数据和功能';
    $('p-format').value = '先给 3 个标题选项，再给正文，最后附一句话总结';
    setStatus(pStatus, '示例已填好，点「生成提示词」看看。', false);
  });
  $('p-copy').addEventListener('click', function () {
    copyText(promptResult, pStatus, '提示词已复制。');
  });

  /* 配色生成器 */
  var cStatus = $('c-status'), palette = [];
  function textOn(hex) {
    var n = parseInt(hex.slice(1), 16);
    var r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    return (0.299 * r + 0.587 * g + 0.114 * b) > 150 ? '#1d2b3a' : '#ffffff';
  }
  function renderPalette() {
    var box = $('c-swatches');
    box.innerHTML = '';
    palette.forEach(function (hex, i) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'swatch';
      btn.style.background = hex;
      btn.style.color = textOn(hex);
      btn.textContent = hex;
      btn.setAttribute('aria-label', '复制色值 ' + hex);
      btn.addEventListener('click', function () {
        copyText(hex, cStatus, '已复制色值 ' + hex + '。');
      });
      box.appendChild(btn);
    });
  }
  function makePalette() {
    var hex = $('c-hex').value.trim();
    var result = paletteFromHex(hex, $('c-mode').value);
    if (!result) {
      palette = [];
      renderPalette();
      setStatus(cStatus, '种子色格式不对，请输入 #RRGGBB，例如 #F6D365。', true);
      return;
    }
    palette = result;
    renderPalette();
    setStatus(cStatus, '已生成 5 色方案，点色块复制单个色值。', false);
  }
  $('c-make').addEventListener('click', makePalette);
  $('c-mode').addEventListener('change', makePalette);
  $('c-picker').addEventListener('input', function () {
    $('c-hex').value = $('c-picker').value.toUpperCase();
    makePalette();
  });
  $('c-hex').addEventListener('change', function () {
    if (paletteFromHex($('c-hex').value.trim(), 'mono')) {
      $('c-picker').value = $('c-hex').value.trim();
    }
    makePalette();
  });
  $('c-random').addEventListener('click', function () {
    var buf = new Uint8Array(3);
    crypto.getRandomValues(buf);
    var hex = '#' + Array.prototype.map.call(buf, function (v) {
      var s = v.toString(16); return s.length === 1 ? '0' + s : s;
    }).join('').toUpperCase();
    $('c-hex').value = hex;
    $('c-picker').value = hex;
    makePalette();
  });
  $('c-copy').addEventListener('click', function () {
    if (!palette.length) { setStatus(cStatus, '还没有配色，先生成一次。', true); return; }
    var css = ':root {\\n' + palette.map(function (hex, i) {
      return '  --color-' + (i + 1) + ': ' + hex + ';';
    }).join('\\n') + '\\n}';
    copyText(css, cStatus, 'CSS 变量已复制。');
  });
  makePalette();

  /* 强密码生成器 */
  var wOut = $('w-out'), wStatus = $('w-status'), password = '';
  function pwdOpts() {
    return {
      length: Number($('w-len').value),
      lower: $('w-lower').checked, upper: $('w-upper').checked,
      digits: $('w-digits').checked, symbols: $('w-symbols').checked,
      excludeAmbiguous: $('w-ambig').checked,
    };
  }
  function makePwd() {
    var opts = pwdOpts();
    password = makePassword(opts);
    if (!password) {
      wOut.textContent = '点「生成新密码」开始。';
      wOut.className = 'output pwd-out empty';
      $('w-meter').style.width = '0%';
      setStatus(wStatus, '至少勾选一种字符，再生成。', true);
      return;
    }
    var bits = Math.round(opts.length * Math.log2(passwordCharsetSize(opts)));
    var level = bits < 60 ? '偏弱，建议加长' : bits < 90 ? '够用' : bits < 120 ? '很强' : '极强';
    wOut.textContent = password;
    wOut.className = 'output pwd-out';
    $('w-meter').style.width = Math.min(100, Math.round(bits / 1.4)) + '%';
    setStatus(wStatus, '强度约 ' + bits + ' bit（' + level + '）。复制后存进密码管理器，不要重复使用。', false);
  }
  $('w-len').addEventListener('input', function () {
    $('w-len-val').textContent = $('w-len').value;
  });
  $('w-make').addEventListener('click', makePwd);
  $('w-copy').addEventListener('click', function () {
    copyText(password, wStatus, '密码已复制，记得存进密码管理器。');
  });
  makePwd();
})();
</script>
</body>
</html>`;
}


/* ---------- AI 提示词小程序（/prompt）：纯本地拼装，输入不上传 ---------- */
function promptHtml(nonce) {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>${headMeta({
    title: 'AI 提示词小程序 · Bt 的小站',
    description: '点选标签拼装专业 AI 提示词：人物设定图、真人写真、视频分镜、封面标题、口播文案、AI音乐、AI短剧分镜、电影叙事图，生成后一键复制到即梦/可灵/Suno。纯本地运行，不上传。',
    path: '/prompt',
  })}
<style nonce="${nonce}">${baseCss}
.page-head{padding:44px 0 8px}
h1{font-size:clamp(30px,5vw,42px);line-height:1.2;display:flex;align-items:center;gap:12px;flex-wrap:wrap}
h1 .ic{color:var(--gold);display:inline-flex}
.sub{color:var(--muted);margin-top:10px;font-size:15px;max-width:48em}
.tool{background:var(--surface);border:1px solid var(--border);border-radius:2px;padding:28px;margin:22px 0}
.scenes{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:6px}
.scene-btn{min-height:52px;padding:12px 20px;border-radius:2px;border:1px solid var(--border);
  background:var(--surface2);color:var(--text);font-size:16px;font-weight:700;cursor:pointer;font-family:inherit}
.scene-btn[aria-pressed="true"]{background:var(--gold);color:var(--ink);border-color:transparent}
.scene-desc{color:var(--muted);margin:12px 0 4px;font-size:15px}
.group{margin-top:20px}
.group h3{font-size:15px;color:var(--faint);font-weight:700;margin-bottom:10px}
.group h3 .var-tag{color:var(--gold);font-size:13px;font-weight:600;margin-left:6px}
.chips{display:flex;gap:8px;flex-wrap:wrap}
.chip{min-height:44px;padding:10px 16px;border-radius:2px;border:1px solid var(--border);
  background:rgba(0,0,0,.18);color:var(--muted);font-size:15px;cursor:pointer;font-family:inherit}
.chip[aria-pressed="true"]{background:var(--surface2);color:var(--gold);border-color:var(--gold);font-weight:700}
.field{margin-top:20px;display:flex;flex-direction:column;gap:6px}
.field label{font-size:14px;color:var(--faint);font-weight:600}
input[type="text"]{background:var(--surface2);border:1px solid var(--border);color:var(--text);
  border-radius:2px;padding:12px 16px;font-size:16px;min-height:48px;width:100%;font-family:inherit}
.actions{display:flex;gap:10px;flex-wrap:wrap;margin-top:22px}
.output{margin-top:18px;width:100%;background:rgba(0,0,0,.28);border:1px solid var(--border);
  border-radius:2px;padding:18px;font-size:15px;line-height:1.7;color:var(--text);
  font-family:inherit;resize:vertical;min-height:180px}
.status{margin-top:10px;font-size:14px;color:var(--faint);min-height:22px}
.status.err{color:#ffb4a2}
.tip{margin-top:14px;color:var(--muted);font-size:14px}
.count{color:var(--faint);font-size:13px;margin-left:8px}
.hist{margin-top:26px;border-top:1px solid var(--border);padding-top:18px}
.hist h3{font-size:16px;margin-bottom:10px}
.hist-item{display:flex;gap:10px;align-items:flex-start;padding:10px 0;border-bottom:1px dashed var(--border)}
.hist-item .meta{flex:1;min-width:0}
.hist-item .tag{color:var(--gold);font-size:12px;font-weight:700}
.hist-item .txt{color:var(--muted);font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mini{min-height:36px;padding:6px 12px;border-radius:2px;border:1px solid var(--border);background:var(--surface2);color:var(--text);font-size:13px;cursor:pointer;font-family:inherit;white-space:nowrap}
.hist-empty{color:var(--faint);font-size:14px}
@media (max-width:680px){
  .tool{padding:22px 18px}
  .scene-btn{flex:1 1 30%;padding:12px 8px}
  .actions .btn{flex:1;justify-content:center}
}
</style>
</head>
<body>
<a class="skip" href="#main">跳到主要内容</a>
${siteHeader('prompt')}
<main id="main" class="wrap">
  <div class="page-head">
    <h1><span class="ic">${iconWand}</span>AI 提示词小程序</h1>
    <p class="sub">不用自己想词：选场景，点选标签，一键拼装成专业结构提示词，复制后直接粘到即梦 / 可灵 / 你常用的 AI 里。母版固定、变量可换，换装换景不换人。全部在浏览器本地运行，输入不上传。</p>
  </div>

  <section class="tool" aria-label="提示词拼装">
    <div class="scenes" id="scenes" role="group" aria-label="选择场景"></div>
    <p class="scene-desc" id="scene-desc"></p>
    <div id="groups"></div>
    <div class="field" id="topic-field" hidden>
      <label for="topic" id="topic-label">你的选题 / 主题</label>
      <input id="topic" type="text" placeholder="例如：普通人用AI做副业的3个坑">
    </div>
    <div class="field">
      <label for="custom">补充一句（可选，会加到提示词末尾）</label>
      <input id="custom" type="text" placeholder="例如：手里拿一杯热茶、背景有落叶">
    </div>
    <div class="actions">
      <button class="btn primary" id="make" type="button">生成提示词</button>
      <button class="btn" id="random" type="button">随机示例</button>
      <button class="btn" id="swap" type="button">换一套变量</button>
      <button class="btn" id="copy" type="button">${iconCopy}复制提示词</button>
      <button class="btn" id="fav" type="button">收藏此条</button>
      <button class="btn" id="share" type="button">复制分享链接</button>
    </div>
    <label class="sr-only" for="out">生成的提示词</label>
    <textarea class="output" id="out" rows="9" readonly>点「生成提示词」，结果会出现在这里。</textarea>
    <p class="status" id="status" aria-live="polite"></p>
    <p class="tip" id="tip"></p>
    <div class="hist" aria-label="收藏与历史">
      <h3>我的收藏与历史<span class="count">只存在这台设备的浏览器里</span></h3>
      <div id="hist-list"></div>
    </div>
  </section>

  <p class="sub">拼装骨架来自站长自研的提示词系统：先定人、再定光、后定镜头；记忆点锁身份；负面词收尾防翻车。实验室里还有<a href="/lab">配色和强密码工具</a>。</p>
</main>
${siteFooter}
<script nonce="${nonce}">
(function () {
  var SCENES = [
    { id: 'sheet', name: '人物设定图', desc: '做固定角色：同一个人多角度拼贴，之后换装只改穿搭段，身份不漂移。',
      tip: '用法：粘到即梦图片生成，比例选 16:9。满意后把这张图存作参考图，下次换装时一起上传，只改穿搭那一句。',
      groups: [
        { key: 'who', label: '年龄气质', options: ['24岁清冷克制的女生', '27岁冷峻疏离的男生', '22岁治愈温柔的女生', '30岁酷飒干练的女生', '25岁少年感清爽的男生', '20岁元气活泼的女生', '35岁儒雅沉稳的男生', '23岁神秘异域感的女生'] },
        { key: 'mark', label: '记忆点（角色ID）', options: ['左眉尾有一颗明显的小黑痣', '右眼下有一颗小黑痣', '鼻梁左侧有一颗小黑痣', '左脸颊有一道浅疤', '下巴右侧有一颗小黑痣', '左锁骨有一颗小黑痣', '右手腕内侧有小纹身'] },
        { key: 'face', label: '脸型轮廓', options: ['鹅蛋脸，下颌线干净，细但不尖', '方圆脸，下颌有力量感', '小V脸，颧骨平缓', '长脸，骨感分明，下巴偏方'] },
        { key: 'hair', label: '发型发色', options: ['深棕色及肩直发，侧分刘海，发尾内扣', '黑色高马尾，碎发垂在耳侧', '奶茶色大波浪长发，中分', '黑色短发，纹理烫，刘海微卷', '酒红色锁骨发，八字刘海', '银灰色鲻鱼头，碎发层次感', '黑色羊毛卷，蓬松刘海'] },
        { key: 'outfit', label: '穿搭', variable: true, options: ['雾蓝针织开衫配白衬衫内搭，深灰直筒裤，腰间挂银色细链，白色板鞋', '酒红皮夹克配黑T恤，黑色工装裤，腰间挂金属挂饰，黑靴', '米白风衣配高领毛衣，卡其阔腿裤，腰间系细皮带，乐福鞋', '深绿棒球服配连帽卫衣，浅蓝牛仔裤，腰间挂帆布小包，运动鞋', '黑色西装外套配丝质吊带，垂感西裤，腰间别金色胸针，尖头单鞋'] },
        { key: 'style', label: '风格套装', options: ['3D半写实国漫CG，精致厚涂，冷白粉瓷肌，韩系磨皮，柔光空气感', '半写实厚涂，暖调肤色，电影柔光，质感细腻', '清透水彩厚涂，低饱和配色，纸纹质感', '复古港风胶片感，暖黄调，颗粒细腻', '极简扁平插画，色块干净，线条利落'] }
      ],
      build: function (s) {
        return s.who + '，' + s.mark + '，' + s.face + '，睫毛根根分明，自然腮红，肤色通透。\\n'
          + '亮点穿搭：' + s.outfit + '。\\n'
          + '发型发色：' + s.hair + '。\\n'
          + s.style + '，影棚柔光，灰绿无缝纯背景，无场景无道具，设定图拼贴：左侧大胸像特写，中间正侧背全身三视图，右侧服装细节裁切列，同人物同服装同发型，16:9，无字无水印。';
      } },
    { id: 'photo', name: '真人写真', desc: '真人感照片：骨相+皮肤瑕疵+光影镜头五层拼装，告别磨皮网红脸。',
      tip: '用法：粘到即梦图片生成，比例选 3:4 或 9:16。生成后觉得太精修，就把负面词那句加重再抽一次。',
      groups: [
        { key: 'who', label: '身份气质', options: ['26岁书店店主，清冷、克制、疏离', '28岁咖啡师，温柔、松弛、亲和', '24岁乐队主唱，倔强、锋利、少年气', '30岁建筑师，干练、沉稳、理性', '22岁滑板少女，自由、明亮、不羁', '34岁医生，温和、疲惫、坚定'] },
        { key: 'animal', label: '动物系脸型', options: ['狐系脸：眼尾微微上挑，带一点媚感', '猫系脸：圆眼，幼态但不甜腻', '鹿系脸：眼神清澈，无辜感', '狼系脸：骨感冷峻，眉眼深邃', '天鹅脸：长颈，线条优雅'] },
        { key: 'mark', label: '记忆点（角色ID）', options: ['右眼下有一颗小黑痣', '左眉尾有一颗明显的小黑痣', '鼻翼旁有一颗小黑痣', '左耳垂有一颗小痣'] },
        { key: 'moment', label: '场景瞬间', variable: true, options: ['雨夜书店窗边，指尖在起雾的玻璃上划出一道痕', '清晨菜市场，提着帆布袋回头看镜头', '天台黄昏，风把衣摆和发丝吹起', '旧巷口，撑着透明伞站在路灯下', '海边栈桥，低头系鞋带，浪花在身后碎开', '深夜便利店门口，捧着热咖啡哈气', '老火车站月台，拖着行李箱望向远方'] },
        { key: 'outfit', label: '穿搭', variable: true, options: ['雾蓝针织开衫，衣物有自然褶皱', '白衬衫卷起袖口，袖口微微发皱', '黑色高领毛衣配长风衣', '浅色连帽卫衣，帽绳一长一短'] },
        { key: 'light', label: '光线镜头', options: ['窗边自然光，侧逆光勾出轮廓，冷基调被一处暖光打破，85mm焦段感，浅景深，胶片颗粒', '硬顶日光，明暗对比强，35mm纪实感，轻微动态模糊', '霓虹环境光，蓝紫光打在侧脸，电影剧照质感'] },
        { key: 'skin', label: '皮肤瑕疵（可多选）', multi: true, options: ['真实毛孔', '淡淡雀斑', '鼻翼微微泛红', '肤色不均匀', '耳边碎发', '抓拍感'] }
      ],
      build: function (s) {
        return '超写实真人写真，' + s.who + '，' + s.animal + '，' + s.mark + '，表情克制不看镜头。\\n'
          + '定格瞬间：' + s.moment + '，穿' + s.outfit + '。\\n'
          + '皮肤：真实皮肤质感，' + s.skin.join('、') + '。\\n'
          + '光影镜头：' + s.light + '，前景-中景-背景三层景深。\\n'
          + '负面词：不要磨皮，不要网红脸，不要过度对称，不要塑料感，不要过度精修，背景无招牌文字，无字无水印。';
      } },
    { id: 'video', name: '视频分镜', desc: '单镜视频提示词：一镜一件事，动作写过程，运镜绑定情绪，防崩脸多手。',
      tip: '用法：粘到可灵 / 即梦视频生成。先用人物设定图当首帧垫图，一致性最稳；时长按你选的节拍设置。',
      groups: [
        { key: 'who', label: '主体锁定', options: ['24岁清冷女生，左眉尾小黑痣，深棕及肩直发', '27岁冷峻男生，鼻梁左侧小黑痣，黑色短发', '奶油色毛绒小怪兽，圆眼小嘴，戴黑框墨镜', '橘猫，左耳有缺口，脖子挂红绳铃铛'] },
        { key: 'action', label: '主动作（写过程）', options: ['缓缓抬头看向镜头，嘴角先抿紧再轻轻扬起，目光停留半秒', '转身回望，衣摆和发丝被风带起，手扶住门框稳住重心', '低头翻开一本书，指尖划过书页，睫毛轻颤后抬眼', '向前走三步停住，肩颈放松，长长呼出一口气'] },
        { key: 'camera', label: '运镜', options: ['镜头缓慢推进，中景推到近景，聚焦升温', '镜头缓慢后拉，近景拉到全景，孤独收束', '镜头环绕半圈，主体静止，背景流动', '手持跟拍，轻微晃动，纪实感', '镜头缓缓上升，俯瞰全景，情绪升华', '固定机位水平摇扫，从左向右串联空间，机位不动不前推', '横移轨道滑移，掠过细长前景形成视差，主体全程露出', '低角度仰拍，人物气场压满画面', '遮挡揭示：前景物移开后主体才露面', '希区柯克变焦：后退同时拉长焦，主体不变背景拉伸', '甩镜同向扫过，模糊帧接下一镜（换装换场景）'] },
        { key: 'shot', label: '景别焦段', options: ['中近景，50mm焦段感，机位与眼睛同高', '特写，85mm焦段感，浅景深', '全景，35mm焦段感，环境交代完整'] },
        { key: 'scene', label: '场景光影', variable: true, options: ['雨夜书店窗边，暖黄灯光与窗外冷蓝雨幕对照', '黄昏天台，逆光剪影，风中有漂浮的尘埃', '清晨街道，薄雾，路灯还没熄', '霓虹小巷，湿地面反光，蓝紫环境光', '雪后松林，清冷晨光，呼气成雾', '夏日稻田边，晚风吹动裙摆和稻浪'] },
        { key: 'dur', label: '时长节拍', options: ['5秒，1个动作，结尾留0.5秒呼吸停顿', '10秒，2个节拍：先动作后反应特写', '15秒，4个节拍：建立-动作-峰值-收束定格'] }
      ],
      build: function (s) {
        return '【景别】' + s.shot + '。\\n'
          + '【主体锁定】' + s.who + '，面部、发型、服装全程一致，不换脸不变装。\\n'
          + '【动作】' + s.action + '。\\n'
          + '【运镜】' + s.camera + '，运动平稳不漂移。\\n'
          + '【场景光影】' + s.scene + '，背景虚化，前景有轻微遮挡增加层次。\\n'
          + '【时长】' + s.dur + '。\\n'
          + '【负面词】面部一致，五指清晰，无多余手指，禁止抽搐、融化、多手，禁止镜头乱晃，一镜只用一个主运镜不叠加第二运镜，背景无招牌文字，无字幕无水印。';
      } },
    { id: 'cover', name: '封面标题', topicLabel: '你的具体选题（越具体，标题越准）', desc: '短视频封面+标题指令：3秒法则，一眼看懂，标题与第一帧同题。',
      tip: '用法：这条是给大模型（豆包/Kimi/ChatGPT等）的指令，粘过去它会回你封面大字+标题方案；底图提示词可再粘到即梦出图。',
      groups: [
        { key: 'topic', label: '内容类型', options: ['AI工具教程', '美食探店', '穿搭改造', '情感故事', '知识科普', '好物测评', '旅行攻略', '健身减脂', '亲子育儿'] },
        { key: 'hook', label: '钩子类型', options: ['大数字盘点', '痛点点名', '结果承诺', '对比反差', '悬念好奇', '身份代入'] },
        { key: 'subject', label: '封面主体', variable: true, options: ['人物近景占画面60%-80%，表情夸张，手指指向标题区', '单个实物居中大特写，背景干净', '改造前后效果拼贴，左右对照', '产品与使用场景同框，前景大主体'] },
        { key: 'color', label: '配色', options: ['黄荧光底+黑字', '米白底+深绿字', '蓝底+白黄字', '红底+白字', '深灰底+金字'] },
        { key: 'tone', label: '标题调性', options: ['口语直给，不标题党', '带一点悬念但能兑现', '金句感，适合收藏转发'] }
      ],
      build: function (s) {
        return '你是一位懂短视频平台规律的封面与标题编辑。我的内容类型是「' + s.topic + '」' + (s._topic ? '，具体选题是「' + s._topic + '」' : '') + '，钩子类型用「' + s.hook + '」，标题调性：' + s.tone + '。\\n'
          + '请输出：\\n'
          + '1）封面大字2行，每行不超过7个字，含一个数字或痛点词，其中一个词反白变色作唯一锚点；\\n'
          + '2）标题8条，覆盖数字盘点、悬念好奇、痛点共鸣、结果承诺、身份代入、对比反差、金句、热点借势，每条含具体信息、不标题党；\\n'
          + '3）标出最优3条并说明理由；\\n'
          + '4）封面底图提示词1条：竖版3:4，上方1/3留纯色空白放标题，下方2/3是' + s.subject + '，配色' + s.color + '，高对比，单主色，不生成文字和水印。\\n'
          + '约束：封面、标题、视频第一帧必须同题，第一帧直接兑现承诺；层级最多2级；大字避开底部文案区和右侧按钮区。';
      } },
    { id: 'script', name: '口播文案', topicLabel: '你的具体选题（一句话说清）', desc: '口播脚本指令：先字段表、再双角色互吵找钩子、最后成稿，去AI味。',
      tip: '用法：粘给大模型后，把你自己的真实素材补在它追问的地方。素材越真实，稿子越不像AI写的。',
      groups: [
        { key: 'topic', label: '选题方向', options: ['普通人用AI提效', '小店经营避坑', '新手做短视频', '省钱生活技巧', '职场沟通方法'] },
        { key: 'audience', label: '目标人群', options: ['刚上班1-3年的年轻人', '开小店的老板', '想做副业的上班族', '带娃的宝妈', '刚毕业的学生', '退休想学新技能的长辈', '自由职业者'] },
        { key: 'hook', label: '钩子类型', options: ['身份误判反差', '否定常识', '数字冲突', '痛点点名'] },
        { key: 'dur', label: '时长字数', options: ['30秒，约150字', '60秒，约300字', '90秒，约450字'] },
        { key: 'tone', label: '语气', variable: true, options: ['像朋友聊天，口语短句', '犀利直给，不绕弯', '温和治愈，娓娓道来'] }
      ],
      build: function (s) {
        return '你是短视频编导。选题方向：「' + s.topic + '」' + (s._topic ? '，具体选题：「' + s._topic + '」' : '') + '；目标人群：' + s.audience + '；钩子类型：' + s.hook + '；时长：' + s.dur + '；语气：' + s.tone + '。\\n'
          + '先不要直接写稿，按三步来：\\n'
          + '第一步字段表：标题3个、一个具体数字、一个对比冲突、痛点关键词、梗概一句、结尾金句一句。\\n'
          + '第二步双角色互吵：支持者 vs 挑剔用户吵5轮，挑最扎心一句作开头钩子、最有力反驳作中段反转。\\n'
          + '第三步口播稿：0-3秒钩子（前三行与目标人群有关，删寒暄）→问题→原因→方法（每段只解决一个问题）→结果→结尾回扣钩子并抛一个站队问题引评论。\\n'
          + '约束：一行一句的口语短句；删模板表达、空泛金句、整齐排比和重复总结；抽象词换成场景、动作、数字；不虚构我的经历，需要素材时先问我。\\n'
          + '输出格式：分段提词稿｜字幕分行（每屏不超过两行，数字和冲突词标注放大）｜画面提示（与口播一一对应）｜备选钩子3条。';
      } },
    { id: 'music', name: 'AI 音乐', desc: '原创歌曲提示词：1个主曲风+BPM写死+配器主次+人声去AI味，Style英文、歌词中文分开填。',
      tip: '用法：Style 段粘到 Suno 等音乐工具的风格栏，歌词骨架粘到歌词栏再填词。只做原创，不模仿真人声线、不翻唱未授权歌曲。',
      topicLabel: '歌曲主题 / 钩子句（副歌最想让人记住的一句）',
      groups: [
        { key: 'genre', label: '主曲风', options: ['Mandopop, Pop Ballad', 'R&B, Soulful', 'Folk, Acoustic', 'Synthwave, Retro', 'Lo-fi, Chill', 'Guofeng, Chinese Traditional Fusion'] },
        { key: 'bpm', label: 'BPM（写死数字）', options: ['78 BPM', '92 BPM', '100 BPM', '112 BPM', '126 BPM'] },
        { key: 'vocal', label: '人声', options: ['Female Vocals, Warm, Slightly Breathy, Clear Diction', 'Male Vocals, Low, Slightly Raspy, Laid-back', 'Female Vocals, Bright, Powerful Chorus', 'Male Vocals, Gentle, Storytelling'] },
        { key: 'inst', label: '配器主次', variable: true, options: ['Piano Lead, Strings and Pad Supportive, Light Drums', 'Acoustic Guitar Lead, Harmonica Supportive, Soft Percussion', 'Synth Arpeggio Lead, Deep Bass Supportive, Electronic Drums', 'Guzheng and Pipa Lead, Strings Supportive, Chinese Percussion'] },
        { key: 'mood', label: '情绪', options: ['Nostalgic, Healing', 'Lonely, Late Night', 'Uplifting, Hopeful', 'Bittersweet, Rainy'] },
        { key: 'mix', label: '混音与段落', options: ['Clean Dry Vocals, Minimal Reverb, Dynamic Build, Verse Sparse, Chorus Fuller with Harmonies', 'Wide Reverb, Dreamy, Slow Build to Big Chorus', 'Groovy, Syncopated, Laid-back Groove, Chorus Hook Repeats'] }
      ],
      build: function (s) {
        return '【Style 风格栏（英文）】\\n'
          + s.genre + ', ' + s.bpm + ', ' + s.vocal + ', Natural, Emotive, Human-like, ' + s.mood + ', ' + s.inst + ', ' + s.mix + '.\\n'
          + 'Exclude: heavy, distorted, overly electronic, perfect pitch, excessive reverb, robotic vocals.\\n\\n'
          + '【歌词骨架（中文短句，一行一句，避生僻多音字）】\\n'
          + (s._topic ? '主题/钩子句：「' + s._topic + '」\\n' : '')
          + '[Verse] 4行叙事短句，同韵，画面具体\\n[Pre-Chorus] 2行抬升，情绪往上走\\n[Chorus] 钩子句重复2次 + 2行延展，句式短、韵脚统一\\n[Bridge] 2行降配器，换个角度说\\n[Chorus] 钩子收尾\\n[Outro] 钩子半句，留余味\\n'
          + '约束：主歌克制、副歌爆发；制作说明不进歌词正文；原创词曲，不模仿任何真人声线。';
      } },
    { id: 'drama', name: 'AI短剧分镜', topicLabel: '故事梗概 / 主角冲突（一句话说清）', desc: '短剧编导指令：资产包先行、三幕结构、逐镜分镜表，一致性靠资产不靠形容词。',
      tip: '用法：这条是给大模型的编导指令，粘过去先拿到资产包和第一集分镜表；每镜再用「视频分镜」场景细化成单镜提示词，先跑5秒单镜验证再拼长。',
      groups: [
        { key: 'genre', label: '题材类型', options: ['都市逆袭', '古风权谋', '悬疑反转', '甜宠拉扯', '武侠江湖', '科幻末世'] },
        { key: 'format', label: '规格集数', options: ['单集60秒，约12-15镜', '单集90秒，约18-22镜', '3集连载，每集60秒，集尾留悬念', '15秒预告片，5镜高密度'] },
        { key: 'conflict', label: '核心冲突', options: ['身份误判，当众被低估后反转', '目标受阻，每集一个新障碍', '秘密将曝光，倒计时压迫', '双强对峙，立场不可调和'] },
        { key: 'style', label: '画风定调', variable: true, options: ['真人写实，电影光影，冷暖对照', '3D国漫CG，精致厚涂', '复古港风胶片，暖黄颗粒', '极简高级，留白构图，低饱和'] },
        { key: 'line', label: '台词风格', options: ['台词短促带呼吸气口，一句一镜', '金句收尾，每集一句可传播台词', '少台词，靠动作和反应推进'] }
      ],
      build: function (s) {
        return '你是AI短剧编导兼分镜师。题材：「' + s.genre + '」；规格：' + s.format + '；核心冲突：' + s.conflict + '；画风：' + s.style + '；台词风格：' + s.line + '。' + (s._topic ? '\\n故事梗概/主角冲突：「' + s._topic + '」' : '') + '\\n'
          + '按顺序输出，不要跳步：\\n'
          + '1）资产包先行：人物表（每人不超过150字：年龄气质+一个记忆点+发型服装锁定句）、每人三视图/定妆图提示词、场景资产清单、色卡与光源定调；多人同框备站位说明。\\n'
          + '2）三幕结构（25/50/25）：开场与结局镜像，幕间有推动事件；先审查主角冲突与目标是否成立，不成立先改。\\n'
          + '3）分集大纲：每集约600字，集尾留悬念钩子。\\n'
          + '4）第一集逐镜分镜表，每镜一行：镜号｜时长（文戏3-5秒，动作单动作2-3秒）｜景别机位运镜路线｜主体站位（引用资产编号）｜动作节拍（起势-过程-多停半秒-反应）｜微表情与目光落点｜台词一句（落在反应镜，带呼吸、气口、重音、尾音，防念稿）｜音效｜转场｜一致性锚点。\\n'
          + '约束：一镜一个主动作、一个主运镜；面部/发型/服装三锁定每镜复述；转场用遮挡暗帧或同向甩镜拼接；先给5秒单镜验证清单再拼长片；负面：崩脸、多手、融化、抽搐、背景招牌文字、字幕水印。先只输出资产包+分集大纲+第一集分镜表，我确认后再继续下一集。';
      } },
    { id: 'cinema', name: '电影叙事图', topicLabel: '人物 / 故事一句话（可选，越具体越有戏）', desc: '电影剧照感叙事图：一个定格瞬间讲故事，静的人对动的环境，先想性格再配场景。',
      tip: '用法：粘到即梦图片生成，比例选 16:9 宽银幕。觉得画面太满就删一组标签——框架是用来查漏的，不是全填的。',
      groups: [
        { key: 'moment', label: '定格瞬间', variable: true, options: ['雨夜书店窗边，指尖在起雾的玻璃上划出一道痕', '末班车站台，提着行李箱望向隧道深处', '天台边缘，风把衣摆吹起，手里攥着一张车票', '老巷口撑伞回头，路灯在雨里晕开', '海边礁石上坐着，鞋放在一旁，浪打湿裤脚'] },
        { key: 'dynamic', label: '标志物动态', options: ['衣摆与发丝被风带起，方向一致', '水珠从伞沿连成线滴落', '手里的纸页被风掀起一角', '围巾尾端飘起，人物一动不动'] },
        { key: 'particle', label: '环境粒子', variable: true, options: ['雨幕与雾气', '漂浮尘埃在光束里可见', '落叶纷飞', '雪花缓慢落下', '无粒子，空气干净克制'] },
        { key: 'light', label: '光线结构', options: ['侧逆光勾出轮廓，冷基调被一处暖光打破', '逆光剪影，人物近乎全黑，边缘一圈金边', '窗边自然光，明暗交界落在半张脸上', '霓虹环境光，蓝紫光打在侧脸，湿地面反光'] },
        { key: 'color', label: '色彩基调', options: ['冷蓝灰基调，一点暖黄作锚点', '低饱和青橙，电影调色', '黑白灰极简，只留一个红色小物', '暖黄复古，胶片褪色感'] },
        { key: 'frame', label: '构图层次', options: ['宽银幕构图，人物偏一侧，大面积留白', '前景遮挡虚化，中景人物，背景纵深三层', '人物很小，环境占大半，孤独感拉满'] }
      ],
      build: function (s) {
        return '超写实电影剧照，定格瞬间：' + s.moment + '。' + (s._topic ? '\\n人物与故事：' + s._topic + '。' : '') + '\\n'
          + '标志物动态：' + s.dynamic + '；环境粒子：' + s.particle + '。\\n'
          + '光线结构：' + s.light + '。\\n'
          + '色彩基调：' + s.color + '。\\n'
          + '构图：' + s.frame + '，前景-中景-背景三层景深，浅景深，胶片颗粒。\\n'
          + '动态反差：人物静，环境动；表情克制，不看镜头，真实皮肤质感。\\n'
          + '负面词：不要磨皮，不要网红脸，不要塑料感，不要过度对称，背景无招牌文字，无字无水印。';
      } }
  ];

  function $(id) { return document.getElementById(id); }
  var sceneIdx = 0;
  var state = {}; // sceneId -> { groupKey: [selected options] }

  function defaults(scene) {
    var st = {};
    scene.groups.forEach(function (g) {
      st[g.key] = g.multi ? g.options.slice(0, 3) : [g.options[0]];
    });
    return st;
  }
  SCENES.forEach(function (sc) { state[sc.id] = defaults(sc); });

  function setStatus(msg, isErr) {
    var el = $('status');
    el.textContent = msg || '';
    el.className = 'status' + (isErr ? ' err' : '');
  }

  function renderScenes() {
    $('scenes').innerHTML = SCENES.map(function (sc, i) {
      return '<button type="button" class="scene-btn" data-i="' + i + '" aria-pressed="' + (i === sceneIdx) + '">' + sc.name + '</button>';
    }).join('');
    Array.prototype.forEach.call($('scenes').children, function (btn) {
      btn.addEventListener('click', function () {
        sceneIdx = Number(btn.getAttribute('data-i'));
        renderScenes(); renderGroups(); generate(false);
      });
    });
  }

  function renderGroups() {
    var scene = SCENES[sceneIdx];
    $('scene-desc').textContent = scene.desc;
    $('topic-field').hidden = !scene.topicLabel;
    if (scene.topicLabel) $('topic-label').textContent = scene.topicLabel;
    $('tip').textContent = scene.tip;
    $('groups').innerHTML = scene.groups.map(function (g) {
      var chips = g.options.map(function (opt) {
        var on = state[scene.id][g.key].indexOf(opt) >= 0;
        return '<button type="button" class="chip" data-g="' + g.key + '" data-v="' + opt.replace(/"/g, '&quot;') + '" aria-pressed="' + on + '">' + opt + '</button>';
      }).join('');
      return '<div class="group"><h3>' + g.label
        + (g.variable ? '<span class="var-tag">变量段 · 换一套只换这里</span>' : '')
        + '</h3><div class="chips">' + chips + '</div></div>';
    }).join('');
    Array.prototype.forEach.call($('groups').querySelectorAll('.chip'), function (chip) {
      chip.addEventListener('click', function () {
        var g = scene.groups.filter(function (x) { return x.key === chip.getAttribute('data-g'); })[0];
        var v = chip.getAttribute('data-v');
        var sel = state[scene.id][g.key];
        if (g.multi) {
          var at = sel.indexOf(v);
          if (at >= 0) { if (sel.length > 1) sel.splice(at, 1); } else sel.push(v);
        } else {
          state[scene.id][g.key] = [v];
        }
        renderGroups(); generate(false);
      });
    });
  }

  function generate(announce) {
    var scene = SCENES[sceneIdx];
    var s = {};
    scene.groups.forEach(function (g) {
      var sel = state[scene.id][g.key];
      s[g.key] = g.multi ? sel.slice() : sel[0];
    });
    s._topic = $('topic').value.trim();
    var text = scene.build(s);
    var extra = $('custom').value.trim();
    if (extra) text += '\\n补充：' + extra + '。';
    $('out').value = text;
    if (announce) setStatus('已生成，共 ' + text.length + ' 字，复制后粘到对应工具即可。', false);
    return text;
  }

  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  $('make').addEventListener('click', function () { generate(true); });
  $('custom').addEventListener('input', function () { generate(false); });
  $('topic').addEventListener('input', function () { generate(false); });
  $('random').addEventListener('click', function () {
    var scene = SCENES[sceneIdx];
    scene.groups.forEach(function (g) {
      if (g.multi) {
        var shuffled = g.options.slice().sort(function () { return Math.random() - 0.5; });
        state[scene.id][g.key] = shuffled.slice(0, 2 + Math.floor(Math.random() * 3));
      } else {
        state[scene.id][g.key] = [pick(g.options)];
      }
    });
    renderGroups(); generate(false);
    setStatus('已随机一套示例，不满意再点一次。', false);
  });
  $('swap').addEventListener('click', function () {
    var scene = SCENES[sceneIdx];
    var changed = 0;
    scene.groups.forEach(function (g) {
      if (!g.variable) return;
      var cur = state[scene.id][g.key][0];
      var pool = g.options.filter(function (o) { return o !== cur; });
      if (pool.length) { state[scene.id][g.key] = [pick(pool)]; changed++; }
    });
    renderGroups(); generate(false);
    setStatus(changed ? '已换变量段，人物和骨架保持不变。' : '这个场景没有可换的变量段。', false);
  });
  $('copy').addEventListener('click', function () {
    var text = generate(false);
    function done(ok) {
      if (ok) pushHist(snapshot(false));
      setStatus(ok ? '提示词已复制，去粘贴吧。' : '复制失败，请长按/全选结果框手动复制。', !ok);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { done(true); }, function () { fallback(); });
    } else fallback();
    function fallback() {
      var out = $('out');
      out.focus(); out.select();
      try { done(document.execCommand('copy')); } catch (e) { done(false); }
    }
  });


  var LS_KEY = 'bt-prompt-history-v1';
  function loadHist() { try { return JSON.parse(localStorage.getItem(LS_KEY) || '[]'); } catch (e) { return []; } }
  function saveHist(list) { try { localStorage.setItem(LS_KEY, JSON.stringify(list.slice(0, 30))); } catch (e) {} }
  function snapshot(fav) {
    var scene = SCENES[sceneIdx];
    return { scene: scene.id, name: scene.name, text: generate(false),
      sel: JSON.parse(JSON.stringify(state[scene.id])),
      topic: $('topic').value, custom: $('custom').value, fav: !!fav, ts: Date.now() };
  }
  function pushHist(item) {
    var list = loadHist().filter(function (x) { return x.text !== item.text; });
    list.unshift(item); saveHist(list); renderHist();
  }
  function esc(t) { return t.replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  function renderHist() {
    var list = loadHist();
    if (!list.length) { $('hist-list').innerHTML = '<p class="hist-empty">还没有收藏。生成一条满意的，点「收藏此条」存下来，下次一键恢复。</p>'; return; }
    $('hist-list').innerHTML = list.map(function (x, i) {
      return '<div class="hist-item"><div class="meta"><span class="tag">' + (x.fav ? '★ ' : '') + esc(x.name) + '</span>'
        + '<div class="txt">' + esc(x.text.split('\\n')[0]) + '</div></div>'
        + '<button type="button" class="mini" data-act="restore" data-i="' + i + '">恢复</button>'
        + '<button type="button" class="mini" data-act="del" data-i="' + i + '">删除</button></div>';
    }).join('');
    Array.prototype.forEach.call($('hist-list').querySelectorAll('.mini'), function (btn) {
      btn.addEventListener('click', function () {
        var list2 = loadHist(); var item = list2[Number(btn.getAttribute('data-i'))];
        if (!item) return;
        if (btn.getAttribute('data-act') === 'del') { list2.splice(Number(btn.getAttribute('data-i')), 1); saveHist(list2); renderHist(); return; }
        var idx = SCENES.map(function (x) { return x.id; }).indexOf(item.scene);
        if (idx >= 0) { sceneIdx = idx; state[item.scene] = item.sel; }
        $('topic').value = item.topic || ''; $('custom').value = item.custom || '';
        renderScenes(); renderGroups(); generate(false);
        setStatus('已恢复这一条，可以继续改或直接复制。', false);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });
  }
  $('fav').addEventListener('click', function () { pushHist(snapshot(true)); setStatus('已收藏到本机，下次打开还在。', false); });
  $('share').addEventListener('click', function () {
    var scene = SCENES[sceneIdx];
    var idx = scene.groups.map(function (g) {
      return state[scene.id][g.key].map(function (v) { return g.options.indexOf(v); }).join('.');
    }).join('-');
    var url = location.origin + '/prompt?s=' + scene.id + '&v=' + idx
      + ($('topic').value.trim() ? '&t=' + encodeURIComponent($('topic').value.trim()) : '')
      + ($('custom').value.trim() ? '&c=' + encodeURIComponent($('custom').value.trim()) : '');
    function done(ok) { setStatus(ok ? '分享链接已复制，朋友打开就是这一套选择。' : '复制失败，链接：' + url, !ok); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(function () { done(true); }, function () { done(false); });
    } else done(false);
  });
  (function restoreFromUrl() {
    try {
      var q = new URLSearchParams(location.search);
      var sid = q.get('s'); if (!sid) return;
      var idx = SCENES.map(function (x) { return x.id; }).indexOf(sid);
      if (idx < 0) return;
      sceneIdx = idx;
      var v = (q.get('v') || '').split('-');
      SCENES[idx].groups.forEach(function (g, gi) {
        if (!v[gi]) return;
        var vals = v[gi].split('.').map(function (n) { return g.options[Number(n)]; }).filter(Boolean);
        if (vals.length) state[sid][g.key] = g.multi ? vals : [vals[0]];
      });
      if (q.get('t')) $('topic').value = q.get('t');
      if (q.get('c')) $('custom').value = q.get('c');
    } catch (e) {}
  })();

  renderScenes(); renderGroups(); generate(false); renderHist();
})();
</script>
</body>
</html>`;
}



/* ---------- 科技/AI（/ai）：工具导航 + 每日精选 + 雷达解读 + 学习日志 + 对比表 ---------- */
const AI_PICKS = [
  { tag: 'Agent 编排', title: '用自己的订阅跑一队 AI bot', text: '多个编码 Agent 并行干活、统一调度，是本周开源榜最热的方向。看点不在模型更强，而在编排和成本控制。' },
  { tag: 'AI 技能包', title: '把方法论打包成可复用技能', text: '设计、写作、运镜这类经验被写成技能文件，Agent 加载就能用。经验资产化，比一次性提示词更值钱。' },
  { tag: '信息获取', title: '让 Agent 读全网公开信息', text: '一个 CLI 读社交、视频、代码平台的公开内容，零 API 费。信息差工具，但要注意平台规则和登录态风险。' },
  { tag: '文档解析', title: 'PDF 转 Markdown 本地跑', text: 'MinerU 这类本地解析工具把文档变成 Agent 能读的 Markdown，不上传、不付费，适合喂资料库。' },
  { tag: '视频提示词', title: '运镜先分物理类型再写词', text: '摇、横移、推拉、变焦是四种不同运动，写错必漂。先按情绪选镜位，再套模板加防偏离负面词。' },
  { tag: '角色一致性', title: '锚点句锁定同一张脸', text: '固定骨相句 + 一处精确位置的痣作 ID，只换服装发型不换脸。AI 漫剧和短剧的刚需解法。' },
  { tag: '提示词系统', title: '从设定图到口播的全链路', text: '人物设定、视频分镜、封面标题、口播文案、AI 音乐串成一条链，每步有模板和检查清单。' },
  { tag: '新闻雷达', title: '个人 AI 新闻雷达：少噪音多信号', text: '用 AI 过滤信息流，只留值得看的。本站雷达页就是这个思路的开源版实践。' },
  { tag: '电脑操作', title: 'Agent 开始操作桌面和浏览器', text: '能点鼠标、开终端、填表单的 Agent 正在成熟。效率高，但权限边界和误操作防护必须先设计好。' },
  { tag: '免费算力', title: '无卡免费 AI 的正确打开方式', text: 'Cloudflare Workers AI 每天免费额度、智谱 GLM 免费模型、Groq 免费层——先免费跑通，再谈付费。' },
  { tag: '剪辑节奏', title: '前 0.5 秒先给结果帧', text: '短视频钩子前置：先闪结果再讲过程，字幕逐字放大关键词，声音先行。留存靠结构不靠运气。' },
  { tag: '审美', title: '高级感来自减法', text: '大留白、克制配色、细线分隔、字体层级。AI 出图和做站都一样，先删到不能再删。' },
  { tag: '开源趋势', title: 'Python 仍是 AI 开源主力语言', text: '本周热门榜大半是 Python 项目，Agent、文档、信息类工具扎堆。学 AI 先把 Python 和 API 用熟。' },
  { tag: '合规边界', title: '原创和授权是 AI 创作的底线', text: '不翻唱未授权歌曲、不克隆真人嗓音、不卖账号和 API。能长期跑的项目，先把合规做在前面。' },
  { tag: '办公效率', title: 'AI 做 PPT：先看免费额度刷不刷新', text: 'Gamma 注册送额度但不刷新、导出带徽标；Slidesgo 每月 3 份免费。选工具先看额度机制和导出限制，别只看演示效果。' },
  { tag: '内容运营', title: '工具导航按场景分，不按品牌堆', text: '用户搜的是「做PPT」「写代码」这类任务词。分类只定一个主轴（场景），免费情况和别名做标签，搜索才找得到。' },
];

function aiHtml(nonce) {
  const dstr = new Date().toLocaleDateString('zh-CN', { timeZone: 'Asia/Shanghai' });
  let seed = 0; for (let i = 0; i < dstr.length; i++) seed = (seed * 31 + dstr.charCodeAt(i)) >>> 0;
  const picks = [0, 1, 2].map(k => AI_PICKS[(seed + k * 5) % AI_PICKS.length]);
  const picksHtml = picks.map(p =>
    '<article class="pick"><p class="tag">' + esc(p.tag) + '</p><h3>' + esc(p.title) + '</h3><p>' + esc(p.text) + '</p></article>').join('');
  const tools = [
    ['对话', [['DeepSeek', 'https://www.deepseek.com', '免费', '对话 写文案 写代码 推理 查资料 deepseek'], ['豆包', 'https://www.doubao.com', '免费', '对话 写文案 做图 语音 doubao'], ['Kimi', 'https://www.kimi.com', '免费', '对话 长文档 查资料 写文案'], ['通义千问', 'https://tongyi.aliyun.com', '免费', '对话 写代码 写文案 qwen tongyi'], ['ChatGPT', 'https://chatgpt.com', '免费层', '对话 写文案 写代码 做图'], ['Claude', 'https://claude.ai', '免费层', '对话 写代码 长文档 写文案'], ['Gemini', 'https://gemini.google.com', '免费层', '对话 查资料 做图']]],
    ['编程', [['Cursor', 'https://cursor.com', '免费层', '写代码 编程 Agent'], ['GitHub Copilot', 'https://github.com/features/copilot', '付费为主', '写代码 编程 补全'], ['通义灵码', 'https://tongyi.aliyun.com/lingma', '免费', '写代码 编程 补全']]],
    ['办公', [['Gamma', 'https://gamma.app', '免费额度', '做ppt 演示文稿 幻灯片 汇报 deck'], ['Slidesgo', 'https://slidesgo.com', '免费额度', '做ppt 模板 演示文稿 幻灯片']]],
    ['图像', [['即梦', 'https://jimeng.jianying.com', '免费额度', '做图 生图 封面 角色设定 jimeng'], ['Midjourney', 'https://www.midjourney.com', '付费', '做图 生图 插画']]],
    ['视频', [['可灵', 'https://klingai.com', '免费额度', '做视频 运镜 短剧 kling'], ['即梦视频', 'https://jimeng.jianying.com', '免费额度', '做视频 运镜 短剧']]],
    ['搜索', [['Perplexity', 'https://www.perplexity.ai', '免费层', '查资料 搜索 出处'], ['秘塔 AI 搜索', 'https://metaso.cn', '免费', '查资料 搜索 出处 metaso']]],
    ['音频', [['Suno', 'https://suno.com', '免费额度', '做音乐 歌曲 配乐']]],
  ];
  const toolsHtml = tools.map(([cat, items]) =>
    '<div class="tool-row" data-cat="' + cat + '"><span class="tool-cat">' + cat + '</span><span class="tool-links">'
    + items.map(([name, url, free, kw]) => '<span class="tool" data-search="' + esc((name + ' ' + cat + ' ' + (kw || '')).toLowerCase()) + '" data-free="' + (free.indexOf('付费') === 0 ? '0' : '1') + '"><a href="' + url + '" target="_blank" rel="noopener">' + name + '<small>' + free + '</small></a><button class="fav" type="button" data-fav="' + esc(name) + '" aria-label="收藏 ' + esc(name) + '">☆</button></span>').join('')
    + '</span></div>').join('');
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>${headMeta({
    title: 'AI工具导航 · 按任务找免费AI工具 · Bt 的小站',
    description: '按任务找 AI 工具：写文案、写代码、做PPT、做图、做视频、查资料、做音乐，标注免费情况；附每日精选、雷达解读与工具对比。',
    path: '/ai',
  })}
<style nonce="${nonce}">${baseCss}
.page-head{padding:88px 0 8px}h1{font-size:clamp(34px,5vw,48px);font-weight:600;letter-spacing:.03em}
.sub{color:var(--muted);margin-top:10px;max-width:40em}
section.block{padding:56px 0 8px;border-top:1px solid var(--border);margin-top:56px}
section.block h2{font-size:15px;font-weight:600;letter-spacing:.28em;color:var(--gold);margin-bottom:14px}
section.block .sub{margin-bottom:32px;font-size:15px}
.pick-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:40px 48px}
.pick{border-top:1px solid var(--border);padding:24px 0 0}
.pick .tag{color:var(--gold);font-size:12px;letter-spacing:.2em}
.pick h3{font-size:18px;font-weight:600;margin:10px 0}
.pick p{color:var(--muted);font-size:15px}
.tool-row{display:flex;gap:24px;padding:16px 0;border-bottom:1px solid var(--border);align-items:baseline}
.tool-cat{color:var(--gold);font-size:13px;letter-spacing:.2em;flex:none;width:3.5em}
.tool-links{display:flex;flex-wrap:wrap;gap:8px 28px}
.tool-links a{text-decoration:none;font-weight:500;min-height:32px;display:inline-flex;align-items:center;gap:6px}
.tool-links small{color:var(--faint);font-size:12px;font-weight:400}
.log{list-style:none}
.log li{display:flex;gap:24px;padding:14px 0;border-bottom:1px solid var(--border)}
.log time{color:var(--faint);font-size:13px;flex:none;font-variant-numeric:tabular-nums;padding-top:2px}
.log p{color:var(--muted);font-size:15px}.log b{color:var(--text);font-weight:600}
table{width:100%;border-collapse:collapse;font-size:15px}
th{color:var(--gold);font-size:13px;letter-spacing:.16em;text-align:left;font-weight:600;padding:12px 16px 12px 0;border-bottom:1px solid var(--border)}
td{color:var(--muted);padding:14px 16px 14px 0;border-bottom:1px solid var(--border);vertical-align:top}
td:first-child{color:var(--text);font-weight:600;white-space:nowrap}
.crumb{color:var(--faint);font-size:13px;padding-top:28px}.crumb a{color:var(--muted);text-decoration:none}
.tool{display:inline-flex;align-items:center;gap:2px}.tool .fav{background:none;border:0;color:var(--faint);cursor:pointer;font-size:15px;min-width:32px;min-height:32px}
.tool .fav.on{color:var(--gold)}
.tool-search{display:flex;gap:16px;flex-wrap:wrap;align-items:center;margin-bottom:20px}
.tool-search input{background:transparent;border:1px solid var(--border);color:var(--text);padding:12px 16px;font:inherit;min-height:48px;flex:1;min-width:200px;border-radius:2px}
.tool-search label{color:var(--muted);font-size:14px;display:inline-flex;gap:8px;align-items:center;min-height:44px}
@media (max-width:640px){.tool-row{flex-direction:column;gap:6px}.log li{flex-direction:column;gap:2px}td:first-child{white-space:normal}}
</style></head>
<body>
<a class="skip" href="#main">跳到主要内容</a>
${siteHeader('ai')}
<main id="main" class="wrap">
  <nav class="crumb" aria-label="面包屑"><a href="/">主页</a> / AI工具导航</nav>
  <div class="page-head"><h1>AI 工具导航</h1>
  <p class="sub">按任务找工具，不按品牌猜。搜索「做视频」「写代码」这类任务词，或只看免费；☆ 收藏只存在你的浏览器。每日精选按日期轮换，不是实时新闻；实时数据看<a href="/radar">雷达页</a>，今天的简报在<a href="/daily">/daily</a>。</p></div>

  <section class="block" aria-labelledby="pick-h">
    <h2 id="pick-h">每日 AI 精选 · ${esc(dstr)}</h2>
    <p class="sub">从精选池按日期轮换 3 条，明天换新。</p>
    <div class="pick-grid">${picksHtml}</div>
  </section>

  <section class="block" aria-labelledby="tools-h">
    <h2 id="tools-h">AI 工具导航</h2>
    <p class="sub">常用工具一页直达。免费情况为大致标注，以各官网当前政策为准。指南：<a href="/guide/free-ai-tools">不用绑卡的免费 AI 工具清单</a>。</p>
    <div class="tool-search">
      <input id="tool-q" type="search" placeholder="按任务搜：做视频 / 写代码 / 查资料…" aria-label="按任务搜索工具">
      <label><input id="tool-free" type="checkbox">只看免费/免费层</label>
      <span id="tool-count" aria-live="polite"></span>
    </div>
    <div id="tool-list">${toolsHtml}</div>
  </section>

  <section class="block" aria-labelledby="prompt-h">
    <h2 id="prompt-h">AI 提示词工具</h2>
    <p class="sub">本站自研：选场景、点标签，一键拼装可直接粘贴的提示词，本地运行不上传。</p>
    <div class="pick-grid">
      <article class="pick"><p class="tag">8 个场景</p><h3>提示词拼装器</h3><p>人物设定图、真人写真、视频分镜、封面标题、口播文案、AI 音乐、AI 短剧分镜、电影叙事图。</p><p style="margin-top:12px"><a href="/prompt">打开 /prompt →</a></p></article>
      <article class="pick"><p class="tag">小工具</p><h3>实验室</h3><p>配色方案生成器、强密码生成器等本地小工具。</p><p style="margin-top:12px"><a href="/lab">打开 /lab →</a></p></article>
      <article class="pick"><p class="tag">实时数据</p><h3>热门软件雷达</h3><p>GitHub Trending 本周榜 Top10 实时抓取，带看点解读和搜索筛选。</p><p style="margin-top:12px"><a href="/radar">打开 /radar →</a></p></article>
    </div>
  </section>

  <section class="block" aria-labelledby="radar-h">
    <h2 id="radar-h">雷达解读</h2>
    <p class="sub">从本周热门榜读出的三条线，实时榜单见雷达页。</p>
    <div class="pick-grid">
      <article class="pick"><p class="tag">主线一</p><h3>Agent 在干活</h3><p>编排、遥控、电脑操作类项目霸榜，竞争从「模型多强」转向「谁能把活干完」。</p></article>
      <article class="pick"><p class="tag">主线二</p><h3>技能在打包</h3><p>设计、写作等经验被写成技能文件分发，方法论本身成为可复用资产。</p></article>
      <article class="pick"><p class="tag">主线三</p><h3>信息在聚合</h3><p>读全网、过滤噪音的工具走红，信息获取成本被 AI 压到接近零。</p></article>
    </div>
  </section>

  <section class="block" aria-labelledby="log-h">
    <h2 id="log-h">AI 学习日志</h2>
    <p class="sub">Muse 成长舱摘要：每天学一个主题，观察、练习、复盘。</p>
    <ul class="log">
      <li><time>2026-12-31</time><p><b>提示词系统 v6</b>——32 种运镜物理分类、情绪选镜表、防漂移负面词，单镜 5 秒验证法。</p></li>
      <li><time>2026-12-31</time><p><b>审美品味</b>——高级感来自减法：留白、克制配色、细线分隔，本站视觉即练习成果。</p></li>
      <li><time>2026-12-31</time><p><b>剪辑进阶</b>——0.5 秒预钩子、字幕逐字编排、声音先行、精确切点。</p></li>
      <li><time>2027-01-01</time><p><b>自动化工作流</b>——先理顺流程再上 AI，去重和重试要设计在前面。</p></li>
      <li><time>2027-01-02</time><p><b>短视频节奏与切点</b>——今日学习主题，学完更新到这里。</p></li>
      <li><time>2027-01-02</time><p><b>工具导航运营</b>——分类单轴按场景、搜索支持别名、定期查死链；本站补上办公类（做PPT）与别名关键词。</p></li>
    </ul>
  </section>

  <section class="block" aria-labelledby="cmp-h">
    <h2 id="cmp-h">工具对比小表</h2>
    <p class="sub">按场景选工具的粗粒度参考，免费额度以官网为准。</p>
    <table>
      <thead><tr><th>场景</th><th>优先试</th><th>免费情况</th><th>备注</th></tr></thead>
      <tbody>
        <tr><td>日常对话</td><td>DeepSeek / 豆包 / Kimi</td><td>免费</td><td>中文好，无需绑卡</td></tr>
        <tr><td>编程助手</td><td>Cursor / 通义灵码</td><td>免费层</td><td>重度使用再考虑付费</td></tr>
        <tr><td>AI 生图</td><td>即梦</td><td>每日免费额度</td><td>配合本站提示词拼装器</td></tr>
        <tr><td>AI 视频</td><td>可灵 / 即梦视频</td><td>免费额度有限</td><td>先单镜验证再批量生成</td></tr>
        <tr><td>AI 做 PPT</td><td>Gamma / Slidesgo</td><td>免费额度</td><td>Gamma 额度不刷新、导出带徽标；Slidesgo 每月 3 份</td></tr>
        <tr><td>AI 搜索</td><td>秘塔 / Perplexity</td><td>免费 / 免费层</td><td>带出处，适合查证</td></tr>
        <tr><td>提示词</td><td>本站 /prompt</td><td>完全免费</td><td>本地拼装，不上传</td></tr>
      </tbody>
    </table>
    <p class="sub" style="margin-top:24px">延伸阅读：<a href="/guide/ai-video-prompt">AI 视频运镜提示词怎么写</a> · <a href="/guide/character-consistency">AI 角色一致性怎么做</a> · <a href="/daily">今日简报</a> · <a href="/prompt">提示词拼装器</a></p>
  </section>
</main>
${siteFooter}
<script nonce="${nonce}">
(function(){
  var q=document.getElementById('tool-q'),free=document.getElementById('tool-free'),
      count=document.getElementById('tool-count'),tools=[].slice.call(document.querySelectorAll('.tool')),
      rows=[].slice.call(document.querySelectorAll('.tool-row'));
  var favs=[];try{favs=JSON.parse(localStorage.getItem('bt-tool-favs')||'[]')}catch(e){}
  function paintFavs(){document.querySelectorAll('.fav').forEach(function(b){
    var on=favs.indexOf(b.dataset.fav)>-1;b.textContent=on?'★':'☆';b.classList.toggle('on',on);});}
  document.querySelectorAll('.fav').forEach(function(b){b.addEventListener('click',function(){
    var i=favs.indexOf(b.dataset.fav);if(i>-1)favs.splice(i,1);else favs.push(b.dataset.fav);
    try{localStorage.setItem('bt-tool-favs',JSON.stringify(favs))}catch(e){}paintFavs();});});
  function apply(){var kw=q.value.trim().toLowerCase(),n=0;
    tools.forEach(function(t){var show=(!kw||t.dataset.search.indexOf(kw)>-1)&&(!free.checked||t.dataset.free==='1');
      t.style.display=show?'':'none';if(show)n++;});
    rows.forEach(function(r){var any=[].some.call(r.querySelectorAll('.tool'),function(t){return t.style.display!=='none'});
      r.style.display=any?'':'none';});
    count.textContent=n+' 个工具';}
  q.addEventListener('input',apply);free.addEventListener('change',apply);
  var task=new URLSearchParams(location.search).get('task');if(task)q.value=task;
  paintFavs();apply();
})();
</script>
</body></html>`;
}

/* ---------- 每日简报 / 长尾指南 / RSS / llms.txt（v10 新增） ---------- */
// 学热门站的系统：每日榜单给回访理由（Product Hunt/HN 日报），
// Hub-Spoke 长尾指南承接搜索（目录站），精简 sitemap 只收高质量页，不铺薄页。
function shanghaiDate(offsetDays = 0) {
  const now = new Date(Date.now() + offsetDays * 86400000);
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(now);
  return parts; // YYYY-MM-DD
}
function picksForDate(dateStr) {
  let seed = 0;
  for (let i = 0; i < dateStr.length; i++) seed = (seed * 31 + dateStr.charCodeAt(i)) >>> 0;
  return [0, 1, 2].map(k => AI_PICKS[(seed + k * 5) % AI_PICKS.length]);
}
function crumbHtml(label) {
  return '<nav class="crumb" aria-label="面包屑"><a href="/">主页</a> / ' + esc(label) + '</nav>';
}
const crumbCss = '.crumb{color:var(--faint);font-size:13px;padding-top:28px}.crumb a{color:var(--muted);text-decoration:none}'
  + '.page-head{padding:56px 0 8px}h1{font-size:clamp(32px,5vw,46px);font-weight:600;letter-spacing:.03em;line-height:1.25}'
  + '.sub{color:var(--muted);margin-top:12px;max-width:42em}'
  + 'section.block{padding:48px 0 8px;border-top:1px solid var(--border);margin-top:48px}'
  + 'section.block h2{font-size:15px;font-weight:600;letter-spacing:.28em;color:var(--gold);margin-bottom:20px}'
  + '.pick-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:40px 48px}'
  + '.pick{border-top:1px solid var(--border);padding:24px 0 0}.pick .tag{color:var(--gold);font-size:12px;letter-spacing:.2em}'
  + '.pick h3{font-size:18px;font-weight:600;margin:10px 0}.pick p{color:var(--muted);font-size:15px}'
  + '.log{list-style:none}.log li{display:flex;gap:24px;padding:14px 0;border-bottom:1px solid var(--border)}'
  + '.log time{color:var(--faint);font-size:13px;flex:none;font-variant-numeric:tabular-nums;padding-top:2px}'
  + '.log p{color:var(--muted);font-size:15px}.log b{color:var(--text);font-weight:600}'
  + '.prose{color:var(--muted);max-width:42em}.prose p{margin:0 0 18px}.prose b{color:var(--text);font-weight:600}'
  + '.prose ul{margin:0 0 18px;padding-left:1.2em}.prose li{margin:6px 0}'
  + '@media (max-width:640px){.log li{flex-direction:column;gap:2px}}';

function dailyHtml(nonce) {
  const today = shanghaiDate(0);
  const picks = picksForDate(today);
  const tomorrow = picksForDate(shanghaiDate(1));
  const archive = [1, 2, 3, 4, 5, 6, 7].map(off => {
    const d = shanghaiDate(-off);
    return { d, titles: picksForDate(d).map(p => p.title).join(' · ') };
  });
  const picksHtml = picks.map(p =>
    '<article class="pick"><p class="tag">' + esc(p.tag) + '</p><h3>' + esc(p.title) + '</h3><p>' + esc(p.text) + '</p></article>').join('');
  const archHtml = archive.map(a =>
    '<li id="' + a.d + '"><time>' + a.d + '</time><p>' + esc(a.titles) + '</p></li>').join('');
  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org', '@type': 'WebPage',
    name: '每日科技简报 · ' + today, url: SITE + '/daily',
    dateModified: today, inLanguage: 'zh-CN',
    breadcrumb: { '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: '主页', item: SITE + '/' },
      { '@type': 'ListItem', position: 2, name: '每日简报', item: SITE + '/daily' }] },
  }).replace(/</g, '\\u003c');
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>${headMeta({
    title: '每日科技简报 ' + today + ' · AI精选与热门软件 · Bt 的小站',
    description: '每天一份科技简报：3 条 AI 精选、GitHub 本周热门软件入口与学习日志。静态精选按日期轮换，实时榜单看雷达页，可 RSS 订阅。',
    path: '/daily',
  })}
<script nonce="${nonce}" type="application/ld+json">${jsonLd}</script>
<style nonce="${nonce}">${baseCss}${crumbCss}</style></head>
<body>
<a class="skip" href="#main">跳到主要内容</a>
${siteHeader('daily')}
<main id="main" class="wrap">
  ${crumbHtml('每日简报')}
  <div class="page-head"><h1>每日科技简报</h1>
  <p class="sub">${today}（上海时间）。每天只留 3 条精选，拒绝信息过载；实时热门榜在<a href="/radar">雷达页</a>，工具按任务找在<a href="/ai">AI 导航</a>。订阅：<a href="/feed.xml">RSS</a>。</p></div>

  <section class="block" id="${today}" aria-labelledby="today-h">
    <h2 id="today-h">今日精选 · ${today}</h2>
    <div class="pick-grid">${picksHtml}</div>
    <p class="sub" style="margin-top:32px">明天预告：${esc(tomorrow.map(p => p.title).join(' · '))}。精选池持续扩充，轮换规则公开，不假装实时新闻。</p>
  </section>

  <section class="block" aria-labelledby="arch-h">
    <h2 id="arch-h">近 7 天归档</h2>
    <ul class="log">${archHtml}</ul>
  </section>

  <section class="block" aria-labelledby="how-h">
    <h2 id="how-h">更新机制</h2>
    <div class="prose">
      <p><b>每日精选</b>按上海日期种子从精选池确定性轮换，同一天所有人看到同一期，明天自动换新；<b>热门软件雷达</b>请求时实时抓取 GitHub Trending 本周榜，边缘缓存 30 分钟，失败回退快照并如实标注；<b>RSS</b> 同步最近 14 期简报。</p>
      <p>延伸阅读：<a href="/guide/ai-video-prompt">AI 视频运镜提示词怎么写</a> · <a href="/guide/character-consistency">AI 角色一致性怎么做</a> · <a href="/guide/free-ai-tools">不用绑卡的免费 AI 工具清单</a> · <a href="/prompt">提示词拼装器</a></p>
    </div>
  </section>
</main>
${siteFooter}
</body></html>`;
}

const GUIDES = {
  'ai-video-prompt': {
    title: 'AI视频运镜提示词怎么写：先分物理类型再选镜位',
    desc: '即梦、可灵、Seedance 视频提示词指南：摇/横移/推拉/变焦四种运动的区别、按情绪选镜位、防漂移负面词与单镜 5 秒验证法。',
    tag: '视频提示词',
    body: [
      ['先分清四种运动，写错必漂', 'AI 视频画面乱漂，多数不是模型不行，而是提示词把不同物理运动写混了。<b>摇（Pan/Tilt）</b>是机位不动、镜头转动；<b>横移（Truck）</b>是机位平行移动，产生前景背景视差；<b>推拉（Dolly）</b>是机位靠近或远离，透视关系改变；<b>变焦（Zoom）</b>只是焦距变化，透视不变。写「镜头慢慢推近」时模型可能理解成变焦，画面就会假。把运动类型、方向、速度、起止景别写全，漂移立刻少一半。'],
      ['按情绪选镜位，不要堆运镜', '紧张用缓慢推镜或希区柯克变焦，孤独用横移视差让人物在环境里显得小，治愈用固定机位加环境动态（雨、光、蒸汽），爽感用甩镜拼接在模糊帧切镜。一镜只用一个主运镜，3–5 秒一个节拍；多运镜叠加是崩脸和融化的常见原因。'],
      ['负面词收尾，单镜先验证', '结尾加防偏离负面词：不要多手、不要崩脸、不要画面融化、不要镜头乱晃、不要文字水印。批量生成前先跑<b>单镜 5 秒验证</b>：同一提示词只生成一镜，确认运动方向和人物稳定再拼全片，能省下大量生成额度。'],
    ],
    faq: [
      ['即梦和可灵的运镜提示词通用吗？', '骨架通用：运动类型+方向+速度+景别+负面词。不同平台对中文指令的敏感度不同，换平台时先单镜验证再批量跑。'],
      ['为什么人物会崩脸？', '常见原因是运镜幅度过大、人物转头角度超出参考图、或一镜叠加多个运动。减小幅度、固定机位、加防崩脸负面词通常能改善。'],
    ],
  },
  'character-consistency': {
    title: 'AI角色一致性怎么做：锚点句锁定同一张脸',
    desc: 'AI 漫剧/短剧角色一致性指南：角色卡锚点句、三视图设定图、换装不换脸变量表与一致性检查清单，只做虚构原创角色。',
    tag: '角色一致性',
    body: [
      ['固定骨相句 + 一处硬锚点', '同一角色每镜换脸，根源是每条提示词都在重新描述长相。解法是写一句<b>固定骨相句</b>（脸型、眉眼、鼻唇的稳定描述）每镜原样复用，再加一处精确位置的硬锚点作 ID，例如「左眉尾有一颗明显的小黑痣」。锚点越具体、位置越唯一，模型越容易锁定同一张脸。'],
      ['先出设定图，再换装进场景', '先用设定图模板出三视图（正面/侧面/背面同框），存作参考图；之后换装只改穿搭段、进场景只改环境段，固定部分占 70%、只换 30%。本站<a href="/prompt">提示词拼装器</a>的人物设定图场景就是这套骨架，点选标签即可拼装。'],
      ['一致性是概率问题，要有检查清单', '锚点+垫图能显著提高成功率，但不保证 100% 不漂移。每镜出图后核对：锚点位置、发型轮廓、服装主色、光线方向、景别。只做虚构原创角色，不用明星网红脸，避免侵权。'],
    ],
    faq: [
      ['换装为什么会换脸？', '通常是改服装时顺手改了长相描述，或新服装遮挡了锚点。只改穿搭一句、保留骨相句和锚点原样，成功率最高。'],
      ['需要垫参考图吗？', '强烈建议。设定图作参考图上传，配合固定骨相句，比纯文字描述稳定得多。'],
    ],
  },
  'free-ai-tools': {
    title: '不用绑卡的免费AI工具清单：先免费跑通再谈付费',
    desc: '无信用卡也能用的免费 AI 工具：对话、编程、做图、做视频、搜索的免费层与免费额度，以及避开绑卡试用的选择原则。',
    tag: '免费工具',
    body: [
      ['选择原则：免费层能完成完整任务', '判断一个工具值不值得用，不看宣传看三点：免费层能否完成一次完整任务、是否要求绑卡才能试用、产出能否商用。需要绑卡的「免费试用」直接跳过，先用真正免费的把流程跑通。按任务找工具的完整导航在<a href="/ai">AI 工具导航</a>，可只看免费筛选。'],
      ['各场景的免费起点', '<b>对话写作</b>：DeepSeek、豆包、Kimi、通义千问均可免费使用；<b>编程</b>：通义灵码免费、Cursor 有免费层；<b>做图做视频</b>：即梦、可灵有每日免费额度，配合本站<a href="/prompt">提示词拼装器</a>减少废片；<b>搜索查证</b>：秘塔 AI 搜索免费、Perplexity 有免费层。免费额度以各官网当前政策为准。'],
      ['免费算力的正确打开方式', 'Cloudflare Workers AI 每天有免费额度且超额报错不自动扣费，适合跑自己的小站和 API；先免费验证需求，再决定是否付费升级。任何要求先绑卡、先充值才能看效果的渠道，都先放一放。'],
    ],
    faq: [
      ['免费工具的产出能商用吗？', '各平台条款不同，商用前看官网授权说明；提示词和文案产出通常可商用，但不要转售工具本身或冒充官方。'],
      ['免费额度不够怎么办？', '先优化流程：单镜验证、减少重跑、把模板固定下来。流程顺了再考虑付费，顺序不要反。'],
    ],
  },
};

function guideHtml(nonce, slug) {
  const g = GUIDES[slug];
  const bodyHtml = g.body.map(([h, t]) =>
    '<section class="block"><h2>' + esc(h) + '</h2><div class="prose"><p>' + t + '</p></div></section>').join('');
  const faqHtml = g.faq.map(([q, a]) =>
    '<li><time>Q</time><p><b>' + esc(q) + '</b><br>' + esc(a) + '</p></li>').join('');
  const others = Object.keys(GUIDES).filter(k => k !== slug)
    .map(k => '<a href="/guide/' + k + '">' + esc(GUIDES[k].title.split('：')[0]) + '</a>').join(' · ');
  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org', '@graph': [
      { '@type': 'Article', headline: g.title, description: g.desc,
        url: SITE + '/guide/' + slug, inLanguage: 'zh-CN',
        author: { '@type': 'Person', name: 'Bt', url: SITE + '/' } },
      { '@type': 'FAQPage', mainEntity: g.faq.map(([q, a]) => ({
        '@type': 'Question', name: q,
        acceptedAnswer: { '@type': 'Answer', text: a } })) },
      { '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: '主页', item: SITE + '/' },
        { '@type': 'ListItem', position: 2, name: '指南', item: SITE + '/ai' },
        { '@type': 'ListItem', position: 3, name: g.title, item: SITE + '/guide/' + slug }] },
    ],
  }).replace(/</g, '\\u003c');
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>${headMeta({ title: g.title + ' · Bt 的小站', description: g.desc, path: '/guide/' + slug })}
<script nonce="${nonce}" type="application/ld+json">${jsonLd}</script>
<style nonce="${nonce}">${baseCss}${crumbCss}</style></head>
<body>
<a class="skip" href="#main">跳到主要内容</a>
${siteHeader('ai')}
<main id="main" class="wrap">
  ${crumbHtml('指南 / ' + g.tag)}
  <div class="page-head"><h1>${esc(g.title)}</h1>
  <p class="sub">${esc(g.desc)}</p></div>
  ${bodyHtml}
  <section class="block" aria-labelledby="faq-h">
    <h2 id="faq-h">常见问题</h2>
    <ul class="log">${faqHtml}</ul>
    <p class="sub" style="margin-top:32px">继续看：${others} · <a href="/ai">AI 工具导航</a> · <a href="/daily">今日简报</a> · <a href="/prompt">提示词拼装器</a> · <a href="/radar">热门软件雷达</a></p>
  </section>
</main>
${siteFooter}
</body></html>`;
}

function feedXml() {
  const items = [];
  for (let off = 0; off < 14; off++) {
    const d = shanghaiDate(-off);
    const picks = picksForDate(d);
    const pub = new Date(d + 'T08:00:00+08:00').toUTCString();
    items.push('<item><title>每日科技简报 ' + d + '：' + esc(picks[0].title) + '</title>'
      + '<link>' + SITE + '/daily#' + d + '</link>'
      + '<guid isPermaLink="false">bt-daily-' + d + '</guid>'
      + '<pubDate>' + pub + '</pubDate>'
      + '<description>' + esc(picks.map(p => p.tag + '：' + p.title).join('；')) + '</description></item>');
  }
  return '<?xml version="1.0" encoding="UTF-8"?>\n'
    + '<rss version="2.0"><channel>'
    + '<title>Bt 的小站 · 每日科技简报</title>'
    + '<link>' + SITE + '/daily</link>'
    + '<description>每天 3 条 AI 精选与热门软件入口，静态精选按日期轮换。</description>'
    + '<language>zh-CN</language>'
    + items.join('\n')
    + '</channel></rss>\n';
}

const LLMS_TXT = [
  '# Bt 的小站',
  '',
  '> AI 工具导航、GitHub 热门软件雷达、AI 提示词拼装器与每日科技简报。纯本地工具，不上传输入；免费，无绑卡。',
  '',
  '## 主要页面',
  '- [主页](' + SITE + '/): 站点概览与实时信息',
  '- [AI工具导航](' + SITE + '/ai): 按任务找免费 AI 工具，可搜索筛选收藏',
  '- [每日简报](' + SITE + '/daily): 每天 3 条 AI 精选，近 7 天归档，RSS 同步',
  '- [热门软件雷达](' + SITE + '/radar): GitHub Trending 本周榜 Top10 实时抓取',
  '- [AI提示词](' + SITE + '/prompt): 8 场景提示词拼装器，本地运行',
  '- [实验室](' + SITE + '/lab): 配色、强密码等本地小工具',
  '',
  '## 指南',
  '- [AI视频运镜提示词](' + SITE + '/guide/ai-video-prompt)',
  '- [AI角色一致性](' + SITE + '/guide/character-consistency)',
  '- [免费AI工具清单](' + SITE + '/guide/free-ai-tools)',
  '',
  '## 接口',
  '- [雷达 API](' + SITE + '/api/radar): JSON，含 Top10 与解读',
  '- [RSS](' + SITE + '/feed.xml)',
  '',
].join('\n');

const OG_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">'
  + '<rect width="1200" height="630" fill="#0a0e14"/>'
  + '<rect x="80" y="150" width="56" height="2" fill="#c9a86a"/>'
  + '<text x="80" y="280" font-family="sans-serif" font-size="84" font-weight="600" letter-spacing="4" fill="#ece7dd">Bt 的小站</text>'
  + '<text x="80" y="370" font-family="sans-serif" font-size="34" letter-spacing="6" fill="#c9a86a">雷达 · AI · AI提示词</text>'
  + '<text x="80" y="520" font-family="sans-serif" font-size="26" letter-spacing="2" fill="#6e7680">home.ginb3989.workers.dev</text></svg>';

/* ---------- 404 ---------- */
function notFoundHtml(nonce) {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>${headMeta({
    title: '页面不存在 · Bt 的小站',
    description: '这个地址在 Bt 的小站里不存在，可以回主页或打开热门软件雷达。',
    path: '/',
  })}
<meta name="robots" content="noindex">
<style nonce="${nonce}">${baseCss}
.box{padding:120px 0;text-align:center}
.box h1{font-size:40px;font-weight:600;letter-spacing:.04em;margin-bottom:16px}
.box p{color:var(--muted);margin-bottom:28px}
</style>
</head>
<body>
<a class="skip" href="#main">跳到主要内容</a>
${siteHeader('')}
<main id="main" class="wrap"><div class="box">
  <h1>404 · 页面不存在</h1>
  <p>这个地址没有对应的页面，可能链接写错了。</p>
  <a class="btn primary" href="/">回主页</a>
  <a class="btn" href="/radar">看热门软件雷达</a>
</div></main>
${siteFooter}
</body>
</html>`;
}

const FAVICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">'
  + '<rect width="64" height="64" fill="#0a0e14"/>'
  + '<rect x="6" y="6" width="52" height="52" fill="none" stroke="#c9a86a" stroke-width="2"/>'
  + '<text x="32" y="41" font-family="sans-serif" font-size="24" font-weight="600" fill="#c9a86a" text-anchor="middle">Bt</text></svg>';

/* ---------- Workers AI 协作接口（免费额度，无绑卡；超额报错不扣费） ---------- */
const AI_MODEL = '@cf/zai-org/glm-4.7-flash';
const AI_TASKS = {
  lyrics: '你是中文歌词作者。按用户要求写歌词，画面感强、押韵自然、口语化，只输出歌词本身。',
  copy: '你是中文文案作者。按用户要求写简洁有吸引力的文案，只输出文案本身。',
  analyze: '你是分析助手。用中文条理清晰地分析，先结论后理由，不编造数据。',
  chat: '你是 helpful 的中文助手，简洁准确地回答。',
};
async function aiApi(request, env) {
  if (request.method === 'GET') {
    return jsonResponse({ ok: true, model: AI_MODEL, usage: 'POST /api/ai {"task":"lyrics|copy|analyze|chat","prompt":"..."}', prompt_max_chars: 1500 }, 'no-store');
  }
  if (!env || !env.AI) {
    return Response.json({ ok: false, error: 'AI binding not configured' }, { status: 503, headers: { 'cache-control': 'no-store' } });
  }
  let body;
  try { body = await request.json(); } catch { return Response.json({ ok: false, error: 'invalid json' }, { status: 400 }); }
  const task = AI_TASKS[body.task] ? body.task : 'chat';
  const prompt = String(body.prompt || '').slice(0, 1500).trim();
  if (!prompt) return Response.json({ ok: false, error: 'prompt required' }, { status: 400 });
  try {
    const out = await env.AI.run(AI_MODEL, {
      messages: [{ role: 'system', content: AI_TASKS[task] }, { role: 'user', content: prompt }],
      max_tokens: 400,
      chat_template_kwargs: { enable_thinking: false },
    });
    const text = (out.choices && out.choices[0] && out.choices[0].message && out.choices[0].message.content) || out.response || '';
    return jsonResponse({ ok: true, model: AI_MODEL, task, text, neurons: out.usage ? out.usage.neurons : null, usage: out.usage || null }, 'no-store');
  } catch (e) {
    return Response.json({ ok: false, error: String(e && e.message || e).slice(0, 300) }, { status: 502, headers: { 'cache-control': 'no-store' } });
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const nonce = crypto.randomUUID().replace(/-/g, '');
    if (url.pathname === '/api/ai') {
      if (request.method !== 'GET' && request.method !== 'POST') {
        return new Response('Method Not Allowed', { status: 405, headers: { allow: 'GET, POST' } });
      }
      return aiApi(request, env);
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Method Not Allowed', { status: 405, headers: { allow: 'GET, HEAD' } });
    }
    switch (url.pathname) {
      case '/api/hello':
        return jsonResponse(
          { message: '你好，我是 Bt', time: new Date().toISOString() },
          'no-store',
        );
      case '/api/radar': {
        const data = await getRadar();
        return jsonResponse(data, 'public, max-age=300, s-maxage=1800, stale-while-revalidate=3600', {
          'access-control-allow-origin': '*',
        });
      }
      case '/radar/':
        return Response.redirect(SITE + '/radar', 308);
      case '/lab/':
        return Response.redirect(SITE + '/lab', 308);
      case '/prompt/':
        return Response.redirect(SITE + '/prompt', 308);
      case '/play':
      case '/play/':
        return Response.redirect(SITE + '/ai', 308);
      case '/ai/':
        return Response.redirect(SITE + '/ai', 308);
      case '/ai':
        return htmlResponse(aiHtml(nonce), nonce);
      case '/daily/':
        return Response.redirect(SITE + '/daily', 308);
      case '/daily':
        return htmlResponse(dailyHtml(nonce), nonce);
      case '/guide/ai-video-prompt':
        return htmlResponse(guideHtml(nonce, 'ai-video-prompt'), nonce);
      case '/guide/character-consistency':
        return htmlResponse(guideHtml(nonce, 'character-consistency'), nonce);
      case '/guide/free-ai-tools':
        return htmlResponse(guideHtml(nonce, 'free-ai-tools'), nonce);
      case '/feed.xml':
        return new Response(feedXml(), {
          headers: { 'content-type': 'application/rss+xml; charset=utf-8', 'cache-control': 'public, max-age=3600' },
        });
      case '/llms.txt':
        return new Response(LLMS_TXT, {
          headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=86400' },
        });
      case '/og.svg':
        return new Response(OG_SVG, { headers: { 'content-type': 'image/svg+xml', 'cache-control': 'public, max-age=86400' } });
      case '/prompt':
        return htmlResponse(promptHtml(nonce), nonce);
      case '/lab':
        return htmlResponse(labHtml(nonce), nonce);
      case '/radar': {
        const data = await getRadar();
        return htmlResponse(radarHtml(data, nonce), nonce);
      }
      case '/':
        return htmlResponse(homeHtml(nonce), nonce);
      case '/robots.txt':
        return new Response(
          'User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: ' + SITE + '/sitemap.xml\n',
          { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=86400' } },
        );
      case '/sitemap.xml': {
        // 精简 sitemap：只收高质量可索引页，lastmod 用真实更新日，不铺薄页
        const today = shanghaiDate(0);
        const routes = [
          ['/', today, 'daily'], ['/daily', today, 'daily'],
          ['/ai', '2027-01-02', 'weekly'], ['/radar', today, 'daily'],
          ['/prompt', '2027-01-01', 'weekly'], ['/lab', '2026-12-31', 'monthly'],
          ['/guide/ai-video-prompt', '2027-01-02', 'monthly'],
          ['/guide/character-consistency', '2027-01-02', 'monthly'],
          ['/guide/free-ai-tools', '2027-01-02', 'monthly'],
        ];
        const xml = '<?xml version="1.0" encoding="UTF-8"?>\n'
          + '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
          + routes.map(([path, mod, freq]) =>
              '<url><loc>' + SITE + path + '</loc><lastmod>' + mod + '</lastmod>'
              + '<changefreq>' + freq + '</changefreq></url>').join('\n')
          + '\n</urlset>\n';
        return new Response(xml, {
          headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=3600' },
        });
      }
      case '/favicon.svg':
        return new Response(FAVICON, {
          headers: { 'content-type': 'image/svg+xml', 'cache-control': 'public, max-age=604800, immutable' },
        });
      default:
        return htmlResponse(notFoundHtml(nonce), nonce, 404);
    }
  },
};
