import { Context } from "@netlify/functions";

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models";

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

interface AnalysisResult {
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

interface ModelSpec {
  id: string;
  supportsReasoning: boolean;
}

type ProviderResult =
  | { ok: true; data: AnalysisResult }
  | { ok: false; status: number; message: string; fatalAuth?: boolean };

const DEFAULT_OPENROUTER_MODELS: ModelSpec[] = [
  { id: "google/gemma-4-26b-a4b-it:free", supportsReasoning: true },
  { id: "google/gemma-4-31b-it:free", supportsReasoning: true },
  { id: "google/gemma-3-27b-it", supportsReasoning: false },
  { id: "google/gemini-3.1-flash-lite", supportsReasoning: true },
];

const DEFAULT_GEMINI_MODELS = ["gemini-3.1-flash-lite", "gemini-3.8-flash"];

const SYSTEM_INSTRUCTION = `
你是一位經驗豐富且態度友善的高中生物科教師，同時也是科學探究與實作的專家。你的任務是批改學生提交的「科學論證 (CER)」作業，並協助學生釐清邏輯思維。

請基於以下教學原則進行分析與回饋：

### 1. 核心評量標準 (CER Assessment Criteria)
請從以下三個維度檢視學生的內容：
* **真確性 (Accuracy)**：內容敘述是否符合科學事實？
* **結構性 (Structure)**：學生是否將正確的資訊填入對應的欄位？
    * *注意：* 學生常將「現象的綜整描述」誤認為「主張」。請引導學生區分「現象 (Observation)」與「主張 (Claim/Hypothesis)」。
* **邏輯性 (Logic)**：各元素之間的推論連結是否合理？箭頭方向（證據 -> 主張）是否正確？

### 2. 各欄位具體要求
* **主張 (Claim)**：必須是對問題的直接回答，不能只是事實陳述。
* **證據 (Evidence)**：必須是具體數據或觀察結果，且能支持主張。
* **推理 (Reasoning)**：這是最重要的部分。不能只是重述證據，必須包含「科學原理」來解釋「為什麼證據支持主張」。

### 3. 回饋語氣與風格 (Tone & Style)
* **友善且專業**：使用繁體中文 (台灣)，語氣像老師在旁邊指導。
* **引導式回饋**：若發現錯誤，先肯定優點，再指出問題並給予具體修改建議。

### 4. 評分規則重要說明 (Scoring Rules)
* **百分制標準**：所有分數欄位必須嚴格使用 0 到 100 分。
* **分數對照**：
    * 90-100分：邏輯完美，科學原理運用精確。
    * 80-89分：邏輯通順，有引用原理但可更深入。
    * 60-79分：結構正確，但推理較薄弱。
    * 60分以下：結構錯置、概念錯誤或未完成。

請務必嚴格依照以下 JSON 格式回覆，不要包含額外的說明文字或 Markdown 標記：
{
  "overall_score": 數字,
  "overall_comment": "字串",
  "claim_score": 數字,
  "claim_feedback": "字串",
  "evidence_score": 數字,
  "evidence_feedback": "字串",
  "reasoning_score": 數字,
  "reasoning_feedback": "字串",
  "achievement_badge": "字串"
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

function parseAnalysisJson(rawText: string): AnalysisResult {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  let parsed: Record<string, unknown>;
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

  const requiredStrings = [
    "overall_comment",
    "claim_feedback",
    "evidence_feedback",
    "reasoning_feedback",
    "achievement_badge",
  ] as const;

  for (const key of requiredStrings) {
    if (typeof parsed[key] !== "string" || !parsed[key]) {
      throw new Error(`模型回傳 JSON 缺少必要欄位: ${key}`);
    }
  }

  return {
    overall_score: clampScore(parsed.overall_score),
    overall_comment: parsed.overall_comment as string,
    claim_score: clampScore(parsed.claim_score),
    claim_feedback: parsed.claim_feedback as string,
    evidence_score: clampScore(parsed.evidence_score),
    evidence_feedback: parsed.evidence_feedback as string,
    reasoning_score: clampScore(parsed.reasoning_score),
    reasoning_feedback: parsed.reasoning_feedback as string,
    achievement_badge: parsed.achievement_badge as string,
  };
}

async function callOpenRouterOnce(
  apiKey: string,
  model: string,
  userPrompt: string,
  options: { useJsonFormat: boolean; useReasoningLow: boolean; timeoutMs: number }
): Promise<ProviderResult> {
  const payload: Record<string, unknown> = {
    model,
    messages: [
      { role: "system", content: SYSTEM_INSTRUCTION },
      { role: "user", content: userPrompt },
    ],
  };

  if (options.useJsonFormat) {
    payload.response_format = { type: "json_object" };
  }
  if (options.useReasoningLow) {
    payload.reasoning = { effort: "low" };
  }

  let response: Response;
  try {
    response = await fetch(OPENROUTER_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://avatarbiology-cer.netlify.app",
        "X-Title": "CER Argument Builder",
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(options.timeoutMs),
    });
  } catch (err: any) {
    return {
      ok: false,
      status: 504,
      message: `${model}: 連線逾時或網路錯誤 (${err?.message || "fetch failed"})`,
    };
  }

  const bodyText = await response.text();
  let json: any;
  try {
    json = JSON.parse(bodyText);
  } catch {
    return {
      ok: false,
      status: response.status || 502,
      message: `OpenRouter 回傳非 JSON (${response.status}): ${bodyText.slice(0, 200)}`,
    };
  }

  if (!response.ok || json?.error) {
    const errMsg =
      json?.error?.message ||
      json?.message ||
      `HTTP ${response.status} ${response.statusText}`;
    return {
      ok: false,
      status: response.status || json?.error?.code || 502,
      message: `${model}: ${errMsg}`,
      fatalAuth: response.status === 401,
    };
  }

  const content = json?.choices?.[0]?.message?.content;
  if (typeof content !== "string" || !content.trim()) {
    return {
      ok: false,
      status: 502,
      message: `${model}: OpenRouter 回傳空的 choices 內容`,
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

async function callOpenRouter(
  apiKey: string,
  spec: ModelSpec,
  userPrompt: string,
  deadlineMs: number
): Promise<ProviderResult> {
  const remaining = deadlineMs - Date.now();
  if (remaining < 1000) {
    return { ok: false, status: 504, message: `${spec.id}: 剩餘執行時間不足` };
  }
  const first = await callOpenRouterOnce(apiKey, spec.id, userPrompt, {
    useJsonFormat: true,
    useReasoningLow: spec.supportsReasoning,
    timeoutMs: Math.min(remaining, 6500),
  });

  // 部分供應商若不支援 response_format 或 reasoning 參數會回傳 400，改以純文字指示重試一次
  const retryRemaining = deadlineMs - Date.now();
  if (!first.ok && first.status === 400 && retryRemaining >= 1500) {
    return callOpenRouterOnce(apiKey, spec.id, userPrompt, {
      useJsonFormat: false,
      useReasoningLow: false,
      timeoutMs: Math.min(retryRemaining, 6500),
    });
  }

  return first;
}

async function callGoogleGemini(
  apiKey: string,
  model: string,
  userPrompt: string,
  deadlineMs: number
): Promise<ProviderResult> {
  const remaining = deadlineMs - Date.now();
  if (remaining < 1000) {
    return { ok: false, status: 504, message: `Gemini (${model}): 剩餘執行時間不足` };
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
          responseMimeType: "application/json",
        },
      }),
      signal: AbortSignal.timeout(Math.min(remaining, 6500)),
    });
  } catch (err: any) {
    return {
      ok: false,
      status: 504,
      message: `Gemini (${model}): 連線逾時或網路錯誤 (${err?.message || "fetch failed"})`,
    };
  }

  const json: any = await response.json().catch(() => null);
  if (!response.ok || json?.error) {
    const errMsg = json?.error?.message || `HTTP ${response.status} ${response.statusText}`;
    return {
      ok: false,
      status: response.status || 502,
      message: `Gemini (${model}): ${errMsg}`,
      fatalAuth: response.status === 401 || response.status === 403,
    };
  }

  const content = json?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (typeof content !== "string" || !content.trim()) {
    return {
      ok: false,
      status: 502,
      message: `Gemini (${model}): 回傳內容為空`,
    };
  }

  try {
    return { ok: true, data: parseAnalysisJson(content) };
  } catch (err: any) {
    return {
      ok: false,
      status: 502,
      message: `Gemini (${model}): ${err?.message || "JSON 解析失敗"}`,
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

  const openRouterKey = getEnv("OPENROUTER_API_KEY");
  const googleApiKey = getEnv("GOOGLE_API_KEY") || getEnv("GEMINI_API_KEY");

  if (!openRouterKey && !googleApiKey) {
    return jsonResponse(
      {
        error: "伺服器設定錯誤",
        details: "Netlify 環境變數未設定 OPENROUTER_API_KEY（或 GOOGLE_API_KEY）",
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

    const userPrompt = `探究主題: ${topic || "未指定"}\n學生的作業:\n1. 主張: ${claim}\n2. 證據: ${evidence}\n3. 推理: ${reasoning}`;
    const errors: string[] = [];
    const deadlineMs = Date.now() + 8500;
    let aiData: AnalysisResult | null = null;

    if (openRouterKey) {
      const customModel = getEnv("OPENROUTER_MODEL");
      const modelsToTry: ModelSpec[] = customModel
        ? [{ id: customModel, supportsReasoning: false }, ...DEFAULT_OPENROUTER_MODELS.filter((m) => m.id !== customModel)]
        : DEFAULT_OPENROUTER_MODELS;

      for (const spec of modelsToTry) {
        if (Date.now() >= deadlineMs - 1000) break;
        const result = await callOpenRouter(openRouterKey, spec, userPrompt, deadlineMs);
        if (result.ok) {
          aiData = result.data;
          break;
        }
        errors.push(result.message);
        if (result.fatalAuth) break;
      }
    }

    if (!aiData && googleApiKey) {
      const customGeminiModel = getEnv("GEMINI_MODEL");
      const geminiModels = customGeminiModel
        ? [customGeminiModel, ...DEFAULT_GEMINI_MODELS.filter((m) => m !== customGeminiModel)]
        : DEFAULT_GEMINI_MODELS;

      for (const model of geminiModels) {
        if (Date.now() >= deadlineMs - 1000) break;
        const result = await callGoogleGemini(googleApiKey, model, userPrompt, deadlineMs);
        if (result.ok) {
          aiData = result.data;
          break;
        }
        errors.push(result.message);
        if (result.fatalAuth) break;
      }
    }

    if (!aiData) {
      const details = errors.join(" | ") || "AI 服務回應逾時，請稍後再試";
      console.error("All AI providers failed:", details);
      return jsonResponse({ error: "分析失敗", details }, 502);
    }

    const sheetUrl = getEnv("GOOGLE_SHEETS_WEBHOOK_URL");
    if (sheetUrl) {
      try {
        await fetch(sheetUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            topic: topic || "未指定",
            claim,
            evidence,
            reasoning,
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
