export interface CerInputData {
  topic: string;
  claim: string;
  evidence: string;
  reasoning: string;
}

export interface CerScores {
  overall: number;
  question: number;
  claim: number;
  evidence: number;
  reasoning: number;
}

export interface CerStructureCheck {
  is_claim_confused_with_observation: boolean;
  is_reasoning_just_restating_evidence: boolean;
  is_principle_disconnected_from_data: boolean;
}

export interface CerFeedback {
  strengths: string;
  improvements: string;
  guiding_hint: string;
}

export interface AnalysisResult {
  diagnosis_thought?: string;
  scores: CerScores;
  structure_check: CerStructureCheck;
  feedback: CerFeedback;
}

export interface LegacyAnalysisResult {
  overall_score: number;
  overall_comment: string;
  claim_score: number;
  claim_feedback: string;
  evidence_score: number;
  evidence_feedback: string;
  reasoning_score: number;
  reasoning_feedback: string;
  achievement_badge: string;
}

export interface HistoryItem {
  id: string;
  timestamp: number;
  input: CerInputData;
  result: AnalysisResult | LegacyAnalysisResult;
}

export type ViewState = 'INPUT' | 'FEEDBACK' | 'HISTORY' | 'DETAIL';
