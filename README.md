# 大王椰板材 · 展示与管理员计价系统

基于 **Next.js (App Router) + TypeScript + Tailwind CSS + Prisma + Neon Postgres + Vercel Blob + PWA** 构建的前后端完整链路项目。

## 核心功能
- **前台板材宣传展示（`/`、`/products`、`/products/[id]`）**：大王椰核心板材分类展示、关键词与分类检索、环保等级与规格参数展示。
- **后台产品与图片维护（`/admin/products`）**：单管理员登录、产品增删改与上下架、浏览器端自动 WebP 压缩（最大宽 `1600px`）后上传至 Vercel Blob，实时同步前台。
- **管理员快捷计价器（`/admin`，独立零数据库依赖）**：
  - 临时定价 × 数量实时汇总，支持运费与整单优惠。
  - **5 重精度与异常熔断保险**：严格输入校验 + `BigInt` 定点运算 + 独立十进制字符串双重复核 + 总额守恒断言 + 异常自动拦截导出。
  - 草稿仅存浏览器本地（`localStorage`），不入库；支持一键导出带公式与样式的 **Excel（`.xlsx`）账单**。
- **桌面快捷方式（PWA）**：支持 Edge / Chrome / Safari 一键安装为独立桌面窗口应用。

---

## 本地运行与测试

```bash
# 1. 安装依赖
npm install

# 2. 启动本地开发（不配 DATABASE_URL 也会自动加载内置示例板材数据）
npm run dev
```

- 前台展示：`http://localhost:3000`
- 管理端计价器：`http://localhost:3000/admin`（本地未配置 `.env.local` 时，默认测试账号 `admin`，密码 `admin123456`）
- 运行计价引擎单元测试：`npm test`
- 生产构建验证：`npm run build`

---

## 0 元部署到 Vercel（完整步骤）

### 1. 推送代码到 GitHub
在 GitHub 新建一个仓库，然后在本项目根目录执行：
```bash
git remote add origin <你的仓库地址>
git push -u origin main
```

### 2. 导入 Vercel
1. 登录 [Vercel](https://vercel.com/) → **Add New Project** → 导入刚才的 GitHub 仓库。
2. 首次可以先直接点击 **Deploy** 部署上线（此时前台会自动展示内置示例数据，计价器已可直接用）。

### 3. 一键开通免费云数据库（Neon Postgres）与图片存储（Vercel Blob）
在 Vercel 项目控制台的 **Storage** 标签页中：
1. **Create Database → Neon Serverless Postgres**（免费版 1GB 存储、100 CU-hours/月，自动注入 `DATABASE_URL`）。
2. **Create Database → Vercel Blob**（免费版 1GB 存储、2,000 次高级操作/月，自动注入 `BLOB_READ_WRITE_TOKEN`）。

### 4. 配置管理员环境变量
在 Vercel 项目 **Settings → Environment Variables** 中新增：
- `ADMIN_USERNAME`：你的管理员账号（如 `admin`）
- `ADMIN_PASSWORD`：你的强密码
- `SESSION_SECRET`：任意 32 位以上随机字符串

保存后在 **Deployments** 页面点击 **Redeploy** 让环境变量生效。

### 5. 初始化数据库表与示例数据
在 Vercel 控制台复制 `DATABASE_URL` 填进本地 `.env.local`，运行一次即可：
```bash
npm run db:push
npm run db:seed
```
完成后刷新线上网址，即可在 `/admin/products` 真实增删改板材并上传图片！

---

## 安装管理员桌面快捷方式（PWA）
1. 用 **Edge** 或 **Chrome** 打开线上地址 `https://你的域名/admin` 并登录。
2. 点击右上角导航栏的「**安装到桌面**」按钮（或点击浏览器地址栏右侧的安装图标）。
3. 桌面会自动生成「板材计价」图标，双击即以独立窗口打开；后续你推送代码更新 Vercel 后，桌面端会自动同步最新版。
