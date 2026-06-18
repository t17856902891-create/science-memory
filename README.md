# 科学记忆 · Science Memory

个人专属生词复习工具。极简输入 + FSRS 间隔重复。

**进度:Phase 1–5 全部完成,可直接部署到 Vercel。**

---

## 技术栈

- Next.js 14 (App Router) + TypeScript + Tailwind CSS
- Prisma + PostgreSQL(推荐 Neon / Supabase)
- NextAuth(GitHub OAuth)
- ts-fsrs(FSRS 算法调度)
- Free Dictionary API(音标/发音/例句)+ 百度/有道翻译(中文释义兜底)
- 单元测试:node:test + tsx(零额外测试框架)

---

## 功能总览

| 阶段 | 内容 |
|---|---|
| Phase 1 | 半自动录入(查词典+翻译+可改)、真实语境字段、标签、双向卡、CSV 批量导入、词库浏览 |
| Phase 2 | FSRS 调度引擎(`scheduleCard` / `getDueCards` / `applyReview` / `undoLastReview`)+ 18 个单元测试 |
| Phase 3 | 三种复习模式:闪卡 / 拼写 / 语境填空,全键盘操作 |
| Phase 4 | 仪表盘(待复习/新词/打卡/掌握进度/30天曲线)+ 标签词书 |
| Phase 5 | 移动端底部标签栏、设置页(retention / 每日上限)、Vercel 部署就绪 |

### 键盘快捷键(复习界面)
- `空格` 翻转闪卡 / 显示答案
- `回车` 提交拼写或填空
- `1` 忘记 · `2` 困难 · `3` 良好 · `4` 简单
- `Z` 撤销上一张
- 拼写/填空:拼对默认「良好」、拼错默认「忘记」,仍可用 1–4 微调

---

## 本地启动

### 1. 安装依赖
```bash
npm install
```
> 会自动 `prisma generate`(需联网下载 Prisma 引擎)。

### 2. 配置环境变量
```bash
cp .env.example .env
```
必填:`DATABASE_URL`、`NEXTAUTH_SECRET`(`openssl rand -base64 32`)、`NEXTAUTH_URL`、`GITHUB_ID`、`GITHUB_SECRET`。
GitHub OAuth 回调地址:`<NEXTAUTH_URL>/api/auth/callback/github`。

选填(中文释义自动翻译,不填则录入时手填释义):百度 `BAIDU_TRANSLATE_APPID`+`BAIDU_TRANSLATE_KEY` 并设 `TRANSLATE_PROVIDER=baidu`;或有道对应项。
> ⚠️ 申请到的 key 只放进本地 `.env`,不要提交到仓库、不要贴进聊天。`.env` 已在 `.gitignore` 里。

### 3. 建表
```bash
npm run db:push
```

### 4. 启动 / 测试
```bash
npm run dev      # http://localhost:3000
npm run test     # 跑 FSRS 与复习逻辑的单元测试
```

---

## 部署到 Vercel
1. 推到 GitHub,在 Vercel 导入仓库。
2. Environment Variables 填入与 `.env` 相同的值(`NEXTAUTH_URL` 换成 Vercel 域名;GitHub OAuth 回调地址同步加该域名)。
3. Build Command 用默认(`package.json` 的 `build` 已含 `prisma generate`)。
4. `DATABASE_URL` 指向 Neon/Supabase 云实例。首次部署后,在本地对生产库跑一次 `prisma db push`(或用 `prisma migrate deploy`)建表。

---

## 目录结构

```
prisma/schema.prisma              数据模型(Word/Card/ReviewLog/Tag/User + Auth)

src/lib/
  prisma.ts                       Prisma 单例
  auth.ts / session.ts            NextAuth 配置 / 取当前用户
  dictionary.ts / translate.ts    词典查询 / 翻译兜底
  cards.ts                        生成一个词的两张 FSRS 卡
  review.ts                       复习共享类型 + 挖空/拼写判定
  fsrs/
    engine.ts                     ⭐ FSRS 核心(纯函数:调度数学 + 枚举映射)
    scheduler.ts                  ⭐ DB 层(取队列 / 落地评分 / 撤销 / 打卡)
    engine.test.ts                引擎单元测试(13)
  review.test.ts                  复习逻辑单元测试(5)

src/app/api/
  auth/[...nextauth]/route.ts     NextAuth
  words/route.ts                  GET 列表 / POST 新建(事务:词+2卡+标签)
  words/lookup/route.ts           POST 查词
  words/import/route.ts           POST CSV 导入
  tags/route.ts                   GET 标签
  review/queue/route.ts           GET 今日队列
  review/submit/route.ts          POST 提交评分
  review/undo/route.ts            POST 撤销
  stats/route.ts                  GET 仪表盘数据
  settings/route.ts               GET/PATCH 用户设置

src/app/(app)/
  layout.tsx                      登录守卫 + 导航
  words/page.tsx                  词库
  words/new/page.tsx              加词
  review/page.tsx                 复习
  dashboard/page.tsx              仪表盘
  settings/page.tsx               设置

src/components/
  WordForm / CsvImport / WordList 录入与词库
  AppNav / SignInButton / Providers / SettingsForm
  review/
    ReviewSession                 会话编排(拉队列、跑模式、进度、撤销、快捷键)
    Flashcard / SpellingTest / ClozeTest   三种模式
    GradeButtons / ReviewProgress / AudioButton
  dashboard/
    DashboardView / StateBar / RetentionChart / TagDecks
```

---

## 设计说明:为什么这样分层

- **Word 与 Card 分离**:语言内容与调度状态互不污染,改释义不影响调度,删词级联删卡。
- **engine.ts 是纯函数**:所有 FSRS 数学不碰数据库,因此能用单元测试覆盖(rating 顺序、stability 增长、lapse→Relearning、retention 敏感度、状态映射等)。
- **scheduler.ts 管数据库**:取队列走 `@@index([userId, due, state])` 复合索引;每次评分写一条带「评分前快照」的 ReviewLog,既支持撤销,也为将来的 FSRS 参数优化器提供训练数据。
- **Mastered 不入库**:由 `stability ≥ 21天` 在查询层派生,改阈值无需数据迁移。

## 后续可加(非必需)
- PWA 离线壳(`next-pwa`)
- FSRS 参数优化:用累积的 ReviewLog 反向优化每个用户的 `fsrsParams`
- 单词编辑/删除 UI(API 层已可扩展)
