import React, { useState } from 'react';
import { CerInputData } from '../types';

interface InputScreenProps {
  inputData: CerInputData;
  setInputData: React.Dispatch<React.SetStateAction<CerInputData>>;
  onAnalyze: () => void;
  onGoToHistory: () => void;
  isAnalyzing: boolean;
  historyCount: number;
  errorMessage: string | null;
  onDismissError: () => void;
}

const SAMPLE_DATA: CerInputData = {
  topic: '溫度高低如何影響馬鈴薯過氧化氫酶分解雙氧水的反應速率？',
  claim: '馬鈴薯過氧化氫酶在約 35°C 時分解雙氧水的速率最快，過低或過高溫度（如 70°C）都會使反應速率明顯下降。',
  evidence:
    '實驗觀察發現：0°C 冰水組 1 分鐘僅產生少量氣泡（氧氣約 2 mL）；35°C 溫水組反應劇烈，產生大量泡沫（氧氣約 18 mL）；70°C 熱水煮沸組幾乎沒有氣泡產生（氧氣約 0 mL）。',
  reasoning:
    '過氧化氫酶是蛋白質構成的酵素，能降低雙氧水分解的活化能。在 35°C 接近酵素的最適溫度時，分子碰撞頻率高且酵素保有立體結構，因此產氣量最多；0°C 時分子動能低使反應減慢；而 70°C 高溫會破壞酵素的蛋白質三級結構造成變性失活，因此無法催化分解產生氧氣。',
};

interface FieldConfig {
  key: keyof CerInputData;
  code: string;
  title: string;
  weight: string;
  badgeClass: string;
  borderFocusClass: string;
  placeholder: string;
  hint: string;
  pitfall: string;
  isTextarea?: boolean;
}

const FIELDS: FieldConfig[] = [
  {
    key: 'topic',
    code: 'Q',
    title: '探究題目 (Question)',
    weight: '10%',
    badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-400/30',
    borderFocusClass: 'focus:border-sky-400 focus:ring-sky-400/30',
    placeholder: '例如：不同濃度的蔗糖溶液如何影響植物細胞的滲透壓變化？',
    hint: '寫出明確、具體，且能透過實驗觀察或數據驗證的科學問題。',
    pitfall: '避免只寫寬泛名詞（如「滲透作用」），請寫成可驗證的問句或變因關係。',
    isTextarea: false,
  },
  {
    key: 'claim',
    code: 'C',
    title: '主張 (Claim)',
    weight: '25%',
    badgeClass: 'bg-teal-500/15 text-teal-300 border-teal-400/30',
    borderFocusClass: 'focus:border-teal-400 focus:ring-teal-400/30',
    placeholder: '直接回答探究題目的結論或假說，並說明變因之間的方向或關係...',
    hint: '直接且明確地回答探究題目，提出你的科學結論或假說。',
    pitfall: '常見誤區：不要把「實驗觀察到的現象或數據」直接當成主張，也別只寫「有影響」。',
    isTextarea: true,
  },
  {
    key: 'evidence',
    code: 'E',
    title: '證據 (Evidence)',
    weight: '30%',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-400/30',
    borderFocusClass: 'focus:border-amber-400 focus:ring-amber-400/30',
    placeholder: '列出實驗觀察結果、量化數據，並盡量呈現實驗組與對照組的比較...',
    hint: '記錄客觀、具體的觀察現象或量化數據（若有對照組數據請一併寫出）。',
    pitfall: '常見誤區：證據欄請保持客觀事實，不要混入個人推測或科學原理解釋。',
    isTextarea: true,
  },
  {
    key: 'reasoning',
    code: 'R',
    title: '推理 (Reasoning)',
    weight: '35%',
    badgeClass: 'bg-indigo-500/15 text-indigo-300 border-indigo-400/30',
    borderFocusClass: 'focus:border-indigo-400 focus:ring-indigo-400/30',
    placeholder: '運用生物學原理或機制，解釋為什麼上述證據能夠支持你的主張...',
    hint: '引用正確的科學原理，並清楚說明「該原理如何讓上述數據支持你的主張」。',
    pitfall: '常見誤區：不要只是重述一遍證據，也不能只背誦課本定義而沒結合本題數據。',
    isTextarea: true,
  },
];

const InputScreen: React.FC<InputScreenProps> = ({
  inputData,
  setInputData,
  onAnalyze,
  onGoToHistory,
  isAnalyzing,
  historyCount,
  errorMessage,
  onDismissError,
}) => {
  const [openTipKey, setOpenTipKey] = useState<keyof CerInputData | null>(null);

  const handleChange = (field: keyof CerInputData, value: string) => {
    setInputData((prev) => ({ ...prev, [field]: value }));
  };

  const completedCount = FIELDS.filter((f) => inputData[f.key].trim() !== '').length;
  const isFormValid = completedCount === FIELDS.length;

  const handleLoadSample = () => {
    setInputData(SAMPLE_DATA);
    onDismissError();
  };

  const handleClearAll = () => {
    setInputData({ topic: '', claim: '', evidence: '', reasoning: '' });
    onDismissError();
  };

  return (
    <div className="min-h-screen w-full bg-background-dark text-slate-100">
      {/* Top Sticky App Bar */}
      <header className="sticky top-0 z-20 border-b border-white/10 bg-background-dark/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl border border-primary/30 bg-primary/15 text-primary shadow-sm">
              <span className="material-symbols-outlined">biotech</span>
            </div>
            <div>
              <h1 className="text-base font-bold tracking-wide text-white sm:text-lg">
                CER 科學論證工作坊
              </h1>
              <p className="text-xs text-slate-400">高中生物探究與實作｜AI 老師引導批改</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onGoToHistory}
            className="relative flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/10 bg-card-dark px-3 text-sm font-medium text-slate-200 transition hover:border-primary/40 hover:bg-surface-dark active:scale-[0.98]"
          >
            <span className="material-symbols-outlined text-lg text-primary">history</span>
            <span className="hidden sm:inline">練習紀錄</span>
            {historyCount > 0 && (
              <span className="rounded-full bg-primary/20 px-1.5 py-0.5 text-xs font-bold text-primary">
                {historyCount}
              </span>
            )}
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-4 px-4 pb-32 pt-5 sm:space-y-5 sm:px-6">
        {/* Progress & Quick Actions Card */}
        <section className="rounded-2xl border border-white/10 bg-card-dark/90 p-4 shadow-lg">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {FIELDS.map((field) => {
                const filled = inputData[field.key].trim() !== '';
                return (
                  <span
                    key={field.key}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                      filled
                        ? field.badgeClass
                        : 'border-white/10 bg-surface-dark/60 text-slate-400'
                    }`}
                  >
                    <span>{field.code}</span>
                    {filled && (
                      <span className="material-symbols-outlined text-xs">check</span>
                    )}
                  </span>
                );
              })}
              <span className="ml-1 text-xs text-slate-400">
                完成 {completedCount}/{FIELDS.length}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleLoadSample}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-primary/30 bg-primary/10 px-3 text-xs font-medium text-primary transition hover:bg-primary/20 active:scale-[0.98]"
              >
                <span className="material-symbols-outlined text-sm">auto_fix_high</span>
                載入生物範例
              </button>
              {completedCount > 0 && (
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-white/10 bg-surface-dark px-2.5 text-xs font-medium text-slate-300 transition hover:bg-white/10"
                >
                  清空
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Inline Error Alert */}
        {errorMessage && (
          <div
            role="alert"
            className="flex items-start justify-between gap-3 rounded-2xl border border-rose-400/40 bg-rose-500/10 p-4 text-sm text-rose-200 shadow-lg"
          >
            <div className="flex items-start gap-2.5">
              <span className="material-symbols-outlined mt-0.5 text-rose-400">error</span>
              <div>
                <p className="font-semibold text-rose-300">分析未完成</p>
                <p className="mt-0.5 leading-relaxed text-rose-200/90">{errorMessage}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onDismissError}
              className="flex size-8 shrink-0 items-center justify-center rounded-lg text-rose-300 hover:bg-rose-400/20"
              aria-label="關閉錯誤訊息"
            >
              <span className="material-symbols-outlined text-lg">close</span>
            </button>
          </div>
        )}

        {/* Q-C-E-R Input Cards */}
        {FIELDS.map((field) => {
          const value = inputData[field.key];
          const isTipOpen = openTipKey === field.key;
          const isFilled = value.trim().length > 0;

          return (
            <section
              key={field.key}
              className="rounded-2xl border border-white/10 bg-card-dark p-4 shadow-lg transition hover:border-white/20 sm:p-5"
            >
              <div className="mb-2 flex items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-0.5 text-xs font-bold ${field.badgeClass}`}
                  >
                    {field.code} · {field.weight}
                  </span>
                  <label
                    htmlFor={`field-${field.key}`}
                    className="text-base font-bold text-white sm:text-lg"
                  >
                    {field.title}
                  </label>
                </div>

                <button
                  type="button"
                  onClick={() => setOpenTipKey(isTipOpen ? null : field.key)}
                  className={`inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-lg border px-2.5 text-xs font-medium transition ${
                    isTipOpen
                      ? 'border-primary/40 bg-primary/15 text-primary'
                      : 'border-white/10 bg-surface-dark/80 text-slate-300 hover:text-white'
                  }`}
                >
                  <span className="material-symbols-outlined text-sm">
                    {isTipOpen ? 'expand_less' : 'help'}
                  </span>
                  <span>寫作提示</span>
                </button>
              </div>

              <p className="mb-3 text-xs leading-relaxed text-slate-400 sm:text-sm">
                {field.hint}
              </p>

              {isTipOpen && (
                <div className="mb-3 rounded-xl border border-primary/25 bg-surface-dark/90 p-3 text-xs leading-relaxed text-slate-200">
                  <span className="font-semibold text-primary">評量重點提醒：</span>
                  {field.pitfall}
                </div>
              )}

              {field.isTextarea ? (
                <textarea
                  id={`field-${field.key}`}
                  rows={field.key === 'reasoning' ? 4 : 3}
                  className={`w-full resize-y rounded-xl border border-white/10 bg-surface-dark/90 p-3.5 text-base leading-relaxed text-white placeholder-slate-500 outline-none ring-2 ring-transparent transition ${field.borderFocusClass}`}
                  placeholder={field.placeholder}
                  value={value}
                  onChange={(e) => handleChange(field.key, e.target.value)}
                />
              ) : (
                <input
                  id={`field-${field.key}`}
                  type="text"
                  className={`w-full rounded-xl border border-white/10 bg-surface-dark/90 p-3.5 text-base text-white placeholder-slate-500 outline-none ring-2 ring-transparent transition ${field.borderFocusClass}`}
                  placeholder={field.placeholder}
                  value={value}
                  onChange={(e) => handleChange(field.key, e.target.value)}
                />
              )}

              <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                <span>{isFilled ? '已填寫內容' : '必填欄位'}</span>
                <span>{value.trim().length} 字</span>
              </div>
            </section>
          );
        })}

        {/* Privacy Notice for High School Classrooms */}
        <p className="px-1 text-center text-xs leading-relaxed text-slate-500">
          提醒：請勿在作答內容中填寫真實姓名、學號等個人隱私資料；送出後約需 2–5 秒進行 AI 四維度論證診斷。
        </p>
      </main>

      {/* Bottom Sticky Action Bar */}
      <div className="safe-bottom fixed bottom-0 left-0 right-0 z-20 border-t border-white/10 bg-background-dark/90 px-4 pt-3 backdrop-blur-md">
        <div className="mx-auto max-w-3xl">
          <button
            type="button"
            onClick={onAnalyze}
            disabled={!isFormValid || isAnalyzing}
            className={`flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl text-base font-bold transition-all sm:text-lg ${
              !isFormValid || isAnalyzing
                ? 'cursor-not-allowed border border-white/10 bg-surface-dark text-slate-500'
                : 'bg-primary text-slate-950 shadow-lg shadow-primary/20 hover:bg-primary-hover active:scale-[0.99]'
            }`}
          >
            {isAnalyzing ? (
              <>
                <svg className="h-5 w-5 animate-spin text-primary" viewBox="0 0 24 24" fill="none">
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-85"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                  />
                </svg>
                <span className="text-slate-200">生物老師正在診斷 Q-C-E-R 邏輯...</span>
              </>
            ) : (
              <>
                <span className="material-symbols-outlined">auto_awesome</span>
                <span>{isFormValid ? '開始 AI 論證診斷' : '請先完成 Q · C · E · R 四個欄位'}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default InputScreen;
