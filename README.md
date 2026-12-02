# 現現設計 nowxnow Design 作品集網站

純靜態網站（HTML + CSS + JS），不用資料庫、不用伺服器程式，放在任何網頁空間都能跑。建議放 GitHub Pages：免費，也可以綁公司網域。

## 資料夾結構

```
index.html              網站本體
admin.html              作品管理（只在自己電腦上用，雙擊開啟）
css/style.css           樣式
js/app.js               網站程式
data/site.js            公司資訊（名稱、簡介、服務、聯絡方式）
data/projects.js        作品清單（標題、年份、類別、說明、圖片）
data/gallery.js         舊網站圖片清單（下載腳本自動產生）
images/logo.png         Logo
images/<作品ID>/        各作品的圖片：cover.jpg、01.jpg、02.jpg…
tools/download-old-images.bat   一鍵下載舊網站圖片
```

## 第一次設定（大約 30 分鐘）

### 1. 把舊網站的圖片搬過來（趁 Adobe 網站還在）

雙擊 `tools/download-old-images.bat`。腳本會：
- 逐一打開舊網站 36 個作品頁，下載全部 461 張圖
- 縮到最寬 2400px、存成 JPG（檔案會比原本小很多）
- 存進 `images/<作品ID>/`，並產生 `data/gallery.js`

大約 10–20 分鐘，視網路速度而定。中途斷掉就再跑一次，已下載的檔案會略過。

### 2. 填公司聯絡資訊

雙擊 `admin.html`（用 Chrome 或 Edge）→「公司資訊」分頁，填上電話、Email、地址、LINE → 按「① 連結網站資料夾」選這個資料夾 →「② 儲存變更」。

### 3. 上傳到 GitHub Pages

1. 安裝 [GitHub Desktop](https://desktop.github.com/)，登入 GitHub 帳號
2. File → Add local repository → 選這個資料夾 → 它會問要不要建立 repository，選「create a repository」
3. 按「Publish repository」，**取消勾選** Keep this code private（免費版 Pages 需要公開 repo）
4. 到 GitHub 網頁上的 repo → Settings → Pages → Source 選 `Deploy from a branch`，Branch 選 `main` / `(root)` → Save
5. 一兩分鐘後網址會出現，例如 `https://你的帳號.github.io/nowxnow/`

### 4.（選用）綁公司網域

你名片上的 `www.nowxnow.com`（如果現在有指向別的網站，改完 DNS 舊網站就會換成這個）：
1. GitHub repo → Settings → Pages → Custom domain 填 `www.nowxnow.com` → Save，勾選 Enforce HTTPS
2. 到網域商的 DNS 設定新增一筆 CNAME：`www` → `你的帳號.github.io`

## 日常更新作品

1. 雙擊 `admin.html` →「① 連結網站資料夾」
2. 「＋ 新增作品」→ 填名稱、年份、類別、說明 → 把照片拖進去（會自動縮圖存檔）
3. 勾「精選」就會出現在首頁大圖輪播與精選區（取清單中前 6 個精選）
4. 左邊 ▲▼ 調整作品順序，網站就照這個順序顯示
5. 「② 儲存變更」
6. 打開 GitHub Desktop → 左下填一句說明（例如「新增天母影城案」）→ Commit to main → Push origin

網站一兩分鐘後就會更新。

## 小提醒

- `admin.html` 也會一起上傳，但它只能讀寫你自己電腦上的資料夾，別人打開也改不到網站。如果不想讓它被看到，可以在 GitHub Desktop 裡對它按右鍵 → Ignore file。
- 給業主看單一作品時，可以直接傳作品網址，例如 `.../#/work/cmk-ximen`。
- 圖片太多會讓 repo 變大（GitHub Pages 建議 1GB 以內）。舊作品可以在 admin 裡刪掉幾張不需要的圖。
