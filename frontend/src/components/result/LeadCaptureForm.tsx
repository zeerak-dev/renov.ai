"use client";

import { useState } from "react";
import { api } from "@/lib/api";

interface Props {
    leadId: number;
    onSubmitted: () => void;
}

export function LeadCaptureForm({ leadId, onSubmitted }: Props) {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [phone, setPhone] = useState("");
    const [address, setAddress] = useState("");
    const [consent, setConsent] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const isValid = name && email && consent;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            await api.submitLead(leadId, {
                name,
                email,
                phone,
                address,
                consent,
                booking_intent: false,
            });
            onSubmitted();
        } catch {
            setError("Something went wrong. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="bg-white rounded-xl border-2 border-[var(--color-primary)] p-6 sm:p-8">
            <h3 className="text-xl font-bold text-[var(--color-primary)] mb-2">
                Get Your Full Report & Consultation
            </h3>
            <p className="text-[var(--color-text-muted)] mb-6">
                Enter your details to receive a copy of your report and get connected
                with renovation professionals.
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-semibold mb-1">
                            Full Name *
                        </label>
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            required
                            className="w-full border border-[var(--color-border)] rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-[var(--color-primary)] outline-none"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-semibold mb-1">Email *</label>
                        <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                            className="w-full border border-[var(--color-border)] rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-[var(--color-primary)] outline-none"
                        />
                    </div>
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-semibold mb-1">Phone</label>
                        <input
                            type="tel"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            className="w-full border border-[var(--color-border)] rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-[var(--color-primary)] outline-none"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-semibold mb-1">Address</label>
                        <input
                            type="text"
                            value={address}
                            onChange={(e) => setAddress(e.target.value)}
                            className="w-full border border-[var(--color-border)] rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-[var(--color-primary)] outline-none"
                        />
                    </div>
                </div>

                <label className="flex items-start gap-3 cursor-pointer">
                    <input
                        type="checkbox"
                        checked={consent}
                        onChange={(e) => setConsent(e.target.checked)}
                        className="mt-1"
                    />
                    <span className="text-sm text-[var(--color-text-muted)]">
                        I consent to being contacted about my renovation project. I
                        understand that AI estimates are approximate and a professional
                        assessment is recommended. *
                    </span>
                </label>

                {error && <p className="text-red-600 text-sm">{error}</p>}

                <button
                    type="submit"
                    disabled={!isValid || loading}
                    className="w-full bg-[var(--color-accent)] text-white font-semibold py-3 rounded-lg disabled:opacity-50 hover:bg-[var(--color-accent-light)] transition-colors"
                >
                    {loading ? "Submitting..." : "Submit & Get Connected"}
                </button>
            </form>
        </div>
    );
}
