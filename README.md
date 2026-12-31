# CarnivalTix 奇想售票平台｜前端

六角學院單人專題 #B-S-5（專題 03 活動票務系統）的前端。後端與資料庫在 [hex_individual_project2_db](https://github.com/roklul/hex_individual_project2_db)。

Vue 3（Composition API）+ Vite + Pinia + Vue Router + Bootstrap 5.3 + Sass，樣式沿用課程範例 06-carnival-style（嘉年華主題樂園）。

## 啟動

需求：Node.js 22.18 以上（或 24.12 以上）。

```bash
cd hex_individual_project2_front
cp .env.example .env   # VITE_API_BASE_URL 預設 http://localhost:3000/api/v1
npm install
npm run dev            # http://localhost:5173
```

| 指令 | 用途 |
| --- | --- |
| `npm run dev` | 開發伺服器 |
| `npm run build` | 打包到 `dist/` |
| `npm run preview` | 預覽打包結果 |
| `npm run test:unit` | Vitest 單元測試 |
| `npm run lint` | oxlint + ESLint（會自動修正） |
| `npm run format` | Prettier 格式化 `src/` |

## 目錄

```txt
src/
├─ api/             # axios 實例（自動帶 JWT）與各組 API 函式
├─ assets/styles/   # Sass：main.scss 進入點、_variables（design token）、_base、components/、pages/
├─ components/      # 共用元件（layout/ 為頁首、頁尾、Logo）
├─ constants/       # MAX_TICKETS_PER_ORDER = 4、角色常數
├─ router/          # 路由與 Navigation Guard（requiresAuth、roles、guestOnly）
├─ stores/          # Pinia：auth（token、user、role）
└─ views/           # 頁面；organizer/ 為主辦方後台與掃碼驗票
```

## 路由

| 路徑 | 頁面 | 權限 |
| --- | --- | --- |
| `/` | 首頁（活動列表） | 公開 |
| `/events/:id` | 活動詳情、購票、評論提問 | 公開（購票需登入） |
| `/tickets` | 我的票夾 | member |
| `/login` | 登入／註冊（同頁切換） | 未登入 |
| `/organizer` | 主辦方後台（活動管理／銷售與收入／提問回覆三分頁） | organizer |
| `/organizer/scan` | 掃碼驗票（vue-qrcode-reader） | organizer |

舊網址 `/events` 轉到 `/`，`/register` 轉到 `/login?mode=register`。健康檢查 `/api/health` 不加 `/v1`，其餘 API 前綴為 `/api/v1`。

## 樣式

- 只在 `assets/styles/_variables.scss` 改 Bootstrap 變數；元件與頁面一律引用變數，不寫死色碼。
- 招牌元件：`.admit`（四角內凹立體入場票）、`.stamp`（入場章蓋印回彈），詳見範例站 `guideline.html`。
- 新頁面樣式放 `assets/styles/pages/_xxx.scss`，class 加頁面前綴，並在 `main.scss` 底部 `@import`。
- Bootstrap 5.3 仍用 Sass `@import`，`vite.config.js` 已關閉相關棄用警告。

## 部署到 Vercel

Vercel 會自動辨識 Vite（打包指令 `npm run build`、輸出 `dist`），`vercel.json` 讓 `/events/:id`、`/organizer/scan` 這類網址直接開啟或重新整理時不會 404。

後端上線前先用模擬資料，在 Vercel 專案的環境變數設定 `VITE_USE_MOCK=true`。這個值在打包時寫入，修改後要重新部署才會生效。模擬資料存在各自瀏覽器的 localStorage，不同裝置之間不會同步。改動示範資料時，要把 `src/api/mockServer.js` 的 `MOCK_DB_KEY` 升版，已開過網站的瀏覽器才會更新（該瀏覽器先前的模擬訂單會清空）。

接上後端時改成 `VITE_USE_MOCK=false`，並設定 `VITE_API_BASE_URL`。

## 掃碼驗票

手機後鏡頭需要 HTTPS（`localhost` 例外），實機測試請用 Vercel 的 HTTPS 網址。

先選活動再掃碼；QR Code 只放票號，別場活動的票會顯示「不屬於本活動」，活動結束後不能驗票。
