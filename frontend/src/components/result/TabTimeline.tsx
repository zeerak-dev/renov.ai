interface Props {
    data: Record<string, unknown>;
}

export function TabTimeline({ data }: Props) {
    const timeline =
        (data.timeline as Array<{ phase: string; days: number; details: string }>) ||
        [];

    const totalDays = timeline.reduce((sum, p) => sum + p.days, 0);

    return (
        <div>
            {/* Total duration */}
            <div className="bg-blue-50 rounded-xl p-6 mb-8 text-center">
                <p className="text-sm text-[var(--color-text-muted)] uppercase tracking-wide mb-1">
                    Estimated Total Duration
                </p>
                <p className="text-3xl font-bold text-[var(--color-primary)]">
                    {totalDays} days
                </p>
                <p className="text-sm text-[var(--color-text-muted)] mt-1">
                    (~{Math.ceil(totalDays / 7)} weeks)
                </p>
            </div>

            {/* Phases */}
            <h3 className="text-xl font-bold text-[var(--color-primary)] mb-6">
                Project Phases
            </h3>
            <div className="relative">
                {/* Timeline line */}
                <div className="absolute left-[19px] top-0 bottom-0 w-0.5 bg-[var(--color-border)]" />

                <div className="space-y-6">
                    {timeline.map((phase, i) => {
                        const daysBefore = timeline.slice(0, i).reduce((s, p) => s + p.days, 0);
                        return (
                            <div key={i} className="flex gap-4">
                                {/* Dot */}
                                <div className="relative z-10 flex-shrink-0">
                                    <div className="w-10 h-10 bg-[var(--color-primary)] rounded-full flex items-center justify-center text-white font-bold text-sm">
                                        {i + 1}
                                    </div>
                                </div>
                                {/* Content */}
                                <div className="flex-1 bg-[var(--color-bg)] rounded-lg p-4">
                                    <div className="flex items-start justify-between gap-4">
                                        <div>
                                            <h4 className="font-semibold text-lg">{phase.phase}</h4>
                                            <p className="text-sm text-[var(--color-text-muted)] mt-1">
                                                {phase.details}
                                            </p>
                                        </div>
                                        <div className="text-right flex-shrink-0">
                                            <p className="text-lg font-bold text-[var(--color-primary)]">
                                                {phase.days} days
                                            </p>
                                            <p className="text-xs text-[var(--color-text-muted)]">
                                                Day {daysBefore + 1}–{daysBefore + phase.days}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Progress bar for this phase */}
                                    <div className="mt-3 w-full bg-gray-200 rounded-full h-2">
                                        <div
                                            className="bg-[var(--color-primary)] h-2 rounded-full"
                                            style={{
                                                width: `${totalDays > 0 ? (phase.days / totalDays) * 100 : 0}%`,
                                            }}
                                        />
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
