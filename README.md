# Politics Timeline（政治大事記互動式時間軸）

一個零相依、可直接部署至 GitHub Pages 的互動式政治事件時間軸網站。採用中央垂直主軸搭配左右交錯節點與折線連接設計，並提供上方年份篩選、關鍵字即時搜尋、事件詳情檢視以及 CSV / JSON 資料匯入匯出功能。

## 主要功能

- **上方年份篩選**：支援下拉選單與一鍵年份快選標籤，並即時顯示各年份事件數量。
- **事件關鍵字搜尋**：即時篩選標題、摘要、詳情、分類與標籤，並自動螢光標記命中關鍵字（按 `/` 可快速聚焦搜尋框）。
- **分類與熱門關鍵字標籤**：點選任一分類色票或關鍵字標籤即可快速篩選。
- **互動事件卡片與詳情視窗**：點擊日期膠囊或卡片可展開詳細背景、使用上下筆切換事件，亦可直接新增、編輯或刪除事件。
- **匯入 / 匯出**：支援匯出成 `events.json` 或 `events.csv`，方便用 Excel / Google Sheets 編輯後匯入。

## 如何直接用表格更新資料

網頁會直接讀取以下兩個 CSV 表格（皆已附 UTF-8 BOM，可直接用 Excel、Google Sheets 或 VS Code 編輯）：

1. **`data/events.csv`**（事件清單）
   - 欄位：`date,displayDate,category,title,summary,details,keywords,images`
   - `date` 支援 `YYYY-MM-DD` 或 Excel 自動轉換的 `YYYY/M/D`；`displayDate` 留空會自動轉成中文日期；`keywords` 與 `images` 多筆皆以 `|` 分隔。
   - **圖片管理**：將圖片放入 `images/` 資料夾，在 `images` 欄位填寫檔名（例如 `2024-05-28.jpg` 或 `pic1.jpg|pic2.png`），點擊「查看詳情」即可瀏覽並點擊放大。
2. **`data/categories.csv`**（分類與代表色）
   - 欄位：`name,color`（例如 `網軍主打主題,#d9486b`）

修改並儲存這兩個 CSV 後，重新整理網頁就會自動載入最新內容！

也可以在網頁點擊右上角 **新增事件** / **匯入/匯出**，完成後點 **匯出 CSV** 直接覆蓋 `data/events.csv`。

## 本地預覽

可直接雙擊開啟 `index.html`，或透過任何靜態伺服器預覽（例如 Python / Node.js）：

```bash
npx serve .
```
