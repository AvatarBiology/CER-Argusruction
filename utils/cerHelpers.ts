import { AnalysisResult, LegacyAnalysisResult } from '../types';

export interface MasteryTier {
  label: string;
  badge: string;
  textClass: string;
  bgClass: string;
  borderClass: string;
  barClass: string;
}

export function getMasteryTier(score: number): MasteryTier {
  if (score >= 90) {
    return {
      label: '精熟',
      badge: '科學論證大師',
      textClass: 'text-emerald-300',
      bgClass: 'bg-emerald-500/15',
      borderClass: 'border-emerald-400/30',
      barClass: 'bg-emerald-400',
    };
  }
  if (score >= 75) {
    return {
      label: '穩健',
      badge: '嚴謹探究者',
      textClass: 'text-teal-300',
      bgClass: 'bg-teal-500/15',
      borderClass: 'border-teal-400/30',
      barClass: 'bg-teal-400',
    };
  }
  if (score >= 60) {
    return {
      label: '發展中',
      badge: '潛力觀察員',
      textClass: 'text-amber-300',
      bgClass: 'bg-amber-500/15',
      borderClass: 'border-amber-400/30',
      barClass: 'bg-amber-400',
    };
  }
  if (score >= 40) {
    return {
      label: '結構／概念待釐清',
      badge: '邏輯校準中',
      textClass: 'text-orange-300',
      bgClass: 'bg-orange-500/15',
      borderClass: 'border-orange-400/30',
      barClass: 'bg-orange-400',
    };
  }
  return {
    label: '待重作',
    badge: '探索起點',
    textClass: 'text-rose-300',
    bgClass: 'bg-rose-500/15',
    borderClass: 'border-rose-400/30',
    barClass: 'bg-rose-400',
  };
}

export function isNewAnalysisResult(
  result: AnalysisResult | LegacyAnalysisResult
): result is AnalysisResult {
  return 'scores' in result && 'feedback' in result && 'structure_check' in result;
}

export function normalizeAnalysisResult(
  raw: AnalysisResult | LegacyAnalysisResult
): AnalysisResult {
  if (isNewAnalysisResult(raw)) {
    return raw;
  }

  return {
    scores: {
      overall: raw.overall_score ?? 0,
      question: raw.overall_score ?? 0,
      claim: raw.claim_score ?? 0,
      evidence: raw.evidence_score ?? 0,
      reasoning: raw.reasoning_score ?? 0,
    },
    structure_check: {
      is_claim_confused_with_observation: false,
      is_reasoning_just_restating_evidence: false,
      is_principle_disconnected_from_data: false,
    },
    feedback: {
      strengths: raw.overall_comment || '已完成論證作答。',
      improvements: [
        raw.claim_feedback && `主張：${raw.claim_feedback}`,
        raw.evidence_feedback && `證據：${raw.evidence_feedback}`,
        raw.reasoning_feedback && `推理：${raw.reasoning_feedback}`,
      ]
        .filter(Boolean)
        .join('\n'),
      guiding_hint: '可回到編輯畫面，針對上述建議調整各欄位的論證連結。',
    },
  };
}
