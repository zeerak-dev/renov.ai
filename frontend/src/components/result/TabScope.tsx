interface Props {
    data: Record<string, unknown>;
}

export function TabScope({ data }: Props) {
    const scopeItems =
        (data.scope_items as Array<{
            title: string;
            details: string;
            priority: string;
        }>) || [];
    const materials =
        (data.materials as Array<{ name: string; qty: string; notes: string }>) ||
        [];

    const priorityColor = (p: string) => {
        switch (p) {
            case "must":
                return "bg-red-100 text-red-800";
            case "should":
                return "bg-yellow-100 text-yellow-800";
            case "could":
                return "bg-green-100 text-green-800";
            default:
                return "bg-gray-100 text-gray-800";
        }
    };

    return (
        <div>
            {/* Scope of Work */}
            <h3 className="text-xl font-bold text-[var(--color-primary)] mb-4">
                Scope of Work
            </h3>
            <div className="space-y-3 mb-10">
                {scopeItems.map((item, i) => (
                    <div
                        key={i}
                        className="flex items-start gap-3 p-4 bg-[var(--color-bg)] rounded-lg"
                    >
                        <span
                            className={`text-xs font-bold px-2 py-1 rounded uppercase ${priorityColor(
                                item.priority
                            )}`}
                        >
                            {item.priority}
                        </span>
                        <div>
                            <h4 className="font-semibold">{item.title}</h4>
                            <p className="text-sm text-[var(--color-text-muted)] mt-1">
                                {item.details}
                            </p>
                        </div>
                    </div>
                ))}
            </div>

            {/* Materials */}
            <h3 className="text-xl font-bold text-[var(--color-primary)] mb-4">
                Materials
            </h3>
            {materials.length > 0 ? (
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="bg-[var(--color-bg)] text-left">
                                <th className="px-4 py-3 font-semibold">Material</th>
                                <th className="px-4 py-3 font-semibold">Quantity</th>
                                <th className="px-4 py-3 font-semibold">Notes</th>
                            </tr>
                        </thead>
                        <tbody>
                            {materials.map((m, i) => (
                                <tr
                                    key={i}
                                    className="border-b border-[var(--color-border)]"
                                >
                                    <td className="px-4 py-3 font-medium">{m.name}</td>
                                    <td className="px-4 py-3">{m.qty}</td>
                                    <td className="px-4 py-3 text-[var(--color-text-muted)]">
                                        {m.notes}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            ) : (
                <p className="text-[var(--color-text-muted)]">
                    No specific materials listed.
                </p>
            )}
        </div>
    );
}
