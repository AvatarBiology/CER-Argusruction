import React from 'react';
import { CerInputData, HistoryItem } from '../types';
import { getMasteryTier, normalizeAnalysisResult } from '../utils/cerHelpers';

interface HistoryDetailScreenProps {
  item: HistoryItem;
  onBack: () => void;
  onUseAsDraft: (input: CerInputData) => void;
}

const HistoryDetailScreen: React.FC<HistoryDetailScreenProps> = ({
  item,
  onBack,
  onUseAsDraft,
}) => {
  const { input } = item;
  const result = normalizeAnalysisResult(item.result);
  const { scores, feedback } = result;
  const tier = getMasteryTier(scores.overall);

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleString('zh-TW', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="min-h-screen w-full bg-background-dark text-slate-100">
      <header className="sticky top-0 z-20 border-b border-white/10 bg-background-dark/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={onBack}
            className="flex min-h-[44px] items-center gap-1 rounded-xl px-2 text-sm font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            <span className="material-symbols-outlined">arrow_back</span>
            <span className="hidden sm:inline">返回紀錄</span>
          </button>
          <h1 className="text-base font-bold tracking-wide text-white sm:text-lg">紀錄詳情</h1>
          <div className="w-10" />
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-5 px-4 pb-28 pt-5 sm:px-6">
        <section className="rounded-2xl border border-white/10 bg-card-dark p-5 shadow-lg">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs text-slate-400">{formatDate(item.timestamp)}</p>
              <h2 className="mt-1 text-lg font-bold leading-snug text-white">
                {input.topic || '未指定探究題目'}
              </h2>
              <span
                className={`mt-2 inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ${tier.borderClass} ${tier.bgClass} ${tier.textClass}`}
              >
                {tier.label} · {tier.badge}
              </span>
            </div>
            <div
              className={`flex size-16 shrink-0 flex-col items-center justify-center rounded-2xl border ${tier.borderClass} ${tier.bgClass}`}
            >
              <span className={`text-2xl font-bold ${tier.textClass}`}>{scores.overall}</span>
              <span className="text-[10px] text-slate-400">總分</span>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-4 gap-2 border-t border-white/10 pt-4 text-center text-xs">
            <div className="rounded-xl bg-surface-dark/70 p-2">
              <p className="text-sky-300">Q (10%)</p>
              <p className="mt-0.5 text-base font-bold text-white">{scores.question}</p>
            </div>
            <div className="rounded-xl bg-surface-dark/70 p-2">
              <p className="text-teal-300">C (25%)</p>
              <p className="mt-0.5 text-base font-bold text-white">{scores.claim}</p>
            </div>
            <div className="rounded-xl bg-surface-dark/70 p-2">
              <p className="text-amber-300">E (30%)</p>
              <p className="mt-0.5 text-base font-bold text-white">{scores.evidence}</p>
            </div>
            <div className="rounded-xl bg-surface-dark/70 p-2">
              <p className="text-indigo-300">R (35%)</p>
              <p className="mt-0.5 text-base font-bold text-white">{scores.reasoning}</p>
            </div>
          </div>
        </section>

        <section className="space-y-3">
          <div className="rounded-2xl border border-emerald-400/20 bg-emerald-500/10 p-4">
            <p className="mb-1 text-xs font-bold text-emerald-300">做得很棒的地方</p>
            <p className="whitespace-pre-line text-sm leading-relaxed text-slate-100">
              {feedback.strengths}
            </p>
          </div>
          <div className="rounded-2xl border border-amber-400/20 bg-amber-500/10 p-4">
            <p className="mb-1 text-xs font-bold text-amber-300">可以補強的關鍵點</p>
            <p className="whitespace-pre-line text-sm leading-relaxed text-slate-100">
              {feedback.improvements}
            </p>
          </div>
          <div className="rounded-2xl border border-primary/30 bg-primary/10 p-4">
            <p className="mb-1 text-xs font-bold text-primary">老師的引導思考與修正方向</p>
            <p className="whitespace-pre-line text-sm leading-relaxed text-slate-100">
              {feedback.guiding_hint}
            </p>
          </div>
        </section>

        <section className="space-y-3 rounded-2xl border border-white/10 bg-card-dark p-4 sm:p-5">
          <h3 className="text-sm font-bold text-slate-300">當次作答內容</h3>
          <div>
            <p className="text-xs font-semibold text-teal-300">主張 (Claim)</p>
            <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-slate-200">
              {input.claim}
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold text-amber-300">證據 (Evidence)</p>
            <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-slate-200">
              {input.evidence}
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold text-indigo-300">推理 (Reasoning)</p>
            <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-slate-200">
              {input.reasoning}
            </p>
          </div>
        </section>
      </main>

      <div className="safe-bottom fixed bottom-0 left-0 right-0 z-20 border-t border-white/10 bg-background-dark/90 px-4 pt-3 backdrop-blur-md">
        <div className="mx-auto max-w-3xl">
          <button
            type="button"
            onClick={() => onUseAsDraft(input)}
            className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-primary text-base font-bold text-slate-950 shadow-lg shadow-primary/20 transition hover:bg-primary-hover active:scale-[0.99]"
          >
            <span className="material-symbols-outlined">edit_note</span>
            <span>以此內容為草稿繼續修改</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default HistoryDetailScreen;
