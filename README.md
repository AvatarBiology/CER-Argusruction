# 🧬 CER Argument Builder - 科學論證學習平台

> 一個結合 AI 智慧回饋的科學寫作輔助工具，幫助學生掌握「C主張-E證據-R推理」的論證架構。

## 📖 專案簡介

**CER Argument Builder** 是一個專為高中生物與科學探究課程設計的互動式學習平台。透過 Google Gemini AI 的語言分析能力，本系統能即時批改學生的科學論證寫作，並針對 **CER 架構** 提供具體的評分與改進建議。

### ✨ 核心功能
- **CER 引導式寫作**：分段輸入主張 (Claim)、證據 (Evidence) 與推理 (Reasoning)。
- **AI 即時評量**：數秒內獲得 0-100 的評分與詳細評語。
- **學習歷程紀錄**：自動儲存所有的練習紀錄，方便回顧進步軌跡。
- **徽章成就系統**：根據分數獲得不同等級的成就徽章。
- **深色模式介面**：沈浸式的學習體驗。

---

## 🛠️ 開發與部署 (For Developers)

本專案使用 React (Vite) 前端框架，並透過 Netlify Serverless Functions 串接 Google AI Studio (Gemini API)。

### 技術棧
* **Frontend**: React, TypeScript, Tailwind CSS
* **Backend**: Netlify Functions (Node.js)
* **AI Model**: Google Gemini (`gemini-3.1-flash-lite`，自動備援 `gemini-3.8-flash`；可透過 `GEMINI_MODEL` 自訂)

### 本地端執行 (Local Development)

1. **安裝依賴**
   ```bash
   npm install
   ```
2. **啟動開發伺服器**
   ```bash
   npm run dev
   ```

### ☁️ 部署至 Netlify

本專案已設定 `netlify.toml`，可直接連接 GitHub 進行自動部署。

**必要的環境變數 (Environment Variables):**
在 Netlify 後台 (`Site configuration` > `Environment variables`) 設定：

| Key | 必填與否 | 說明 |
| :--- | :--- | :--- |
| `GOOGLE_API_KEY` | 必填 | Google AI Studio 申請的 Gemini API 金鑰（亦相容 `GEMINI_API_KEY`） |
| `GEMINI_MODEL` | 選填 | 指定 Gemini 模型名稱（未設定時依序嘗試 `gemini-3.1-flash-lite` → `gemini-3.8-flash`） |
| `GOOGLE_SHEETS_WEBHOOK_URL` | 選填 | Google Apps Script Webhook URL，用於同步紀錄至試算表 |

---

## 📝 License

[MIT License](LICENSE) © 2025 AvatarBiology
