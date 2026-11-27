import React from 'react';
import { X, CheckCircle2, Info, AlertTriangle } from 'lucide-react';
import { DataProvenance, PriorityLevel } from '../types/growth';
import { useGrowth } from '../context/GrowthContext';

export const ProvenanceBadge: React.FC<{ provenance: DataProvenance }> = ({ provenance }) => {
  const styles: Record<DataProvenance, string> = {
    provided_dataset: 'bg-neutral-900 text-white border-neutral-900',
    simulated: 'bg-neutral-100 text-neutral-700 border-neutral-300',
    manual: 'bg-red-50 text-[#E62B1E] border-red-200',
    imported: 'bg-neutral-50 text-neutral-600 border-neutral-200',
  };
  const labels: Record<DataProvenance, string> = {
    provided_dataset: 'Dataset',
    simulated: 'Simulated',
    manual: 'Manual',
    imported: 'Imported',
  };
  return (
    <span className={`inline-flex items-center px-1.5 py-0.5 text-[10px] font-semibold rounded border ${styles[provenance]}`}>
      {labels[provenance]}
    </span>
  );
};

export const HealthBadge: React.FC<{ health: 'Healthy' | 'Watch' | 'At Risk' | 'Insufficient Data'; title?: string }> = ({
  health,
  title,
}) => {
  const styles = {
    Healthy: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    Watch: 'bg-amber-50 text-amber-800 border-amber-200',
    'At Risk': 'bg-red-50 text-[#E62B1E] border-red-200',
    'Insufficient Data': 'bg-neutral-100 text-neutral-600 border-neutral-200',
  };
  const dot = {
    Healthy: 'bg-emerald-600',
    Watch: 'bg-amber-500',
    'At Risk': 'bg-[#E62B1E]',
    'Insufficient Data': 'bg-neutral-400',
  };
  return (
    <span
      title={title}
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-medium rounded border ${styles[health]}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${dot[health]}`} />
      {health}
    </span>
  );
};

export const PriorityBadge: React.FC<{ priority: PriorityLevel }> = ({ priority }) => {
  const styles: Record<PriorityLevel, string> = {
    Critical: 'bg-[#E62B1E] text-white border-[#E62B1E]',
    High: 'bg-neutral-900 text-white border-neutral-900',
    Medium: 'bg-neutral-100 text-neutral-800 border-neutral-300',
    Low: 'bg-white text-neutral-500 border-neutral-200',
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 text-[11px] font-semibold rounded border ${styles[priority]}`}>
      {priority}
    </span>
  );
};

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: string;
}> = ({ open, onClose, title, subtitle, children, maxWidth = 'max-w-2xl' }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-[1px]">
      <div className={`bg-white border border-neutral-200 rounded-lg shadow-2xl w-full ${maxWidth} max-h-[90vh] flex flex-col`}>
        <div className="flex items-start justify-between px-5 py-4 border-b border-neutral-200">
          <div>
            <h3 className="text-base font-bold text-neutral-950">{title}</h3>
            {subtitle && <p className="text-xs text-neutral-500 mt-0.5">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            className="p-1 text-neutral-400 hover:text-neutral-900 rounded hover:bg-neutral-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
};

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useGrowth();
  if (toasts.length === 0) return null;
  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="pointer-events-auto flex items-start gap-2.5 bg-[#0A0A0A] text-white border border-neutral-800 rounded-lg px-3.5 py-2.5 shadow-xl text-xs"
        >
          {t.variant === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-[#E62B1E] shrink-0 mt-0.5" />
          ) : t.variant === 'warning' ? (
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          ) : (
            <Info className="w-4 h-4 text-neutral-300 shrink-0 mt-0.5" />
          )}
          <div className="flex-1 min-w-0">
            <div className="font-semibold text-white">{t.title}</div>
            {t.description && <div className="text-neutral-400 mt-0.5 truncate">{t.description}</div>}
          </div>
          <button onClick={() => dismissToast(t.id)} className="text-neutral-400 hover:text-white">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
};
