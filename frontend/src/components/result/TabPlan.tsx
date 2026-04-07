interface Props {
    data: Record<string, unknown>;
}

export function TabPlan({ data }: Props) {
    const summary = data.summary as Record<string, string> | undefined;
    const plan = (data.renovation_plan as Array<{ title: string; details: string }>) || [];
    const assumptions = (data.assumptions as string[]) || [];
    const confidence = data.confidence as { score: number; notes: string } | undefined;

    return (
        <div>
            {/* Summary */}
            {summary && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
                    {[
                        { label: "Project Type", value: summary.project_type?.replace("_", " ") },
                        { label: "Style", value: summary.style },
                        { label: "Condition", value: summary.condition },
                        { label: "Risk Level", value: summary.risk_level },
                    ].map((item, i) => (
                        <div
                            key={i}
                            className="bg-[var(--color-bg)] rounded-lg p-4 text-center"
                        >
                            <p className="text-xs text-[var(--color-text-muted)] uppercase tracking-wide">
                                {item.label}
                            </p>
                            <p className="text-lg font-bold text-[var(--color-primary)] capitalize mt-1">
                                {item.value || "—"}
                            </p>
                        </div>
                    ))}
                </div>
            )}

            {/* Confidence */}
            {confidence && (
                <div className="mb-8 flex items-center gap-4 bg-blue-50 rounded-lg p-4">
                    <div className="text-center">
                        <p className="text-2xl font-bold text-[var(--color-primary)]">
                            {Math.round(confidence.score * 100)}%
                        </p>
                        <p className="text-xs text-[var(--color-text-muted)]">Confidence</p>
                    </div>
                    {confidence.notes && (
                        <p className="text-sm text-[var(--color-text-muted)]">
                            {confidence.notes}
                        </p>
                    )}
                </div>
            )}

            {/* Plan Items */}
            <h3 className="text-xl font-bold text-[var(--color-primary)] mb-4">
                Renovation Plan
            </h3>
            <div className="space-y-4">
                {plan.map((item, i) => (
                    <div
                        key={i}
                        className="border-l-4 border-[var(--color-primary)] pl-4 py-2"
                    >
                        <h4 className="font-semibold text-lg">{item.title}</h4>
                        <p className="text-[var(--color-text-muted)] mt-1">
                            {item.details}
                        </p>
                    </div>
                ))}
            </div>

            {/* Assumptions */}
            {assumptions.length > 0 && (
                <div className="mt-8">
                    <h4 className="font-semibold text-[var(--color-text-muted)] mb-2">
                        Assumptions
                    </h4>
                    <ul className="text-sm text-[var(--color-text-muted)] space-y-1">
                        {assumptions.map((a, i) => (
                            <li key={i}>• {a}</li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
}
