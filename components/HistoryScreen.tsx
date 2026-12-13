import React, { useState } from 'react';
import { HistoryItem } from '../types';
import { getMasteryTier, normalizeAnalysisResult } from '../utils/cerHelpers';

interface HistoryScreenProps {
  history: HistoryItem[];
  onSelect: (item: HistoryItem) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
  onBack: () => void;
}

const HistoryScreen: React.FC<HistoryScreenProps> = ({
  history,
  onSelect,
  onDelete,
  onClearAll,
  onBack,
}) => {
  const [confirmClear, setConfirmClear] = useState(false);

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
            <span className="hidden sm:inline">返回作答</span>
          </button>

          <h1 className="text-base font-bold tracking-wide text-white sm:text-lg">
            學習歷程紀錄
          </h1>

          <div className="flex min-w-[44px] justify-end">
            {history.length > 0 && (
              confirmClear ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onClearAll();
                      setConfirmClear(false);
                    }}
                    className="rounded-lg bg-rose-500/20 px-2.5 py-1.5 text-xs font-bold text-rose-300 hover:bg-rose-500/30"
                  >
                    確定清空
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="rounded-lg bg-surface-dark px-2 py-1.5 text-xs text-slate-300"
                  >
                    取消
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="flex min-h-[40px] items-center gap-1 rounded-xl px-2.5 text-xs font-medium text-slate-400 transition hover:bg-white/10 hover:text-rose-300"
                >
                  <span className="material-symbols-outlined text-base">delete_sweep</span>
                  <span className="hidden sm:inline">清空</span>
                </button>
              )
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6">
        {history.length === 0 ? (
          <div className="mt-16 flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-card-dark/50 p-10 text-center">
            <span className="material-symbols-outlined text-5xl text-slate-500">history_edu</span>
            <p className="mt-4 text-base font-medium text-slate-300">尚未有任何論證分析紀錄</p>
            <p className="mt-1 text-xs text-slate-500">
              完成一次 Q-C-E-R 分析後，紀錄會自動儲存在這台裝置上。
            </p>
            <button
              type="button"
              onClick={onBack}
              className="mt-5 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-primary-hover"
            >
              開始第一筆論證
            </button>
          </div>
        ) : (
          <div className="space-y-3.5">
            {history.map((item) => {
              const normalized = normalizeAnalysisResult(item.result);
              const tier = getMasteryTier(normalized.scores.overall);

              return (
                <div
                  key={item.id}
                  onClick={() => onSelect(item)}
                  className="group flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-white/10 bg-card-dark p-4 shadow-md transition hover:border-primary/40 hover:bg-surface-dark/90 active:scale-[0.995]"
                >
                  <div className="min-w-0 flex-1">
                    <div className="mb-1.5 flex flex-wrap items-center gap-2">
                      <span className="text-xs text-slate-400">{formatDate(item.timestamp)}</span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[11px] font-bold ${tier.borderClass} ${tier.bgClass} ${tier.textClass}`}
                      >
                        {tier.label}
                      </span>
                    </div>
                    <p className="line-clamp-2 text-sm font-semibold leading-snug text-white sm:text-base">
                      {item.input.topic || '未指定探究題目'}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                      <span>Q {normalized.scores.question}</span>
                      <span>·</span>
                      <span>C {normalized.scores.claim}</span>
                      <span>·</span>
                      <span>E {normalized.scores.evidence}</span>
                      <span>·</span>
                      <span>R {normalized.scores.reasoning}</span>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <div className="text-right">
                      <span className={`text-2xl font-bold ${tier.textClass}`}>
                        {normalized.scores.overall}
                      </span>
                      <span className="block text-[11px] text-slate-500">分</span>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDelete(item.id);
                      }}
                      className="flex size-9 items-center justify-center rounded-lg text-slate-500 transition hover:bg-rose-500/15 hover:text-rose-300"
                      title="刪除此筆紀錄"
                      aria-label="刪除此筆紀錄"
                    >
                      <span className="material-symbols-outlined text-lg">delete</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
};

export default HistoryScreen;
