"use client";

import { QuoteFormData } from "@/app/quote/page";
import { Home, Bath, BedDouble, Sofa, Briefcase } from "lucide-react";

const projectTypes = [
    { value: "kitchen", label: "Kitchen", icon: Home },
    { value: "bathroom", label: "Bathroom", icon: Bath },
    { value: "bedroom", label: "Bedroom", icon: BedDouble },
    { value: "living_room", label: "Living Room", icon: Sofa },
    { value: "office", label: "Office", icon: Briefcase },
];

interface Props {
    data: QuoteFormData;
    onChange: (u: Partial<QuoteFormData>) => void;
    onNext: () => void;
}

export function StepProjectType({ data, onChange, onNext }: Props) {
    return (
        <div>
            <h2 className="text-2xl font-bold text-[var(--color-primary)] mb-2">
                What room are you renovating?
            </h2>
            <p className="text-[var(--color-text-muted)] mb-8">
                Select the type of room you want to renovate.
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {projectTypes.map((pt) => (
                    <button
                        key={pt.value}
                        onClick={() => onChange({ project_type: pt.value })}
                        className={`p-6 rounded-xl border-2 text-center transition-all ${data.project_type === pt.value
                                ? "border-[var(--color-primary)] bg-blue-50"
                                : "border-[var(--color-border)] hover:border-gray-300"
                            }`}
                    >
                        <pt.icon
                            className={`w-10 h-10 mx-auto mb-3 ${data.project_type === pt.value
                                    ? "text-[var(--color-primary)]"
                                    : "text-gray-400"
                                }`}
                        />
                        <span
                            className={`font-semibold ${data.project_type === pt.value
                                    ? "text-[var(--color-primary)]"
                                    : "text-[var(--color-text)]"
                                }`}
                        >
                            {pt.label}
                        </span>
                    </button>
                ))}
            </div>

            <div className="mt-8 flex justify-end">
                <button
                    onClick={onNext}
                    disabled={!data.project_type}
                    className="bg-[var(--color-primary)] text-white font-semibold px-8 py-3 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-[var(--color-primary-light)] transition-colors"
                >
                    Next →
                </button>
            </div>
        </div>
    );
}
