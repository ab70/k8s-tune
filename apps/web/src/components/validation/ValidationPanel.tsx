import { useEditorStore } from '@/store/editor.store';

const SEV_STYLES: Record<string, { bg: string; border: string; text: string }> = {
  error:   { bg: 'rgba(239,68,68,0.08)', border: '#ef4444', text: '#ef4444' },
  warning: { bg: 'rgba(245,158,11,0.08)', border: '#f59e0b', text: '#f59e0b' },
  info:    { bg: 'rgba(59,130,246,0.08)', border: '#3b82f6', text: '#3b82f6' },
};

export function ValidationPanel() {
  const result = useEditorStore(s => s.validationResult);

  if (!result) {
    return (
      <div className="p-3 text-xs" style={{ color: 'var(--text-tertiary)' }}>
        Validation results will appear here
      </div>
    );
  }

  const { diagnostics, score } = result;

  return (
    <div className="h-full flex flex-col text-xs">
      {/* Score bar */}
      <div
        className="flex items-center gap-2.5 px-3 py-2 flex-shrink-0"
        style={{ borderBottom: '1px solid var(--border-primary)' }}
      >
        <span className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
          Health
        </span>
        <div
          className="flex-1 rounded-full h-1.5 overflow-hidden"
          style={{ backgroundColor: 'var(--bg-tertiary)' }}
        >
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${score}%`,
              backgroundColor: score > 80 ? '#10b981' : score > 50 ? '#f59e0b' : '#ef4444',
            }}
          />
        </div>
        <span
          className="font-mono font-bold w-12 text-right text-[11px]"
          style={{
            color: score > 80 ? '#10b981' : score > 50 ? '#f59e0b' : '#ef4444',
          }}
        >
          {score}/100
        </span>
      </div>

      {/* Diagnostics */}
      <div className="overflow-auto flex-1">
        {diagnostics.length === 0 ? (
          <div className="p-3 flex items-center gap-1.5 text-green-500 text-[11px] font-medium">
            <span>&#10003;</span> All checks passed
          </div>
        ) : (
          diagnostics.map((d, i) => {
            const sev = SEV_STYLES[d.severity] ?? SEV_STYLES.info;
            return (
              <div
                key={i}
                className="px-3 py-2 border-l-2 transition-colors hover:bg-[var(--bg-hover)]"
                style={{
                  backgroundColor: sev.bg,
                  borderLeftColor: sev.border,
                  borderBottom: '1px solid var(--border-primary)',
                }}
              >
                <div className="flex items-center gap-1.5">
                  <span
                    className="font-mono px-1 rounded text-[9px] font-medium"
                    style={{ backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-tertiary)' }}
                  >
                    {d.ruleId}
                  </span>
                  <span className="font-semibold" style={{ color: 'var(--text-secondary)' }}>
                    {d.resourceKind}/{d.resourceName}
                  </span>
                </div>
                <p className="mt-0.5 opacity-90" style={{ color: 'var(--text-secondary)' }}>
                  {d.message}
                </p>
                {d.suggestion && (
                  <p className="mt-0.5 opacity-60 font-mono text-[10px]" style={{ color: 'var(--text-tertiary)' }}>
                    {d.suggestion}
                  </p>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
