import express from 'express';
import path from 'path';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const app = express();
app.use(express.json({ limit: '2mb' }));

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

app.post('/api/ai/assist', async (req, res) => {
  const { mode, prompt, currentText, selectedText, contextType, answers } = req.body ?? {};
  const ai = getGeminiClient();

  if (!ai) {
    res.status(503).json({
      error: 'AI 服务当前不可用',
      reason: '系统尚未配置有效的 AI 接口密钥，无法调用智能写作服务。您可以继续手动编辑正文，或稍后联系管理员启用 AI 功能。',
    });
    return;
  }

  const docLabel = contextType === 'issue' ? '小区业委会治理议题' : '小区业委会正式发文/公告';
  const systemInstruction = `你是小区业委会治理系统的中文公文写作助手，请用朴实、准确、清晰、符合社区治理规范的大白话撰写${docLabel}。不要使用 markdown 星号加粗或多余符号，直接输出干净纯文本。`;

  let userPrompt = '';
  if (mode === 'followup') {
    userPrompt = `用户想写一份${docLabel}，需求是：「${prompt || ''}」。请找出还缺少的 2 到 3 个关键信息（如时间范围、涉及楼栋、经费来源、联系渠道等），用简短 JSON 数组返回，格式为 {"questions": ["问题1", "问题2", "问题3"]}。`;
  } else if (mode === 'draft') {
    userPrompt = `请根据以下要求起草一份完整的${docLabel}正文（含事由、具体安排、居民需知、落款预留）。\n原始要求：${prompt || ''}\n补充信息：${JSON.stringify(answers || {})}`;
  } else if (mode === 'polish') {
    userPrompt = `请润色以下${docLabel}正文，保持事实和数据不变，让表达更得体、通俗易懂（照顾中老年住户阅读）：\n\n${currentText || ''}`;
  } else if (mode === 'rewrite') {
    userPrompt = `请改写以下选中段落，按要求「${prompt || '更简洁清晰、语气亲和'}」重写，只输出改写后的这一段文字：\n\n${selectedText || currentText || ''}`;
  } else {
    res.status(400).json({ error: '不支持的操作类型', reason: '请选择追问缺项、起草、润色或选段改写。' });
    return;
  }

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: userPrompt,
      system_instruction: systemInstruction,
      store: false,
      ...(mode === 'followup'
        ? {
            response_format: {
              type: 'text',
              mime_type: 'application/json',
              schema: {
                type: 'object',
                properties: {
                  questions: {
                    type: 'array',
                    items: { type: 'string' },
                  },
                },
                required: ['questions'],
              },
            },
          }
        : {}),
    });

    const text = interaction.output_text?.trim() || '';
    if (!text) {
      res.status(502).json({
        error: 'AI 未返回内容',
        reason: '本次生成结果为空，未扣除您的点数，请重试或手动编辑。',
      });
      return;
    }

    if (mode === 'followup') {
      try {
        const parsed = JSON.parse(text);
        res.json({ questions: Array.isArray(parsed.questions) ? parsed.questions.slice(0, 4) : [] });
        return;
      } catch {
        res.json({ questions: ['请补充具体开始和结束时间', '涉及哪些楼栋或全体业主', '经费来源及居民联系咨询方式'] });
        return;
      }
    }

    res.json({ text });
  } catch (err) {
    console.error('AI assist error:', err);
    res.status(502).json({
      error: 'AI 服务暂时不可用',
      reason: '智能写作服务请求失败或暂时超时，未扣除点数，请稍后重试或手动编辑。',
    });
  }
});

app.post('/api/ai/summarize', async (req, res) => {
  const { issueTitle, opinions } = req.body ?? {};
  const ai = getGeminiClient();

  if (!ai) {
    res.status(503).json({
      error: 'AI 服务当前不可用',
      reason: '系统尚未配置有效的 AI 接口密钥，无法自动汇总业主意见。您仍可在下方逐条查看业主原始留言。',
    });
    return;
  }

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: '你是小区业委会治理助手，请客观公正地汇总业主意见，语言通俗中立。',
      input: `议题：${issueTitle || ''}\n业主意见列表：\n${(Array.isArray(opinions) ? opinions : []).map((o: { choiceLabel?: string; opinion?: string; building?: string }, i: number) => `${i + 1}. [${o.choiceLabel || ''}] ${o.building || ''}: ${o.opinion || ''}`).join('\n')}\n请输出 JSON 汇总。`,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            supportRate: { type: 'number' },
            keySupports: { type: 'array', items: { type: 'string' } },
            keyConcerns: { type: 'array', items: { type: 'string' } },
            suggestions: { type: 'array', items: { type: 'string' } },
            conclusion: { type: 'string' },
          },
          required: ['supportRate', 'keySupports', 'keyConcerns', 'suggestions', 'conclusion'],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
    res.json({ summary: parsed });
  } catch (err) {
    console.error('AI summarize error:', err);
    res.status(502).json({
      error: 'AI 汇总暂时不可用',
      reason: '智能汇总请求失败或超时，未扣除点数，请稍后重试。',
    });
  }
});

async function start() {
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get(/^(?!\/api).*/, (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`HCMS server listening on http://localhost:${PORT}`);
  });
}

start();
