export interface EnhanceProductPayload {
  productTitle?: string;
  currentDescription?: string;
  vendor?: string;
  productType?: string;
  tags?: string;
  price?: string;
  handle?: string;
  sku?: string;
  issueContext?: string;
  minTitleLength?: number;
  maxTitleLength?: number;
  preferHtmlDescription?: boolean;
}

export interface EnhanceProductResult {
  optimizedTitle: string;
  optimizedDescription: string;
  rationale: string;
}

export async function requestAiProductEnhancement(
  payload: EnhanceProductPayload
): Promise<EnhanceProductResult> {
  const response = await fetch('/api/ai/enhance-product', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const data = (await response.json().catch(() => ({}))) as Partial<EnhanceProductResult> & {
    error?: string;
  };

  if (!response.ok) {
    throw new Error(
      data.error || `AI optimization request failed with status ${response.status}.`
    );
  }

  if (
    typeof data.optimizedTitle !== 'string' ||
    typeof data.optimizedDescription !== 'string'
  ) {
    throw new Error('Unexpected response format returned by the optimization service.');
  }

  return {
    optimizedTitle: data.optimizedTitle,
    optimizedDescription: data.optimizedDescription,
    rationale: data.rationale ?? 'Optimized for clarity and ecommerce SEO.',
  };
}
