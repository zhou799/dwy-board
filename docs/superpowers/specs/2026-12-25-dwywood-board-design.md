# 大王椰板材展示与管理员计价系统 — 设计文档

- **日期**：2026-12-25
- **参考品牌**：大王椰板材（`https://www.dwywood.com/`）
- **状态**：待用户审批

---

## 1. 项目意图与目标

### 为什么做
完整体验一次**现代全栈 Web 项目的开发与免费部署闭环**（前端展示 → 后端接口 → 云数据库 → 对象存储 → 环境变量与鉴权 → 线上免费额度上限），同时产出一个真正顺手、能装到桌面用的板材计价工具。

### 核心目标
1. **前台板材宣传展示站**：展示大王椰核心板材分类（生态板/免漆板、多层板、细木工板、森芯健康板、饰面板、石膏板及辅材）、产品图片、规格、环保等级与参考单价，数据与后台实时同步。
2. **后台产品与价格维护**：管理员登录后可新增、编辑、上下架、删除板材产品，上传产品图片并即时在前台看到效果。
3. **管理员快捷计价器（完全脱离数据库）**：管理员自行输入产品/项目名、临时单价、数量与备注，多行自动计算小计与总金额；**全程不查也不写数据库**，仅暂存在浏览器本地防误关，算完直接导出格式化 **Excel（`.xlsx`）账单**。
4. **桌面快捷方式（PWA）**：管理端支持通过 Edge / Chrome / Safari 一键安装为独立桌面窗口应用，更新线上代码后自动同步。
5. **0 元部署体验**：整体部署在 Vercel 免费版（Hobby），配合免费云端 Postgres 与 Vercel Blob 对象存储，无需购买云服务器。

### 非目标（本期不做）
- 在线商城、下单支付、物流跟踪、客户注册登录体系。
- 多角色权限系统（RBAC），仅保留单管理员登录。
- 账单/报价单数据库持久化存储与历史订单检索。
- 原生 `.exe` / `.dmg` 安装包（Tauri/Electron）。

### 反目标（出现即视为偏离）
- 引入付费服务器或复杂运维流程，违背零成本体验初衷。
- 把大图直接转 Base64 塞进数据库，导致免费库迅速撑满和页面卡顿。
- 把 Excel 生成放到 Vercel 后端函数里，无意义消耗 Serverless 执行时间。

---

## 2. 技术方案对比与选择

| 方案 | 架构 | 取舍 | 结论 |
| :--- | :--- | :--- | :--- |
| **方案 A（已选）** | **Next.js (App Router) 全栈一体** + **Prisma ORM** + **Neon Serverless Postgres** + **Vercel Blob** | 前后端同仓、类型共享、一次 push 自动部署到 Vercel；最贴合 Vercel 免费生态 | **采用** |
| 方案 B | React/Vite 前端 + 独立 Node/Express API | 经典前后端分离，但 Vercel 上多一套路由、CORS 与构建配置 | 未采用 |
| 方案 C | Next.js + Supabase BaaS | 自带 Auth/Storage 省事，但弱化了手写后端 API 与鉴权的锻炼 | 未采用 |

---

## 3. 核心架构与数据流

```mermaid
flowchart LR
  Visitor["访客浏览器 (前台展示)"] --> NextApp["Next.js App Router (Vercel)"]
  Admin["管理员桌面 PWA (/admin)"] --> NextApp
  NextApp -->|"CRUD 产品/分类"| Neon["Neon Postgres (免费云库)"]
  Admin -->|"1. 浏览器压成 WebP"| BlobAPI["/api/upload"]
  BlobAPI -->|"2. 存入对象存储"| VBlob["Vercel Blob (1GB 免费)"]
  VBlob -->|"3. 返回图片 URL"| NextApp
  Admin -->|"纯浏览器端计算 + localStorage 草稿"| Excel["exceljs 导出 .xlsx 账单"]
```

---

## 4. 页面与路由规划

| 路由 | 受众 | 功能 |
| :--- | :--- | :--- |
| `/` | 访客 | 品牌首屏（Hero）、核心板材分类卡片、环保/花色卖点、精选产品展示、底部联系引导 |
| `/products` | 访客 | 产品中心：按分类筛选、关键词搜索、查看产品规格/环保等级/参考单价 |
| `/products/[id]` | 访客 | 产品详情：高清板材图、规格参数、应用场景、环保标准 |
| `/admin/login` | 管理员 | 管理员登录页（输入环境变量配置的账号/密码） |
| `/admin`（默认计价器） | 管理员 | **PWA 默认启动页**：板材计价器（多行明细、选品带价/手填、折扣/附加费可选、实时汇总、一键清空、导出 `.xlsx` 账单） |
| `/admin/products` | 管理员 | 产品与分类管理：列表、新增/编辑弹窗、上下架开关、图片上传/预览/删除 |

---

## 5. 数据库设计（Neon Postgres + Prisma）

仅存储**产品展示与默认价格**所需的数据，计价账单不入库：

1. **`Category`（板材分类）**
   - `id`: String (cuid / uuid)
   - `name`: String（如：生态板、多层板、细木工板、森芯健康板、饰面板、石膏板及辅材）
   - `slug`: String（唯一，用于 URL 筛选）
   - `sortOrder`: Int（默认 0）
   - `createdAt`: DateTime

2. **`Product`（板材产品）**
   - `id`: String (cuid / uuid)
   - `name`: String（产品名称）
   - `categoryId`: String（外键 → `Category.id`）
   - `spec`: String（规格，如 `1220×2440×18mm`）
   - `ecoGrade`: String（环保等级，如 `ENF级`、`E0级`）
   - `unit`: String（计价单位，默认 `张`）
   - `price`: Decimal(10, 2)?（前台展示用参考单价，可选；与管理端计价器解耦）
   - `description`: String?（产品介绍/适用场景）
   - `imageUrl`: String?（Vercel Blob 返回的图片公网 URL）
   - `imagePath`: String?（Blob pathname，便于替换/删除时清理旧图）
   - `isPublished`: Boolean（是否在前台展示，默认 `true`）
   - `createdAt` / `updatedAt`: DateTime

> **内置种子数据（Seed）**：初始化时预置 6 个大王椰常见板材分类和 8~12 条示例产品，确保部署完前台立刻有内容可看。

---

## 6. 关键模块设计

### 6.1 管理员鉴权（轻量且安全）
- 单管理员模式：通过 Vercel 环境变量 `ADMIN_USERNAME`、`ADMIN_PASSWORD`（或哈希）、`SESSION_SECRET` 控制。
- 登录成功签发 `HttpOnly` + `SameSite=Lax` + `Secure`（生产环境）签名 Cookie（使用 `jose` JWT 或 HMAC 签名）。
- 所有 `/admin/*`（除 `/admin/login`）与写操作 API（`POST/PUT/DELETE /api/products`、`POST /api/upload`）在服务端校验 Cookie；未登录返回 `401` 或跳转登录页。

### 6.2 图片上传与存储封装
- 存储层抽离为 `lib/storage.ts`（统一暴露 `uploadProductImage` / `deleteProductImage`），本期接入 **Vercel Blob**，以后如需切换 Cloudflare R2 只需改这一处文件。
- **上传前浏览器端轻压缩**：利用 Canvas 将上传图片限制在最大宽度 `1600px`、转换为 `WebP`（质量 `0.82`），单张通常 `150KB~300KB`，肉眼保持木纹清晰同时最大化省空间和流出流量。
- **清理旧图**：编辑替换图片或删除产品时，同步调用 `del()` 清理 Vercel Blob 中的旧文件，避免白占免费额度。

### 6.3 计价器与 Excel 导出（纯前端、零数据库依赖）
- **完全独立运行**：计价器不请求数据库接口，断网也能打开即算（PWA 友好）。
- 支持：
  - 账单抬头信息：客户名称（可选）、开单日期（默认当天）、备注（可选）。
  - 明细行：管理员自行输入产品名称、规格、单位（默认`张`）、临时单价、数量（允许小数）、行备注，支持自由增删行与复制行。
  - **金额计算（多重保险 + Fail-Closed 异常拦截）**：
    1. **严格输入校验**：拒绝 `NaN`、`Infinity`、负数、非法字符串（如 `"12a"`）、超限数值或异常小数位；绝不静默当成 `0`。
    2. **`BigInt` 定点精确运算**：单价与数量先转为整数定点缩放再做乘法与累加，彻底避免 JS 浮点误差（如 `0.1 + 0.2`）。
    3. **独立双重交叉复核**：对每一行小计、`sum(行小计) === 商品小计`、`商品小计 - 优惠 + 运费 === 最终应收` 做独立复核断言；任一不一致立即抛出 `PricingCalculationError`。
    4. **异常上抛与导出熔断**：引擎不吞异常；只要有任意报错或复核未通过，界面高亮定位错误行并**禁用导出 Excel 按钮**，绝不导出错误账单。
    5. **单元测试兜底**：为 `lib/pricing.ts` 配套覆盖浮点边界、大数、优惠超额、非法输入抛错的自动化测试。
  - **草稿暂存**：自动保存在浏览器 `localStorage`，刷新或误关窗口不丢当前账单，但不写入云端数据库。
- **Excel 导出（`exceljs`）**：
  - 文件名格式：`大王椰板材账单_YYYY-MM-DD_客户名.xlsx`。
  - 包含：合并标题行、日期/客户信息、带边框表头（序号、产品名称、规格、单位、单价、数量、金额、备注）、自动求和公式（`=SUM(...)`）与样式美化（加粗表头、数字货币格式、合理列宽）。

### 6.4 PWA 桌面快捷方式
- 在 `/admin` 提供专属 `manifest.webmanifest`（`name: "大王椰板材计价管理"`, `short_name: "板材计价"`, `start_url: "/admin"`, `scope: "/admin"`, `display: "standalone"`，配套 `192x192`、`512x512` 图标）。
- 轻量 Service Worker 缓存静态壳资源，确保桌面快捷方式秒开；联网时拉取最新产品价格数据。
- 在管理端右上角提供简洁的「安装到桌面」引导按钮（在支持 `beforeinstallprompt` 的 Edge/Chrome 上一键触发，否则提示操作步骤）。

---

## 7. UI 视觉规范（基于 `ui-ux-pro-max` 生成）

- **整体气质**：暖木建材展厅（浅色统一基调，清爽专业，前台有品牌感、后台重效率）。
- **核心色板**：
  - 背景色：`#FAF5F2`（暖米白） / 卡片纯白 `#FFFFFF`
  - 主色：`#78716C`（暖石棕灰）
  - 辅助色：`#A8A29E`（浅暖灰）
  - 强调色 / CTA：`#D97706`（琥珀木金）
  - 正文色：`#0F172A`（深炭黑，保证 4.5:1 以上对比度）
  - 边框 / 分割线：`#E7E5E4` / `#EEEDED`
  - 危险操作：`#DC2626`
- **字体与数字**：
  - 中文优先系统无衬线字体搭配 `Plus Jakarta Sans`；
  - 计价器与表格金额强制开启 `tabular-nums`（等宽对齐数字），金额加粗突出。
- **细节与无障碍**：
  - 图标统一使用 `lucide-react` SVG 图标（不使用 emoji 充当图标）。
  - 响应式覆盖 `375px` / `768px` / `1024px` / `1440px`。
  - 交互过渡控制在 `150–300ms`，保留清晰键盘聚焦态。

---

## 8. Vercel 免费版（Hobby）部署与边界清单

- **不需要购买服务器**：全部通过 Vercel 控制台托管与一键集成。
- **服务与免费额度参考**：
  - **Vercel Hobby**：静态页面 + Serverless Route Handlers，注意单次请求超时与月度流量（Bandwidth / Fast Data Transfer）。
  - **Neon Serverless Postgres**：免费版约 500MB 存储；长时间无访问会进入休眠，首次请求可能有 1~2 秒冷启动延迟。
  - **Vercel Blob**：免费版约 1GB 存储；配合上传前 WebP 压缩可存数千张板材图。
- **环境变量清单（`.env.local` & Vercel Project Settings）**：
  - `DATABASE_URL`（Neon 自动注入）
  - `BLOB_READ_WRITE_TOKEN`（Vercel Blob 自动注入）
  - `ADMIN_USERNAME`
  - `ADMIN_PASSWORD`
  - `SESSION_SECRET`
- **部署顺序**：初始化项目 → 本地用 `.env.local` 联调 → 推送 GitHub → 导入 Vercel → 在 Vercel 控制台添加 Neon Postgres 与 Vercel Blob → 填入管理员环境变量 → 执行 Prisma 迁移与 Seed → 线上验证。

---

## 9. 交由实现阶段决定的细节（我的默认选择）

- 使用 `Tailwind CSS` 配合轻量自定义组件（不引入过于沉重的后台 UI 框架，保持体积小、加载快）。
- 使用 `zod` 做前后端表单与 API 参数校验。
- 图片上传仅放行常见图片格式（`image/jpeg`, `image/png`, `image/webp`）并限制单文件原始大小上限（如 10MB）。
- 首页与产品列表利用 Next.js 合理的缓存/按需失效（`revalidatePath`），后台改价后立刻刷新前台展示。
