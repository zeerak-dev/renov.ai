interface Props {
    data: Record<string, unknown>;
    estimateLines: Record<string, unknown>[];
}

export function TabEstimate({ data, estimateLines }: Props) {
    // Prefer pricing-engine-adjusted estimate lines from the backend
    const hasBackendLines = estimateLines && estimateLines.length > 0;

    const rawEstimate = data.estimate as {
        currency: string;
        low: number;
        high: number;
        lines: Array<{
            category: string;
            name: string;
            low: number;
            high: number;
            notes: string;
        }>;
    } | undefined;

    const lines = hasBackendLines
        ? (estimateLines as Array<{ category: string; name: string; low: number; high: number; notes: string }>)
        : (rawEstimate?.lines || []);
    const totalLow = lines.reduce((sum, l) => sum + (l.low || 0), 0);
    const totalHigh = lines.reduce((sum, l) => sum + (l.high || 0), 0);

    const fmt = (n: number) =>
        new Intl.NumberFormat("en-US", {
            style: "currency",
            currency: "USD",
            maximumFractionDigits: 0,
        }).format(n);

    const categoryColor = (cat: string) => {
        const colors: Record<string, string> = {
            labor: "bg-blue-100 text-blue-800",
            materials: "bg-green-100 text-green-800",
            fixtures: "bg-purple-100 text-purple-800",
            electrical: "bg-yellow-100 text-yellow-800",
            plumbing: "bg-cyan-100 text-cyan-800",
            painting: "bg-pink-100 text-pink-800",
            flooring: "bg-amber-100 text-amber-800",
            carpentry: "bg-orange-100 text-orange-800",
            other: "bg-gray-100 text-gray-800",
        };
        return colors[cat] || colors.other;
    };

    return (
        <div>
            {/* Total Range */}
            <div className="bg-gradient-to-r from-[var(--color-primary)] to-[#2d4a7a] text-white rounded-xl p-6 mb-8">
                <p className="text-sm text-blue-200 uppercase tracking-wide mb-1">
                    Estimated Total Range
                </p>
                <p className="text-3xl sm:text-4xl font-bold">
                    {fmt(totalLow)} – {fmt(totalHigh)}
                </p>
                <p className="text-sm text-blue-200 mt-2">
                    * Estimates are ranges based on AI analysis. Actual costs may vary.
                </p>
            </div>

            {/* Itemized Lines */}
            <h3 className="text-xl font-bold text-[var(--color-primary)] mb-4">
                Itemized Breakdown
            </h3>
            <div className="space-y-3">
                {lines.map((line, i) => (
                    <div
                        key={i}
                        className="flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-[var(--color-bg)] rounded-lg gap-2"
                    >
                        <div className="flex items-center gap-3">
                            <span
                                className={`text-xs font-bold px-2 py-1 rounded capitalize ${categoryColor(
                                    line.category
                                )}`}
                            >
                                {line.category}
                            </span>
                            <div>
                                <p className="font-semibold">{line.name}</p>
                                {line.notes && (
                                    <p className="text-xs text-[var(--color-text-muted)]">
                                        {line.notes}
                                    </p>
                                )}
                            </div>
                        </div>
                        <div className="text-right sm:text-right">
                            <p className="font-bold text-[var(--color-primary)]">
                                {fmt(line.low)} – {fmt(line.high)}
                            </p>
                        </div>
                    </div>
                ))}
            </div>

            {/* Total footer */}
            <div className="mt-4 flex justify-between items-center p-4 bg-[var(--color-primary)] text-white rounded-lg font-bold text-lg">
                <span>TOTAL</span>
                <span>
                    {fmt(totalLow)} – {fmt(totalHigh)}
                </span>
            </div>
        </div>
    );
}
