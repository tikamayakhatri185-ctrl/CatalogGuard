import type { ValidationIssue, ValidationReport } from '../types/catalog';

export interface AiCatalogAdvisor {
  readonly isConfigured: boolean;
  explainComplexIssue(issue: ValidationIssue): Promise<string>;
  suggestDescriptionRewrite(title: string, currentDescription: string): Promise<string>;
  generateNaturalLanguageSummary(report: ValidationReport): Promise<string>;
}

/**
 * Default MVP v1 advisor: strictly disabled so the core product requires
 * zero API keys, zero network uploads, and zero paid subscriptions.
 * Future owners can inject a provider implementation behind an explicit opt-in consent gate.
 */
export const defaultDisabledAiAdvisor: AiCatalogAdvisor = {
  isConfigured: false,
  async explainComplexIssue() {
    throw new Error('Optional AI advisor is not configured in MVP v1.');
  },
  async suggestDescriptionRewrite() {
    throw new Error('Optional AI advisor is not configured in MVP v1.');
  },
  async generateNaturalLanguageSummary() {
    throw new Error('Optional AI advisor is not configured in MVP v1.');
  },
};
