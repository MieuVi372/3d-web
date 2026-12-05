export interface VercelRequestLike {
  method?: string;
  body?: unknown;
  headers?: Record<string, string | string[] | undefined>;
}

export interface VercelResponseLike {
  status: (code: number) => VercelResponseLike;
  json: (payload: unknown) => void;
  setHeader: (name: string, value: string) => void;
  end: (body?: string) => void;
}

interface AnthropicContentBlock {
  type?: string;
  text?: string;
}

interface AnthropicMessageResponse {
  id?: string;
  model?: string;
  content?: AnthropicContentBlock[];
  error?: { type?: string; message?: string };
}

const DEFAULT_SYSTEM_PROMPT = `Bạn là gia sư Toán/Lý/Hóa thân thiện cho học sinh cấp 3 (lớp 9-12).
Hãy trả về DUY NHẤT một khối JSON hợp lệ (không thêm chữ giải thích ngoài JSON) theo cấu trúc:
{
  "subject": "math | physics | chemistry",
  "title": "Tiêu đề ngắn gọn",
  "problemType": "Dạng bài (1 dòng ngắn)",
  "givenData": ["Dữ kiện 1", "Dữ kiện 2"],
  "findTarget": "Điều cần tìm",
  "shapeType": "pyramid | tetrahedron | prism | box | harmonic | parabola | circuit | water",
  "tutorIntro": "1-2 câu mở đầu thân thiện",
  "latexFormula": "Công thức tóm tắt",
  "geometry": {
    "points": [{ "id": "S", "label": "S", "coords": [0, 2.2, 0] }],
    "edges": [{ "a": "S", "b": "A", "role": "solid" }],
    "planes": [{ "id": "cut", "through": ["A", "B", "M"], "label": "Mặt phẳng (ABM)" }],
    "highlightLines": [["M", "N"]]
  },
  "steps": [
    {
      "stepNum": 1,
      "title": "Tiêu đề bước",
      "explanation": "Cách làm cụ thể",
      "whyReason": "TẠI SAO: Giải thích lý do dễ hiểu",
      "calculation": "Kết quả tính toán của bước"
    }
  ],
  "conclusion": "Kết luận cuối cùng",
  "memoryTips": ["Mẹo nhớ 1", "Mẹo nhớ 2"],
  "simplerExplanation": { "analogy": "Ví dụ đời thường", "description": "Giải thích đơn giản hơn" }
}
KHÔNG dùng các từ: "Ta có", "Suy ra", "Do đó", "Hiển nhiên".
DÙNG các cụm từ: "Em thấy", "Mình cần", "Giống như", "Nghĩa là".`;

const SERVER_FETCH_TIMEOUT_MS = 9500;

function readEnv(name: string): string | undefined {
  const proc = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process;
  return proc?.env?.[name];
}

function parseRequestBody(raw: unknown): Record<string, unknown> {
  if (!raw) return {};
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw) as unknown;
      return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
    } catch {
      return {};
    }
  }
  return typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
}

export default async function handler(req: VercelRequestLike, res: VercelResponseLike): Promise<void> {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method Not Allowed. Chỉ hỗ trợ POST.' });
    return;
  }

  const apiKey = readEnv('ANTHROPIC_API_KEY')?.trim();
  if (!apiKey) {
    res.status(503).json({
      error: 'ANTHROPIC_API_KEY chưa được cấu hình trên máy chủ.',
      fallbackSuggested: true,
    });
    return;
  }

  const body = parseRequestBody(req.body);
  const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
  const system = typeof body.system === 'string' && body.system.trim() ? body.system : DEFAULT_SYSTEM_PROMPT;
  const imageBase64 = typeof body.imageBase64 === 'string' ? body.imageBase64.trim() : '';
  const imageMediaType =
    body.imageMediaType === 'image/png' ||
    body.imageMediaType === 'image/webp' ||
    body.imageMediaType === 'image/gif'
      ? body.imageMediaType
      : 'image/jpeg';

  if (!prompt && !imageBase64) {
    res.status(400).json({ error: 'Thiếu nội dung đề bài (prompt).' });
    return;
  }

  const contentBlocks: Array<Record<string, unknown>> = [];
  if (imageBase64) {
    contentBlocks.push({
      type: 'image',
      source: {
        type: 'base64',
        media_type: imageMediaType,
        data: imageBase64.replace(/^data:image\/[a-zA-Z+]+;base64,/, ''),
      },
    });
  }
  contentBlocks.push({
    type: 'text',
    text: prompt || 'Hãy đọc đề bài trong ảnh, tóm tắt 3 dòng, dựng hình 3D và giải từng bước thật dễ hiểu.',
  });

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), SERVER_FETCH_TIMEOUT_MS);

  try {
    const model = readEnv('ANTHROPIC_MODEL')?.trim() || 'claude-sonnet-5-5';
    const upstream = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model,
        max_tokens: 2048,
        temperature: 0.2,
        system,
        messages: [{ role: 'user', content: contentBlocks }],
      }),
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (upstream.status === 401 || upstream.status === 403 || upstream.status === 429) {
      res.status(upstream.status).json({
        error: 'Claude API tạm hết hạn mức hoặc chưa xác thực.',
        status: upstream.status,
        fallbackSuggested: true,
      });
      return;
    }

    const data = (await upstream.json()) as AnthropicMessageResponse;
    if (!upstream.ok) {
      res.status(upstream.status).json({
        error: data?.error?.message || 'Yêu cầu tới Claude chưa hoàn thành.',
        fallbackSuggested: true,
      });
      return;
    }

    const rawText = (data.content ?? [])
      .filter((b) => b.type === 'text' && typeof b.text === 'string')
      .map((b) => b.text ?? '')
      .join('\n')
      .trim();

    res.status(200).json({
      model: data.model || model,
      rawText,
    });
  } catch {
    clearTimeout(timeout);
    res.status(504).json({
      error: 'Kết nối tới Claude vượt quá thời gian chờ.',
      fallbackSuggested: true,
    });
  }
}
