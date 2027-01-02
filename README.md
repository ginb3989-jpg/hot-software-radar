# 📡 热门软件雷达 Hot Software Radar

实时更新的热门软件榜单，运行在 Cloudflare Workers 上，零依赖、零成本（免费额度即可）。

在线演示：https://home.ginb3989.workers.dev/radar

## 功能

- **实时榜单**：每次打开页面时抓取 [GitHub Trending](https://github.com/trending?since=weekly) 本周热门 Top10，边缘缓存 30 分钟
- **主页卡片**：个人主页自动显示本周热门软件 Top3
- **搜索 / 筛选 / 排序**：按关键词、分类、本周新增 stars、总 stars 排序
- **收藏**：localStorage 保存收藏的项目
- **一键复制简报**：生成本周热门 Top10 的文本简报
- **JSON API**：`/api/radar` 返回结构化榜单数据（支持跨域）
- **容错兜底**：实时抓取失败时自动回退到内置快照，页面永远可用

## 部署

只需要一个 Cloudflare 账号（免费版即可，无需绑卡）：

1. 在 Cloudflare Dashboard 创建一个 Worker
2. 把 `worker.js` 的全部内容粘贴进去，部署
3. 访问你的 Worker 域名：`/` 是主页，`/radar` 是雷达页，`/api/radar` 是接口

也可以用 Wrangler：

```bash
npx wrangler deploy worker.js --name hot-software-radar
```

## 路由

| 路径 | 说明 |
| --- | --- |
| `/` | 个人主页（BTC 价格、北京时间、热门软件 Top3） |
| `/radar` | 热门软件雷达完整榜单页 |
| `/api/radar` | 榜单 JSON 接口 |
| `/api/hello` | 健康检查接口 |

## 数据说明

榜单数据来自 GitHub Trending 公开页面，按本周新增 stars 排名；项目描述优先使用内置中文简介，未收录的项目显示原始描述。安全类项目仅作信息展示，请在授权场景下使用。

## 开源许可证

[MIT](LICENSE) © 2026 ginb3989-jpg (Bt)

MIT 许可证仅适用于本仓库根目录的热门软件雷达 worker.js；Bt 的小站（https://home.ginb3989.workers.dev）其余内容（爆款制作包、AI提示词、实验室、导航、简报、指南、设计与文案）未开源，保留所有权利，仅供在本站在线使用，详见 https://home.ginb3989.workers.dev/terms

---

由 [Muse](https://muse.ai) 协助开发。
