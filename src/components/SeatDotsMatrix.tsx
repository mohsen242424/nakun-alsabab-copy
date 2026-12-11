interface SeatDotsMatrixProps {
  max: number;
  filled: number;
  isFull: boolean;
}

export function SeatDotsMatrix({ max, filled, isFull }: SeatDotsMatrixProps) {
  const totalSlots = Math.min(max, 40);
  const ratio = max > 0 ? Math.min(1, filled / max) : 1;
  const filledSlots = Math.round(ratio * totalSlots);

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-medium text-[var(--ink)]">
          حالة المقاعد المطلوبة
        </span>
        <span
          className={`tabular-nums font-semibold ${
            isFull ? 'text-[var(--vest)]' : 'text-[var(--sprout-deep)]'
          }`}
        >
          {isFull
            ? `اكتمل العدد (${max} / ${max})`
            : `متبقي ${Math.max(0, max - filled)} من أصل ${max} مقعداً`}
        </span>
      </div>

      {/* Tactile architectural seat bars */}
      <div
        className="flex flex-wrap items-center gap-1.5"
        aria-label={`تم حجز ${filled} من أصل ${max} مقعداً`}
      >
        {Array.from({ length: totalSlots }).map((_, index) => {
          const isOccupied = index < filledSlots;
          return (
            <span
              key={index}
              className={`inline-block h-3.5 w-2 rounded-[1px] border transition-colors duration-300 ${
                isOccupied
                  ? isFull
                    ? 'border-[var(--vest)] bg-[var(--vest)]'
                    : 'border-[var(--ink)] bg-[var(--ink)]'
                  : 'border-[var(--sprout)]/65 bg-[var(--sprout-tint)]'
              }`}
            />
          );
        })}
        {max > 40 && (
          <span className="text-[11px] tabular-nums text-[var(--ink-subtle)]">
            +{max - 40}
          </span>
        )}
      </div>

      <div className="flex items-center gap-4 text-[11px] text-[var(--ink-subtle)]">
        <span className="inline-flex items-center gap-1.5">
          <span
            className={`inline-block h-3 w-1.5 rounded-[1px] ${
              isFull ? 'bg-[var(--vest)]' : 'bg-[var(--ink)]'
            }`}
          />
          <span>طلب مسجّل ({filled})</span>
        </span>
        {!isFull && (
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-3 w-1.5 rounded-[1px] border border-[var(--sprout)] bg-[var(--sprout-tint)]" />
            <span>متاح ({Math.max(0, max - filled)})</span>
          </span>
        )}
      </div>
    </div>
  );
}
