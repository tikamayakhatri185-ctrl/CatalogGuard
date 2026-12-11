import React from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import type { IssueSeverity } from '../types/catalog';

interface SeverityIndicatorProps {
  severity: IssueSeverity | 'clean';
  className?: string;
}

export const SeverityIndicator: React.FC<SeverityIndicatorProps> = ({
  severity,
  className = '',
}) => {
  if (severity === 'error') {
    return (
      <span className={`inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 whitespace-nowrap shrink-0 ${className}`}>
        <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Error</span>
      </span>
    );
  }
  if (severity === 'warning') {
    return (
      <span className={`inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 whitespace-nowrap shrink-0 ${className}`}>
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Warning</span>
      </span>
    );
  }
  if (severity === 'notice') {
    return (
      <span className={`inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 whitespace-nowrap shrink-0 ${className}`}>
        <Info className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Notice</span>
      </span>
    );
  }
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 whitespace-nowrap shrink-0 ${className}`}>
      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>Clean</span>
    </span>
  );
};
