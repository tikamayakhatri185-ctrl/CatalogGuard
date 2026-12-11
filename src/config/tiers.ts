export interface TierCapability {
  id: 'free' | 'pro' | 'business';
  name: string;
  audience: string;
  maxFileSizeMb: number;
  maxRecommendedRows: number;
  bulkCorrectionsEnabled: boolean;
  shopifyProfileEnabled: boolean;
  summary: string;
  limits: string[];
}

/**
 * Modular commercial licensing configuration.
 * MVP v1 runs all core validation, correction, and export features locally
 * without requiring an account, subscription, or payment gateway.
 */
export const PRICING_TIER_SPECS: TierCapability[] = [
  {
    id: 'free',
    name: 'Core Local Edition',
    audience: 'Individual merchants & store setups',
    maxFileSizeMb: 15,
    maxRecommendedRows: 25000,
    bulkCorrectionsEnabled: true,
    shopifyProfileEnabled: true,
    summary: 'Full local-first CSV auditing, correction workspace, and safe export with zero account required.',
    limits: [
      'Up to 15 MB per CSV file in browser memory',
      'Standard Ecommerce & Shopify CSV validation profiles',
      'Reviewable fixes, undo history, and formula-safe exports',
    ],
  },
  {
    id: 'pro',
    name: 'Pro Extension Target',
    audience: 'Catalog managers & growing brands',
    maxFileSizeMb: 50,
    maxRecommendedRows: 100000,
    bulkCorrectionsEnabled: true,
    shopifyProfileEnabled: true,
    summary: 'Future license target for saved custom rule presets, multi-store templates, and optional AI explanations.',
    limits: [
      'Planned: Custom validation rule builder & reusable presets',
      'Planned: Optional user-supplied AI catalog cleanup suggestions',
      'Planned: WooCommerce & marketplace mapping profiles',
    ],
  },
  {
    id: 'business',
    name: 'Business Extension Target',
    audience: 'Ecommerce agencies & multi-catalog teams',
    maxFileSizeMb: 150,
    maxRecommendedRows: 250000,
    bulkCorrectionsEnabled: true,
    shopifyProfileEnabled: true,
    summary: 'Future license target for team workspaces, scheduled feed audits, and white-label audit reports.',
    limits: [
      'Planned: Team review sign-off & shared audit presets',
      'Planned: High-volume Web Worker batch processing',
      'Planned: Agency client PDF/CSV compliance packets',
    ],
  },
];

export const ACTIVE_RUNTIME_TIER: TierCapability = PRICING_TIER_SPECS[0];
