"use client";

import { QuoteFormData } from "@/app/quote/page";
import { useState } from "react";

const budgetOptions = [
    { value: "economy", label: "Economy ($5k–$15k)" },
    { value: "standard", label: "Standard ($15k–$40k)" },
    { value: "premium", label: "Premium ($40k–$80k)" },
    { value: "luxury", label: "Luxury ($80k+)" },
];

const styleOptions = [
    { value: "modern", label: "Modern" },
    { value: "minimal", label: "Minimal" },
    { value: "classic", label: "Classic" },
    { value: "industrial", label: "Industrial" },
    { value: "unsure", label: "Not Sure" },
];

const conditionOptions = [
    { value: "poor", label: "Poor — needs significant work" },
    { value: "average", label: "Average — functional but dated" },
    { value: "good", label: "Good — mostly cosmetic updates" },
];

interface Props {
    data: QuoteFormData;
    onChange: (u: Partial<QuoteFormData>) => void;
    onGenerate: () => Promise<void>;
    onBack: () => void;
}

export function StepDetails({ data, onChange, onGenerate, onBack }: Props) {
    const [loading, setLoading] = useState(false);

    const isValid = data.city && data.budget_band && data.style && data.condition;

    const handleGenerate = async () => {
        setLoading(true);
        try {
            await onGenerate();
        } finally {
            setLoading(false);
        }
    };

    return (
        <div>
            <h2 className="text-2xl font-bold text-[var(--color-primary)] mb-2">
                Room Details
            </h2>
            <p className="text-[var(--color-text-muted)] mb-8">
                Tell us about your room so we can generate an accurate renovation plan.
            </p>

            <div className="space-y-6">
                {/* City */}
                <div>
                    <label className="block text-sm font-semibold mb-1">City *</label>
                    <input
                        type="text"
                        value={data.city}
                        onChange={(e) => onChange({ city: e.target.value })}
                        placeholder="e.g., Austin, TX"
                        className="w-full border border-[var(--color-border)] rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent outline-none"
                    />
                </div>

                {/* Budget */}
                <div>
                    <label className="block text-sm font-semibold mb-1">
                        Budget Range *
                    </label>
                    <select
                        value={data.budget_band}
                        onChange={(e) => onChange({ budget_band: e.target.value })}
                        className="w-full border border-[var(--color-border)] rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent outline-none"
                    >
                        <option value="">Select budget range</option>
                        {budgetOptions.map((o) => (
                            <option key={o.value} value={o.value}>
                                {o.label}
                            </option>
                        ))}
                    </select>
                </div>

                {/* Style */}
                <div>
                    <label className="block text-sm font-semibold mb-1">
                        Style Preference *
                    </label>
                    <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                        {styleOptions.map((o) => (
                            <button
                                key={o.value}
                                onClick={() => onChange({ style: o.value })}
                                className={`px-3 py-2 rounded-lg text-sm font-semibold border-2 transition-colors ${data.style === o.value
                                        ? "border-[var(--color-primary)] bg-blue-50 text-[var(--color-primary)]"
                                        : "border-[var(--color-border)] hover:border-gray-300"
                                    }`}
                            >
                                {o.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Condition */}
                <div>
                    <label className="block text-sm font-semibold mb-1">
                        Current Condition *
                    </label>
                    <select
                        value={data.condition}
                        onChange={(e) => onChange({ condition: e.target.value })}
                        className="w-full border border-[var(--color-border)] rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent outline-none"
                    >
                        <option value="">Select condition</option>
                        {conditionOptions.map((o) => (
                            <option key={o.value} value={o.value}>
                                {o.label}
                            </option>
                        ))}
                    </select>
                </div>

                {/* Dimensions */}
                <div>
                    <label className="block text-sm font-semibold mb-1">
                        Dimensions (optional, in feet)
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <div>
                            <label className="text-xs text-[var(--color-text-muted)]">
                                Length (ft)
                            </label>
                            <input
                                type="number"
                                value={data.length_ft}
                                onChange={(e) => onChange({ length_ft: e.target.value })}
                                placeholder="12"
                                className="w-full border border-[var(--color-border)] rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-[var(--color-primary)] outline-none"
                            />
                        </div>
                        <div>
                            <label className="text-xs text-[var(--color-text-muted)]">
                                Width (ft)
                            </label>
                            <input
                                type="number"
                                value={data.width_ft}
                                onChange={(e) => onChange({ width_ft: e.target.value })}
                                placeholder="10"
                                className="w-full border border-[var(--color-border)] rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-[var(--color-primary)] outline-none"
                            />
                        </div>
                        <div>
                            <label className="text-xs text-[var(--color-text-muted)]">
                                Height (ft)
                            </label>
                            <input
                                type="number"
                                value={data.height_ft}
                                onChange={(e) => onChange({ height_ft: e.target.value })}
                                placeholder="9"
                                className="w-full border border-[var(--color-border)] rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-[var(--color-primary)] outline-none"
                            />
                        </div>
                        <div>
                            <label className="text-xs text-[var(--color-text-muted)]">
                                — or Total sqft
                            </label>
                            <input
                                type="number"
                                value={data.sqft}
                                onChange={(e) => onChange({ sqft: e.target.value })}
                                placeholder="120"
                                className="w-full border border-[var(--color-border)] rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-[var(--color-primary)] outline-none"
                            />
                        </div>
                    </div>
                </div>
            </div>

            <div className="mt-10 flex justify-between">
                <button
                    onClick={onBack}
                    className="text-[var(--color-text-muted)] font-semibold px-6 py-3 hover:text-[var(--color-text)] transition-colors"
                >
                    ← Back
                </button>
                <button
                    onClick={handleGenerate}
                    disabled={!isValid || loading}
                    className="bg-[var(--color-accent)] text-white font-semibold px-8 py-3 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-[var(--color-accent-light)] transition-colors flex items-center gap-2"
                >
                    {loading ? (
                        <>
                            <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            Uploading...
                        </>
                    ) : (
                        "Generate AI Plan ✨"
                    )}
                </button>
            </div>
        </div>
    );
}
