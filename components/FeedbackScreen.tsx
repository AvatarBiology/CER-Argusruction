import React, { useState } from 'react';
import { AnalysisResult, CerInputData } from '../types';
import { getMasteryTier } from '../utils/cerHelpers';

interface FeedbackScreenProps {
  result: AnalysisResult;
  inputData: CerInputData;
  onRevise: () => void;
  onGoToHistory: () => void;
}

interface DimensionCardItem {
  key: 'question' | 'claim' | 'evidence' | 'reasoning';
  code: string;
  label: string;
  weight: string;
  score: number;
  accentClass: string;
}

const FeedbackScreen: React.FC<FeedbackScreenProps> = ({
  result,
  inputData,
  onRevise,
  onGoToHistory,
}) => {
  const [showSubmission, setShowSubmission] = useState(false);

  const { scores, structure_check, feedback } = result;
  const overallTier = getMasteryTier(scores.overall);

  const dimensions: DimensionCardItem[] = [
    {
      key: 'question',
      code: 'Q',
      label: '探究題目',
      weight: '10%',
      score: scores.question,
      accentClass: 'text-sky-300 border-sky-400/30 bg-sky-500/10',
    },
    {
      key: 'claim',
      code: 'C',
      label: '主張',
      weight: '25%',
      score: scores.claim,
      accentClass: 'text-teal-300 border-teal-400/30 bg-teal-500/10',
    },
    {
      key: 'evidence',
      code: 'E',
      label: '證據',
      weight: '30%',
      score: scores.evidence,
      accentClass: 'text-amber-300 border-amber-400/30 bg-amber-500/10',
    },
    {
      key: 'reasoning',
      code: 'R',
      label: '推理',
      weight: '35%',
      score: scores.reasoning,
      accentClass: 'text-indigo-300 border-indigo-400/30 bg-indigo-500/10',
    },
  ];

  const structureFlags = [
    {
      flagged: structure_check.is_claim_confused_with_observation,
      issueLabel: '主張與現象混淆：主張欄疑似寫成實驗現象描述',
      okLabel: '主張結構清楚：能直接回答問題，未與現象混淆',
    },
    {
      flagged: structure_check.is_reasoning_just_restating_evidence,
      issueLabel: '推理偏重述證據：缺少背後的科學原理推論',
      okLabel: '推理超越重述：有嘗試引入原理進行推論',
    },
    {
      flagged: structure_check.is_principle_disconnected_from_data,
      issueLabel: '原理與數據脫節：需連結科學原理與本題具體證據',
      okLabel: '雙向橋接良好：能結合科學原理與數據支持主張',
    },
  ];

  const handleDownload = () => {
    const content = `CER 科學論證四維度診斷回饋單
========================================
評量時間：${new Date().toLocaleString('zh-TW')}
總分：${scores.overall} / 100（${overallTier.label}｜${overallTier.badge}）

【四維度分項評分】
- 探究題目 (Q · 10%)：${scores.question} / 100
- 主張 (C · 25%)：${scores.claim} / 100
- 證據 (E · 30%)：${scores.evidence} / 100
- 推理 (R · 35%)：${scores.reasoning} / 100

【結構檢核診斷】
${structureFlags.map((item) => `- ${item.flagged ? '[需修正] ' + item.issueLabel : '[通過] ' + item.okLabel}`).join('\n')}

【老師的三明治引導回饋】
1. 做得很棒的地方：
${feedback.strengths}

2. 可以補強的關鍵點：
${feedback.improvements}

3. 引導思考與修正方向：
${feedback.guiding_hint}

----------------------------------------
【學生本次作答內容】
探究題目 (Q)：
${inputData.topic}

主張 (C)：
${inputData.claim}

證據 (E)：
${inputData.evidence}

推理 (R)：
${inputData.reasoning}
`;

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `CER_Feedback_${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen w-full bg-background-dark text-slate-100">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-white/10 bg-background-dark/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={onRevise}
            className="flex min-h-[44px] items-center gap-1 rounded-xl px-2 text-sm font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            <span className="material-symbols-outlined">arrow_back</span>
            <span className="hidden sm:inline">回去修改</span>
          </button>

          <h1 className="text-base font-bold tracking-wide text-white sm:text-lg">
            AI 教師診斷回饋
          </h1>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleDownload}
              className="flex size-11 items-center justify-center rounded-xl border border-white/10 bg-card-dark text-slate-200 transition hover:border-primary/40 hover:text-primary"
              title="下載回饋單 (.txt)"
              aria-label="下載回饋單"
            >
              <span className="material-symbols-outlined text-xl">download</span>
            </button>
            <button
              type="button"
              onClick={onGoToHistory}
              className="flex size-11 items-center justify-center rounded-xl border border-white/10 bg-card-dark text-slate-200 transition hover:border-primary/40 hover:text-primary"
              title="練習紀錄"
              aria-label="練習紀錄"
            >
              <span className="material-symbols-outlined text-xl">history</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-5 px-4 pb-32 pt-5 sm:px-6">
        {/* Overall Score + 4-Dimension Breakdown */}
        <section className="rounded-2xl border border-white/10 bg-card-dark p-5 shadow-xl sm:p-6">
          <div className="flex flex-col items-center justify-between gap-4 border-b border-white/10 pb-5 sm:flex-row">
            <div className="flex items-center gap-4">
              <div
                className={`flex size-20 flex-col items-center justify-center rounded-2xl border ${overallTier.borderClass} ${overallTier.bgClass}`}
              >
                <span className={`text-3xl font-bold tracking-tight ${overallTier.textClass}`}>
                  {scores.overall}
                </span>
                <span className="text-[11px] text-slate-400">總分 / 100</span>
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-bold ${overallTier.borderClass} ${overallTier.bgClass} ${overallTier.textClass}`}
                  >
                    <span className="material-symbols-outlined filled text-sm">
                      workspace_premium
                    </span>
                    {overallTier.label} · {overallTier.badge}
                  </span>
                </div>
                <p className="mt-2 text-xs text-slate-400 sm:text-sm">
                  採四維度加權評分：Q (10%) + C (25%) + E (30%) + R (35%)
                </p>
              </div>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {dimensions.map((dim) => {
              const tier = getMasteryTier(dim.score);
              return (
                <div
                  key={dim.key}
                  className="rounded-xl border border-white/10 bg-surface-dark/70 p-3"
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`rounded-md border px-1.5 py-0.5 text-[11px] font-bold ${dim.accentClass}`}
                    >
                      {dim.code} · {dim.weight}
                    </span>
                    <span className={`text-lg font-bold ${tier.textClass}`}>{dim.score}</span>
                  </div>
                  <p className="mt-1.5 text-xs font-medium text-slate-300">{dim.label}</p>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${tier.barClass}`}
                      style={{ width: `${dim.score}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Structure Diagnosis Check */}
        <section className="rounded-2xl border border-white/10 bg-card-dark p-4 shadow-lg sm:p-5">
          <div className="mb-3 flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">fact_check</span>
            <h2 className="text-base font-bold text-white">結構與邏輯診斷</h2>
          </div>
          <div className="space-y-2">
            {structureFlags.map((item, idx) => (
              <div
                key={idx}
                className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed sm:text-sm ${
                  item.flagged
                    ? 'border-amber-400/35 bg-amber-500/10 text-amber-200'
                    : 'border-emerald-400/20 bg-emerald-500/5 text-emerald-200/90'
                }`}
              >
                <span
                  className={`material-symbols-outlined mt-0.5 text-lg ${
                    item.flagged ? 'text-amber-400' : 'text-emerald-400'
                  }`}
                >
                  {item.flagged ? 'warning' : 'check_circle'}
                </span>
                <span>{item.flagged ? item.issueLabel : item.okLabel}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Sandwich Feedback Cards */}
        <section className="space-y-3.5">
          <div className="rounded-2xl border border-emerald-400/25 bg-emerald-500/10 p-4 shadow-lg sm:p-5">
            <div className="mb-2 flex items-center gap-2 text-emerald-300">
              <span className="material-symbols-outlined">thumb_up</span>
              <h2 className="text-base font-bold">做得很棒的地方</h2>
            </div>
            <p className="whitespace-pre-line text-sm leading-relaxed text-slate-100 sm:text-base">
              {feedback.strengths}
            </p>
          </div>

          <div className="rounded-2xl border border-amber-400/25 bg-amber-500/10 p-4 shadow-lg sm:p-5">
            <div className="mb-2 flex items-center gap-2 text-amber-300">
              <span className="material-symbols-outlined">manage_search</span>
              <h2 className="text-base font-bold">可以補強的關鍵點</h2>
            </div>
            <p className="whitespace-pre-line text-sm leading-relaxed text-slate-100 sm:text-base">
              {feedback.improvements}
            </p>
          </div>

          <div className="rounded-2xl border border-primary/35 bg-primary/10 p-4 shadow-lg sm:p-5">
            <div className="mb-2 flex items-center gap-2 text-primary">
              <span className="material-symbols-outlined">lightbulb</span>
              <h2 className="text-base font-bold">老師的引導思考與修正方向</h2>
            </div>
            <p className="whitespace-pre-line text-sm leading-relaxed text-slate-100 sm:text-base">
              {feedback.guiding_hint}
            </p>
          </div>
        </section>

        {/* Collapsible Student Submission */}
        <section className="rounded-2xl border border-white/10 bg-card-dark shadow-lg">
          <button
            type="button"
            onClick={() => setShowSubmission((prev) => !prev)}
            className="flex min-h-[52px] w-full items-center justify-between px-4 py-3 text-left text-sm font-semibold text-slate-200 transition hover:bg-white/5 sm:px-5"
          >
            <span className="flex items-center gap-2">
              <span className="material-symbols-outlined text-slate-400">description</span>
              檢視我提交的 Q-C-E-R 內容
            </span>
            <span className="material-symbols-outlined text-slate-400">
              {showSubmission ? 'expand_less' : 'expand_more'}
            </span>
          </button>

          {showSubmission && (
            <div className="space-y-3 border-t border-white/10 p-4 text-sm sm:p-5">
              <div>
                <p className="text-xs font-bold text-sky-300">Q · 探究題目</p>
                <p className="mt-1 leading-relaxed text-slate-200">{inputData.topic}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-teal-300">C · 主張</p>
                <p className="mt-1 whitespace-pre-line leading-relaxed text-slate-200">
                  {inputData.claim}
                </p>
              </div>
              <div>
                <p className="text-xs font-bold text-amber-300">E · 證據</p>
                <p className="mt-1 whitespace-pre-line leading-relaxed text-slate-200">
                  {inputData.evidence}
                </p>
              </div>
              <div>
                <p className="text-xs font-bold text-indigo-300">R · 推理</p>
                <p className="mt-1 whitespace-pre-line leading-relaxed text-slate-200">
                  {inputData.reasoning}
                </p>
              </div>
            </div>
          )}
        </section>
      </main>

      {/* Bottom Sticky CTA */}
      <div className="safe-bottom fixed bottom-0 left-0 right-0 z-20 border-t border-white/10 bg-background-dark/90 px-4 pt-3 backdrop-blur-md">
        <div className="mx-auto max-w-3xl">
          <button
            type="button"
            onClick={onRevise}
            className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-primary text-base font-bold text-slate-950 shadow-lg shadow-primary/20 transition hover:bg-primary-hover active:scale-[0.99] sm:text-lg"
          >
            <span className="material-symbols-outlined">edit_note</span>
            <span>根據引導回去修正論點</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default FeedbackScreen;
