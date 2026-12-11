import {
  DEFAULT_VALIDATION_SETTINGS,
  type CatalogSession,
  type CellChange,
  type CsvParseResult,
  type ValidationIssue,
  type ValidationProfile,
  type ValidationSettings,
} from '../types/catalog';
import { validateCatalog } from './validationEngine';

export function cloneRows(rows: Record<string, string>[]): Record<string, string>[] {
  return rows.map((row) => ({ ...row }));
}

export function createCatalogSession(
  parsed: CsvParseResult,
  profile: ValidationProfile,
  settings: ValidationSettings = DEFAULT_VALIDATION_SETTINGS
): CatalogSession {
  const originalRows = cloneRows(parsed.rows);
  const workingRows = cloneRows(parsed.rows);
  const report = validateCatalog({
    headers: parsed.headers,
    rows: workingRows,
    profile,
    settings,
    duplicateHeaders: parsed.duplicateHeaders,
    inconsistentRows: parsed.inconsistentRows,
    parseErrors: parsed.parseErrors,
  });

  return {
    id: `sess-${Date.now()}`,
    fileName: parsed.fileName,
    fileSize: parsed.fileSize,
    profile,
    settings: { ...settings },
    headers: [...parsed.headers],
    duplicateHeaders: [...parsed.duplicateHeaders],
    originalRows,
    workingRows,
    parseErrors: [...parsed.parseErrors],
    inconsistentRows: [...parsed.inconsistentRows],
    changes: [],
    rejectedIssueIds: {},
    report,
    loadedAt: new Date().toISOString(),
  };
}

export function revalidateSession(
  session: CatalogSession,
  overrideProfile?: ValidationProfile,
  overrideSettings?: ValidationSettings
): CatalogSession {
  const profile = overrideProfile ?? session.profile;
  const settings = overrideSettings ?? session.settings ?? DEFAULT_VALIDATION_SETTINGS;
  const report = validateCatalog({
    headers: session.headers,
    rows: session.workingRows,
    profile,
    settings,
    duplicateHeaders: session.duplicateHeaders,
    inconsistentRows: session.inconsistentRows,
    parseErrors: session.parseErrors,
  });
  return {
    ...session,
    profile,
    settings: { ...settings },
    report,
  };
}

export function applyCellChange(
  session: CatalogSession,
  params: {
    rowIndex: number;
    column: string;
    newValue: string;
    source: 'manual' | 'suggestion' | 'bulk';
    issueId?: string;
  }
): CatalogSession {
  const { rowIndex, column, newValue, source, issueId } = params;
  if (rowIndex < 0 || rowIndex >= session.workingRows.length) {
    return session;
  }

  const previousValue = session.workingRows[rowIndex][column] ?? '';
  if (previousValue === newValue) {
    return session;
  }

  const nextRows = cloneRows(session.workingRows);
  nextRows[rowIndex][column] = newValue;

  const change: CellChange = {
    id: `chg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
    rowIndex,
    rowNumber: rowIndex + 2,
    column,
    previousValue,
    newValue,
    source,
    issueId,
  };

  const updated: CatalogSession = {
    ...session,
    workingRows: nextRows,
    changes: [...session.changes, change],
  };

  return revalidateSession(updated);
}

export function acceptIssueSuggestion(
  session: CatalogSession,
  issue: ValidationIssue
): CatalogSession {
  if (issue.rowIndex < 0 || issue.suggestedValue === undefined) {
    return session;
  }
  return applyCellChange(session, {
    rowIndex: issue.rowIndex,
    column: issue.column,
    newValue: issue.suggestedValue,
    source: 'suggestion',
    issueId: issue.id,
  });
}

export function rejectIssueSuggestion(
  session: CatalogSession,
  issueId: string
): CatalogSession {
  return {
    ...session,
    rejectedIssueIds: {
      ...session.rejectedIssueIds,
      [issueId]: true,
    },
  };
}

export function unrejectIssueSuggestion(
  session: CatalogSession,
  issueId: string
): CatalogSession {
  const copy = { ...session.rejectedIssueIds };
  delete copy[issueId];
  return {
    ...session,
    rejectedIssueIds: copy,
  };
}

export function applyBulkSafeFixes(session: CatalogSession): {
  session: CatalogSession;
  appliedCount: number;
} {
  const safeIssues = session.report.issues.filter(
    (iss) =>
      iss.isSafeBulkFix &&
      iss.suggestedValue !== undefined &&
      iss.rowIndex >= 0 &&
      !session.rejectedIssueIds[iss.id]
  );

  if (safeIssues.length === 0) {
    return { session, appliedCount: 0 };
  }

  const nextRows = cloneRows(session.workingRows);
  const newChanges: CellChange[] = [];
  const seenCell = new Set<string>();

  for (const iss of safeIssues) {
    const cellKey = `${iss.rowIndex}::${iss.column}`;
    if (seenCell.has(cellKey)) continue;

    const currentVal = nextRows[iss.rowIndex]?.[iss.column] ?? '';
    const targetVal = iss.suggestedValue!;
    if (currentVal === targetVal) continue;

    seenCell.add(cellKey);
    nextRows[iss.rowIndex][iss.column] = targetVal;
    newChanges.push({
      id: `chg-${Date.now()}-${newChanges.length}`,
      timestamp: new Date().toISOString(),
      rowIndex: iss.rowIndex,
      rowNumber: iss.rowNumber,
      column: iss.column,
      previousValue: currentVal,
      newValue: targetVal,
      source: 'bulk',
      issueId: iss.id,
    });
  }

  if (newChanges.length === 0) {
    return { session, appliedCount: 0 };
  }

  const updated = revalidateSession({
    ...session,
    workingRows: nextRows,
    changes: [...session.changes, ...newChanges],
  });

  return {
    session: updated,
    appliedCount: newChanges.length,
  };
}

export function undoLastChange(session: CatalogSession): CatalogSession {
  if (session.changes.length === 0) {
    return session;
  }

  const lastChange = session.changes[session.changes.length - 1];
  const nextRows = cloneRows(session.workingRows);
  if (nextRows[lastChange.rowIndex]) {
    nextRows[lastChange.rowIndex][lastChange.column] = lastChange.previousValue;
  }

  return revalidateSession({
    ...session,
    workingRows: nextRows,
    changes: session.changes.slice(0, -1),
  });
}

export function resetAllChanges(session: CatalogSession): CatalogSession {
  return revalidateSession({
    ...session,
    workingRows: cloneRows(session.originalRows),
    changes: [],
    rejectedIssueIds: {},
  });
}
