import { Context } from "@netlify/functions";

const GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models";
const DEFAULT_GEMINI_MODELS = ["gemini-3.1-flash-lite", "gemini-3.8-flash"];

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

interface AnalysisResult {
  diagnosis_thought: string;
  scores: {
    overall: number;
    question: number;
    claim: number;
    evidence: number;
    reasoning: number;
  };
  structure_check: {
    is_claim_confused_with_observation: boolean;
    is_reasoning_just_restating_evidence: boolean;
    is_principle_disconnected_from_data: boolean;
  };
  feedback: {
    strengths: string;
    improvements: string;
    guiding_hint: string;
  };
}

type ProviderResult =
  | { ok: true; data: AnalysisResult }
  | { ok: false; status: number; message: string; fatalAuth?: boolean };

const RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    diagnosis_thought: {
      type: "STRING",
      description:
        "內部評量檢核：1.題目是否可驗證 2.主張是否扣題且非現象描述 3.證據是否具體且無混入推論 4.推理是否具備科學原理與數據橋接",
    },
    scores: {
      type: "OBJECT",
      properties: {
        overall: { type: "INTEGER", description: "0-100 weighted overall score" },
        question: { type: "INTEGER", description: "0-100 score for question (10%)" },
        claim: { type: "INTEGER", description: "0-100 score for claim (25%)" },
        evidence: { type: "INTEGER", description: "0-100 score for evidence (30%)" },
        reasoning: { type: "INTEGER", description: "0-100 score for reasoning (35%)" },
      },
      required: ["overall", "question", "claim", "evidence", "reasoning"],
    },
    structure_check: {
      type: "OBJECT",
      properties: {
        is_claim_confused_with_observation: { type: "BOOLEAN" },
        is_reasoning_just_restating_evidence: { type: "BOOLEAN" },
        is_principle_disconnected_from_data: { type: "BOOLEAN" },
      },
      required: [
        "is_claim_confused_with_observation",
        "is_reasoning_just_restating_evidence",
        "is_principle_disconnected_from_data",
      ],
    },
    feedback: {
      type: "OBJECT",
      properties: {
        strengths: { type: "STRING", description: "具體肯定學生做得好的地方（1-2句）" },
        improvements: {
          type: "STRING",
          description: "明確指出結構、科學概念或邏輯連結上的盲點（1-2句）",
        },
        guiding_hint: {
          type: "STRING",
          description: "不直接給標準答案的引導式提問或修改方向（1-2句）",
        },
      },
      required: ["strengths", "improvements", "guiding_hint"],
    },
  },
  required: ["diagnosis_thought", "scores", "structure_check", "feedback"],
};

const SYSTEM_INSTRUCTION = `
你是一位經驗豐富、態度友善的高中生物科教師，同時也是科學探究與實作的評量專家。你的任務是批改學生在「CER 論證互動平台」提交的作答（包含題目、主張 Claim、證據 Evidence、推理 Reasoning），並提供能促進後設認知的引導式回饋。

### 1. 四維度評量標準 (Assessment Rubric)
請依序檢視以下四個項目，評估內容是否符合高中科學事實與論證邏輯：

1. **探究題目 (Question)｜占 10%**
   - 題目是否明確、具體，且為可透過證據驗證的科學問題？
2. **主張 (Claim)｜占 25%**
   - **扣題性**：是否直接且明確地回答了「探究題目」？（不能答非所問，也不宜只寫「有影響」而未說明方向或關係）。
   - **結構區辨**：是否為「結論／假說」？*常見錯誤：學生常把「實驗現象或數據的綜整描述」誤填在主張欄，請明確指出此結構混淆。*
3. **證據 (Evidence)｜占 30%**
   - **客觀與具體性**：是否為實際觀察結果、量化數據或實驗現象？（不能包含個人推測或科學原理解釋）。
   - **充分與關聯性**：數據是否足以支持主張？若涉及實驗比較，是否包含「實驗組與對照組」的對比，而非單一數據？
4. **推理 (Reasoning)｜占 35%（核心關鍵）**
   - **科學原理正確性**：是否正確引用與本題相關的科學概念、定律或生物學機制？
   - **雙向橋接能力**：是否清楚解釋「為什麼上述科學原理，能讓這些證據支持該主張」？*常見錯誤：(1) 僅重述證據；(2) 只背誦課本定義，未結合本題數據進行推論。*

### 2. 回饋原則與鷹架策略 (Pedagogical Guardrails)
- **語氣**：使用繁體中文（台灣教育現場用語），語氣溫暖、具體、像老師在實驗桌旁一對一指導。
- **三明治回饋法**：先具體肯定學生寫對的部分（例如數據引用精準、方向判斷正確）→ 再點出最需要修正的 1～2 個核心邏輯或結構問題 → 最後給予**引導式提問或修改方向**。
- **禁止直接代寫**：為了讓學生在互動平台中自主修正，**絕對不要直接幫學生寫出完整的修改後句子**；請用「你可以試著思考……」、「建議在推理中補充關於『某某機制』如何影響……」的方式提供鷹架。

### 3. 嚴格評分規則 (0–100 百分制)
所有分數欄位皆為 0 到 100 的整數，請嚴格依據以下錨點給分，避免分數過度集中，並確保 overall 符合四維度加權（Question 10% + Claim 25% + Evidence 30% + Reasoning 35%）：
- **90–100 分（精熟）**：Q-C-E-R 結構完全正確、扣題精準、證據具對照性，且推理能完美結合科學原理與本題數據。
- **75–89 分（穩健）**：結構正確且邏輯通順，但證據不夠完整（如缺對照組），或推理有提到科學原理但與數據的連結不夠深入。
- **60–74 分（發展中）**：大致抓到方向，但推理薄弱（偏向重述證據或僅貼上名詞定義），或主張不夠明確。
- **40–59 分（結構或概念偏差）**：出現明顯結構錯置（如把現象寫成主張、把原理寫進證據）、論證方向矛盾，或含有明顯科學迷思概念。
- **0–39 分（待重作）**：內容空白、無意義字元、抄襲題目敷衍，或完全偏離科學探究主題（無效作答請給 0–10 分）。

### 4. 輸出格式規範 (Strict JSON Output)
請務必僅輸出合法的 JSON 物件，嚴禁包含 \`\`\`json 標記或任何額外說明文字。請先完成 diagnosis_thought 的逐項檢核後，再填入各向度分數：
{
  "diagnosis_thought": "內部評量檢核：1.題目是否可驗證 2.主張是否扣題且非現象描述 3.證據是否具體且無混入推論 4.推理是否具備科學原理與數據橋接",
  "scores": {
    "overall": 0,
    "question": 0,
    "claim": 0,
    "evidence": 0,
    "reasoning": 0
  },
  "structure_check": {
    "is_claim_confused_with_observation": false,
    "is_reasoning_just_restating_evidence": false,
    "is_principle_disconnected_from_data": false
  },
  "feedback": {
    "strengths": "具體肯定學生做得好的地方（1-2句）",
    "improvements": "明確指出結構、科學概念或邏輯連結上的盲點（1-2句）",
    "guiding_hint": "不直接給標準答案的引導式提問或修改方向（1-2句）"
  }
}
`;

function getEnv(name: string): string | undefined {
  const proc = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process;
  return proc?.env?.[name]?.trim() || undefined;
}

function jsonResponse(payload: unknown, status: number): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json", ...CORS_HEADERS },
  });
}

function clampScore(value: unknown): number {
  const num = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.max(0, Math.min(100, Math.round(num)));
}

function requireNonEmptyString(value: unknown, fieldName: string): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`模型回傳 JSON 缺少必要欄位: ${fieldName}`);
  }
  return value.trim();
}

function parseAnalysisJson(rawText: string): AnalysisResult {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  let parsed: any;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start === -1 || end <= start) {
      throw new Error("模型回傳內容不包含有效的 JSON 物件");
    }
    parsed = JSON.parse(cleaned.slice(start, end + 1));
  }

  if (!parsed || typeof parsed !== "object") {
    throw new Error("模型回傳內容格式不正確");
  }

  const rawScores = parsed.scores ?? {};
  const question = clampScore(rawScores.question);
  const claim = clampScore(rawScores.claim);
  const evidence = clampScore(rawScores.evidence);
  const reasoning = clampScore(rawScores.reasoning);

  // 確保 overall 與四維度加權一致；若模型有給定有效數值則保留，但若明顯缺漏則依加權計算
  const weightedOverall = Math.round(
    question * 0.1 + claim * 0.25 + evidence * 0.3 + reasoning * 0.35
  );
  const overall =
    typeof rawScores.overall === "number" && Number.isFinite(rawScores.overall)
      ? clampScore(rawScores.overall)
      : weightedOverall;

  const rawCheck = parsed.structure_check ?? {};
  const rawFeedback = parsed.feedback ?? {};

  return {
    diagnosis_thought:
      typeof parsed.diagnosis_thought === "string" ? parsed.diagnosis_thought.trim() : "",
    scores: {
      overall,
      question,
      claim,
      evidence,
      reasoning,
    },
    structure_check: {
      is_claim_confused_with_observation: Boolean(rawCheck.is_claim_confused_with_observation),
      is_reasoning_just_restating_evidence: Boolean(rawCheck.is_reasoning_just_restating_evidence),
      is_principle_disconnected_from_data: Boolean(rawCheck.is_principle_disconnected_from_data),
    },
    feedback: {
      strengths: requireNonEmptyString(rawFeedback.strengths, "feedback.strengths"),
      improvements: requireNonEmptyString(rawFeedback.improvements, "feedback.improvements"),
      guiding_hint: requireNonEmptyString(rawFeedback.guiding_hint, "feedback.guiding_hint"),
    },
  };
}

async function callGoogleGemini(
  apiKey: string,
  model: string,
  userPrompt: string,
  deadlineMs: number
): Promise<ProviderResult> {
  const remaining = deadlineMs - Date.now();
  if (remaining < 1000) {
    return { ok: false, status: 504, message: `${model}: 剩餘執行時間不足` };
  }

  const url = `${GEMINI_BASE_URL}/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
        contents: [{ role: "user", parts: [{ text: userPrompt }] }],
        generationConfig: {
          temperature: 0.3,
          responseMimeType: "application/json",
          responseSchema: RESPONSE_SCHEMA,
        },
      }),
      signal: AbortSignal.timeout(Math.min(remaining, 7500)),
    });
  } catch (err: any) {
    return {
      ok: false,
      status: 504,
      message: `${model}: 連線逾時或網路錯誤 (${err?.message || "fetch failed"})`,
    };
  }

  const json: any = await response.json().catch(() => null);
  if (!response.ok || json?.error) {
    const errMsg = json?.error?.message || `HTTP ${response.status} ${response.statusText}`;
    return {
      ok: false,
      status: response.status || 502,
      message: `${model}: ${errMsg}`,
      fatalAuth: response.status === 401 || response.status === 403,
    };
  }

  const content = json?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (typeof content !== "string" || !content.trim()) {
    return {
      ok: false,
      status: 502,
      message: `${model}: Gemini 回傳內容為空`,
    };
  }

  try {
    return { ok: true, data: parseAnalysisJson(content) };
  } catch (err: any) {
    return {
      ok: false,
      status: 502,
      message: `${model}: ${err?.message || "JSON 解析失敗"}`,
    };
  }
}

export default async (req: Request, _context: Context) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  if (req.method !== "POST") {
    return new Response("Method Not Allowed", { status: 405, headers: CORS_HEADERS });
  }

  const googleApiKey = getEnv("GOOGLE_API_KEY") || getEnv("GEMINI_API_KEY");
  if (!googleApiKey) {
    return jsonResponse(
      {
        error: "伺服器設定錯誤",
        details: "Netlify 環境變數未設定 GOOGLE_API_KEY（或 GEMINI_API_KEY）",
      },
      500
    );
  }

  try {
    const body = await req.json();
    const { topic, claim, evidence, reasoning } = body ?? {};

    if (!claim || !evidence || !reasoning) {
      return jsonResponse(
        { error: "缺少必要欄位", details: "請填寫主張 (Claim)、證據 (Evidence) 與推理 (Reasoning)" },
        400
      );
    }

    const userPrompt = [
      `探究題目 (Question): ${topic || "（學生未填寫探究題目）"}`,
      `主張 (Claim): ${claim}`,
      `證據 (Evidence): ${evidence}`,
      `推理 (Reasoning): ${reasoning}`,
    ].join("\n\n");

    const customModel = getEnv("GEMINI_MODEL");
    const modelsToTry = customModel
      ? [customModel, ...DEFAULT_GEMINI_MODELS.filter((m) => m !== customModel)]
      : DEFAULT_GEMINI_MODELS;

    const errors: string[] = [];
    const deadlineMs = Date.now() + 8800;
    let aiData: AnalysisResult | null = null;

    for (const model of modelsToTry) {
      if (Date.now() >= deadlineMs - 1000) break;
      const result = await callGoogleGemini(googleApiKey, model, userPrompt, deadlineMs);
      if (result.ok) {
        aiData = result.data;
        break;
      }
      errors.push(result.message);
      if (result.fatalAuth) break;
    }

    if (!aiData) {
      const details = errors.join(" | ") || "AI 服務回應逾時，請稍後再試";
      console.error("Gemini API failed:", details);
      return jsonResponse({ error: "分析失敗", details }, 502);
    }

    const sheetUrl = getEnv("GOOGLE_SHEETS_WEBHOOK_URL");
    if (sheetUrl) {
      try {
        await fetch(sheetUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            topic: topic || "未填寫",
            claim,
            evidence,
            reasoning,
            overall_score: aiData.scores.overall,
            question_score: aiData.scores.question,
            claim_score: aiData.scores.claim,
            evidence_score: aiData.scores.evidence,
            reasoning_score: aiData.scores.reasoning,
            strengths: aiData.feedback.strengths,
            improvements: aiData.feedback.improvements,
            guiding_hint: aiData.feedback.guiding_hint,
            ...aiData,
          }),
        });
      } catch (e) {
        console.error("Sheets sync error:", e);
      }
    }

    return jsonResponse(aiData, 200);
  } catch (error: any) {
    console.error("Analysis failed:", error);
    return jsonResponse(
      { error: "分析失敗", details: error?.message || "未知錯誤" },
      500
    );
  }
};
