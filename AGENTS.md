# 项目上下文

## 项目概览

拼音小练习是一个纯静态汉语拼音学习应用，包含分类首页、拼音列表页和拼音详情页。所有拼音与例字数据均位于本地源码，学习记录仅保存在浏览器 `localStorage`，没有业务服务端、远程数据请求或登录流程。

## 技术栈

- **核心**：Vite 8、Vanilla TypeScript、原生 DOM
- **样式**：Tailwind CSS 3 预检与工具层、手写兼容 CSS、PostCSS Autoprefixer
- **构建目标**：ES2019
- **浏览器目标**：iOS 12+（详见 `package.json` 的 `browserslist`）
- **路由**：浏览器 hash 路由，不依赖服务端 rewrite

## 目录结构

```
├── public/favicon.svg  # 本地站点图标
├── scripts/
│   ├── build.sh        # 安装依赖并构建纯静态 dist/
│   ├── dev.sh          # 启动 Vite 开发服务
│   └── start.sh        # 使用 Vite preview 托管静态产物
├── src/
│   ├── data/pinyin.ts  # 63 个拼音、例字、分类与固定色板
│   ├── index.css       # 页面样式、四线三格、田字格与响应式规则
│   ├── index.ts        # 客户端入口
│   └── main.ts         # hash 路由、页面模板和 localStorage 状态
├── DESIGN.md           # 视觉与交互设计规范
├── index.html          # 唯一 HTML 入口
├── package.json        # pnpm 依赖、脚本和浏览器目标
├── tsconfig.json       # ES2019 与 Bundler 模块解析
└── vite.config.ts      # Vite 构建和开发服务配置
```

## 包管理与运行

**仅允许使用 pnpm，严禁使用 npm 或 yarn。**

- 安装依赖：`pnpm install`
- 安装依赖：`pnpm add <package>` / `pnpm add -D <package>`
- 开发服务：`pnpm dev`
- 类型检查：`pnpm ts-check`
- ESLint：`pnpm lint:build`
- Stylelint：`pnpm lint:style`
- 生产构建：`pnpm build`
- 静态预览：`pnpm start`

开发与预览端口从 `DEPLOY_RUN_PORT` 读取，默认回退为 5000。不要硬编码对外域名。

## 路由与数据维护

- 首页：`#/`
- 分类列表：`#/category/shengmu`、`#/category/yunmu`、`#/category/zhengti`
- 拼音详情：`#/detail/{id}`，例如 `#/detail/b`、`#/detail/%C3%BC`
- 新增或修改拼音内容时，只编辑 `src/data/pinyin.ts`，保持声母 23 个、韵母 24 个、整体认读音节 16 个及原拼音表顺序。
- 每个详情条目至少提供一个带声调拼音、汉字和词语；不要为凑数添加生僻或错误读音。
- 声母和韵母颜色必须修改统一色板，不得在单独页面写死新颜色。整体认读音节普通状态为 `#666666`。
- `localStorage` 键：`pinyin-notebook-learned-v1`（已学会列表）和 `pinyin-notebook-last-v1`（上次学习项）。

## 编码与样式规范

- 使用 TypeScript `strict` 心智，禁止隐式 `any` 和 `as any`；所有回调参数与 DOM 事件保持明确类型。
- 页面模板集中在 `src/main.ts`，优先使用真实 `<a href="#/...">` 链接，保持无 JavaScript 框架的轻量结构。
- 不接入服务端 API，不加载远程字体、图片、音频或拼音数据。
- 使用 Tailwind CSS 的预检/工具层；练习格与定制组件样式写在 `src/index.css`。
- iOS 12 兼容：不使用 flex `gap`、`clamp()`、`aspect-ratio`、`inset`、`:focus-visible`、现代 rgb 斜杠语法或 CSS 嵌套。flex 间距用 margin；网格使用带 `grid-gap` 的 CSS Grid。
- 为旧 Safari 保留必要的 `-webkit-` 前缀。Stylelint 已针对该兼容目标关闭会强制升级为不兼容语法的规则，不要随意恢复。
- 修改视觉样式前先阅读 `DESIGN.md`；主题橙色为 `#F27A54`。

## 验证要求

交付前通过 `test_run` 执行 `pnpm ts-check`、`pnpm lint:build`、`pnpm lint:style`、`pnpm build`，并检查首页 HTTP 访问。项目没有 API 路由，不需要接口冒烟测试。构建成功后确认 `dist/` 仅包含静态 HTML、CSS、JavaScript 和本地资源。
