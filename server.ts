import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const enhanceProductRequestSchema = z.object({
  productTitle: z.string().max(500).optional().default(''),
  currentDescription: z.string().max(4000).optional().default(''),
  vendor: z.string().max(200).optional().default(''),
  productType: z.string().max(200).optional().default(''),
  tags: z.string().max(500).optional().default(''),
  price: z.string().max(60).optional().default(''),
  handle: z.string().max(250).optional().default(''),
  sku: z.string().max(150).optional().default(''),
  issueContext: z.string().max(300).optional().default(''),
  minTitleLength: z.number().int().min(0).max(200).optional().default(4),
  maxTitleLength: z.number().int().min(0).max(500).optional().default(90),
  preferHtmlDescription: z.boolean().optional().default(false),
});

export type EnhanceProductRequest = z.infer<typeof enhanceProductRequestSchema>;

export interface EnhanceProductResponse {
  optimizedTitle: string;
  optimizedDescription: string;
  rationale: string;
}

export function buildEnhanceProductPrompt(input: EnhanceProductRequest): string {
  const effectiveMin = input.minTitleLength > 0 ? input.minTitleLength : 10;
  const effectiveMax = input.maxTitleLength > 0 ? input.maxTitleLength : 90;

  return [
    'Optimize the following ecommerce product catalog item for clarity, search discoverability (SEO), and shopper conversion.',
    `Title length constraints: between ${effectiveMin} and ${effectiveMax} characters.`,
    `Description format: ${
      input.preferHtmlDescription
        ? 'Clean Shopify HTML using <p> and optional <ul><li> tags.'
        : 'Clean plain text (1-3 concise, informative sentences without markdown).'
    }`,
    '',
    'Product attributes from CSV:',
    `- Handle / Slug: ${input.handle || '(none)'}`,
    `- Current Title: ${input.productTitle || '(missing)'}`,
    `- Current Description: ${input.currentDescription || '(missing)'}`,
    `- Vendor / Brand: ${input.vendor || '(none)'}`,
    `- Product Type / Category: ${input.productType || '(none)'}`,
    `- Tags: ${input.tags || '(none)'}`,
    `- SKU: ${input.sku || '(none)'}`,
    `- Price: ${input.price || '(none)'}`,
    input.issueContext ? `- Flagged Validation Issue: ${input.issueContext}` : '',
    '',
    'Rules:',
    '- Ground all details strictly in the provided product attributes. Do not invent unverified certifications, warranties, weights, or material claims.',
    '- Eliminate duplicate whitespace, promotional spam (no ALL CAPS or "BUY NOW"), and formula-like leading symbols (=, +, @).',
  ]
    .filter(Boolean)
    .join('\n');
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function generateWithRetry(
  ai: GoogleGenAI,
  input: EnhanceProductRequest
): Promise<EnhanceProductResponse> {
  const maxAttempts = 3;
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: buildEnhanceProductPrompt(input),
        config: {
          systemInstruction:
            'You are a senior ecommerce catalog merchandiser and SEO specialist. Return accurate, clean, conversion-focused product titles and descriptions strictly matching the requested JSON schema.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              optimizedTitle: {
                type: Type.STRING,
                description: 'SEO-friendly product title respecting the requested character bounds.',
              },
              optimizedDescription: {
                type: Type.STRING,
                description: 'Clear, SEO-friendly product description grounded in the supplied attributes.',
              },
              rationale: {
                type: Type.STRING,
                description: 'One-sentence explanation of the optimization.',
              },
            },
            required: ['optimizedTitle', 'optimizedDescription', 'rationale'],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new Error('Gemini returned an empty response.');
      }

      const parsed = JSON.parse(rawText) as Partial<EnhanceProductResponse>;
      if (
        typeof parsed.optimizedTitle !== 'string' ||
        typeof parsed.optimizedDescription !== 'string'
      ) {
        throw new Error('Gemini response did not include required title and description fields.');
      }

      return {
        optimizedTitle: parsed.optimizedTitle.trim(),
        optimizedDescription: parsed.optimizedDescription.trim(),
        rationale:
          typeof parsed.rationale === 'string' && parsed.rationale.trim()
            ? parsed.rationale.trim()
            : 'Optimized for storefront clarity and search visibility.',
      };
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isNonRetryable =
        msg.includes('API_KEY_INVALID') ||
        msg.includes('PERMISSION_DENIED') ||
        msg.includes('400') ||
        msg.includes('403') ||
        msg.includes('404');
      if (isNonRetryable || attempt === maxAttempts) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 600 * attempt));
    }
  }

  throw lastError instanceof Error ? lastError : new Error('Failed to generate enhancement.');
}

function extractCleanErrorMessage(rawMessage: string): string {
  try {
    const parsed = JSON.parse(rawMessage) as {
      error?: { message?: string };
      message?: string;
    };
    if (parsed?.error?.message) return parsed.error.message;
    if (parsed?.message) return parsed.message;
  } catch {
    // Raw message is plain text
  }
  return rawMessage;
}

export function createApp() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok' });
  });

  app.post('/api/ai/enhance-product', async (req: Request, res: Response) => {
    const parsed = enhanceProductRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Invalid product enhancement request payload.',
        details: parsed.error.issues.map((i) => i.message),
      });
      return;
    }

    const input = parsed.data;
    const hasAnyContext = [
      input.productTitle,
      input.currentDescription,
      input.handle,
      input.vendor,
      input.productType,
      input.tags,
      input.sku,
    ].some((field) => field.trim() !== '');

    if (!hasAnyContext) {
      res.status(400).json({
        error: 'At least one product attribute (title, handle, description, SKU, or vendor) is required.',
      });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Gemini API key is not configured. Please verify GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    try {
      const enhanced = await generateWithRetry(ai, input);
      res.json(enhanced);
    } catch (err) {
      const rawMessage = err instanceof Error ? err.message : 'Unexpected Gemini API error.';
      const cleanMessage = extractCleanErrorMessage(rawMessage);
      if (rawMessage.includes('PERMISSION_DENIED') || rawMessage.includes('API_KEY_INVALID')) {
        res.status(403).json({
          error:
            'Gemini API authentication failed. Please check GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }
      if (rawMessage.includes('RESOURCE_EXHAUSTED') || rawMessage.includes('429')) {
        res.status(429).json({
          error: 'Gemini API rate limit or quota reached. Please try again shortly.',
        });
        return;
      }
      if (rawMessage.includes('UNAVAILABLE') || rawMessage.includes('503')) {
        res.status(503).json({
          error: cleanMessage,
        });
        return;
      }
      res.status(502).json({
        error: `Unable to generate AI enhancement: ${cleanMessage}`,
      });
    }
  });

  return app;
}

async function startServer() {
  const app = createApp();
  const isProduction = process.env.NODE_ENV === 'production';
  const port = Number(process.env.PORT) || 3000;

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*path}', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`CatalogGuard server listening on http://0.0.0.0:${port}`);
  });
}

const isTestEnv = process.env.VITEST === 'true' || process.env.NODE_ENV === 'test';
if (!isTestEnv && process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  void startServer();
}
