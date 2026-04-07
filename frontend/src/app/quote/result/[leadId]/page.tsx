"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import { api } from "@/lib/api";
import { TabPlan } from "@/components/result/TabPlan";
import { TabScope } from "@/components/result/TabScope";
import { TabEstimate } from "@/components/result/TabEstimate";
import { TabTimeline } from "@/components/result/TabTimeline";
import { LeadCaptureForm } from "@/components/result/LeadCaptureForm";
import { Download, Calendar, Loader2 } from "lucide-react";

const TABS = ["Plan", "Scope & Materials", "Estimate", "Timeline"];

export default function ResultPage() {
    const params = useParams();
    const leadId = Number(params.leadId);

    const [result, setResult] = useState<Record<string, unknown> | null>(null);
    const [estimateLines, setEstimateLines] = useState<Record<string, unknown>[]>([]);
    const [pdfReady, setPdfReady] = useState(false);
    const [pdfUrl, setPdfUrl] = useState("");
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState(0);
    const [submitted, setSubmitted] = useState(false);

    const calendlyUrl =
        process.env.NEXT_PUBLIC_CALENDLY_URL || "https://calendly.com";

    const fetchResult = useCallback(async () => {
        try {
            const data = await api.getResult(leadId);
            if (data.result) {
                setResult(data.result.final_result_json);
                setEstimateLines(data.estimate_lines || []);
                setPdfReady(data.pdf_ready);
                setPdfUrl(data.pdf_url || "");
            }
        } catch {
            // retry
        } finally {
            setLoading(false);
        }
    }, [leadId]);

    useEffect(() => {
        fetchResult();
    }, [fetchResult]);

    // Poll for PDF
    useEffect(() => {
        if (!pdfReady && result) {
            const interval = setInterval(async () => {
                const data = await api.getResult(leadId);
                if (data.pdf_ready) {
                    setPdfReady(true);
                    setPdfUrl(data.pdf_url || "");
                    clearInterval(interval);
                }
            }, 5000);
            return () => clearInterval(interval);
        }
    }, [pdfReady, result, leadId]);

    const handleBookingClick = async () => {
        try {
            await api.trackBooking(leadId);
        } catch {
            // non-blocking
        }
        window.open(calendlyUrl, "_blank");
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <Loader2 className="w-8 h-8 animate-spin text-[var(--color-primary)]" />
            </div>
        );
    }

    if (!result) {
        return (
            <div className="max-w-3xl mx-auto px-4 py-16 text-center">
                <h2 className="text-2xl font-bold mb-4">Result not found</h2>
                <p className="text-[var(--color-text-muted)]">
                    The renovation report for this project is not available yet.
                </p>
            </div>
        );
    }

    const data = result as Record<string, unknown>;

    return (
        <div className="py-12">
            <div className="max-w-5xl mx-auto px-4 sm:px-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-8 gap-4">
                    <div>
                        <h1 className="text-3xl font-bold text-[var(--color-primary)]">
                            Your Renovation Report
                        </h1>
                        <p className="text-[var(--color-text-muted)] mt-1">
                            AI-generated plan for your{" "}
                            {(
                                (data.summary as Record<string, string>)?.project_type || ""
                            ).replace("_", " ")}{" "}
                            renovation
                        </p>
                    </div>
                    <div className="flex gap-3">
                        {pdfReady && pdfUrl ? (
                            <a
                                href={pdfUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-2 bg-[var(--color-primary)] text-white px-5 py-2.5 rounded-lg font-semibold hover:bg-[var(--color-primary-light)] transition-colors"
                            >
                                <Download className="w-4 h-4" /> Download PDF
                            </a>
                        ) : (
                            <span className="inline-flex items-center gap-2 bg-gray-200 text-gray-500 px-5 py-2.5 rounded-lg font-semibold">
                                <Loader2 className="w-4 h-4 animate-spin" /> Preparing PDF...
                            </span>
                        )}
                        <button
                            onClick={handleBookingClick}
                            className="inline-flex items-center gap-2 bg-[var(--color-accent)] text-white px-5 py-2.5 rounded-lg font-semibold hover:bg-[var(--color-accent-light)] transition-colors"
                        >
                            <Calendar className="w-4 h-4" /> Book Consultation
                        </button>
                    </div>
                </div>

                {/* Tabs */}
                <div className="border-b border-[var(--color-border)] mb-8">
                    <div className="flex gap-0">
                        {TABS.map((tab, i) => (
                            <button
                                key={i}
                                onClick={() => setActiveTab(i)}
                                className={`px-5 py-3 font-semibold text-sm border-b-2 transition-colors ${activeTab === i
                                        ? "border-[var(--color-primary)] text-[var(--color-primary)]"
                                        : "border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text)]"
                                    }`}
                            >
                                {tab}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Tab Content */}
                <div className="bg-white rounded-xl border border-[var(--color-border)] p-6 sm:p-8 mb-10">
                    {activeTab === 0 && <TabPlan data={data} />}
                    {activeTab === 1 && <TabScope data={data} />}
                    {activeTab === 2 && (
                        <TabEstimate data={data} estimateLines={estimateLines} />
                    )}
                    {activeTab === 3 && <TabTimeline data={data} />}
                </div>

                {/* Warnings / Assumptions */}
                {(data.warnings as string[])?.length > 0 && (
                    <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-6">
                        <h4 className="font-semibold text-amber-800 mb-2">
                            ⚠ Important Warnings
                        </h4>
                        <ul className="text-sm text-amber-700 space-y-1">
                            {(data.warnings as string[]).map((w: string, i: number) => (
                                <li key={i}>• {w}</li>
                            ))}
                        </ul>
                    </div>
                )}

                {/* Disclaimer */}
                <p className="text-xs text-[var(--color-text-muted)] mb-10">
                    Disclaimer: This report provides estimated renovation costs based on
                    AI analysis. Actual costs may vary. A professional site visit is
                    recommended. Structural, electrical, and plumbing work should be
                    assessed by licensed professionals.
                </p>

                {/* Lead Capture */}
                {!submitted && (
                    <LeadCaptureForm
                        leadId={leadId}
                        onSubmitted={() => setSubmitted(true)}
                    />
                )}
                {submitted && (
                    <div className="bg-green-50 border border-green-200 rounded-xl p-6 text-center">
                        <h3 className="text-xl font-bold text-green-800 mb-2">
                            Thank you!
                        </h3>
                        <p className="text-green-700">
                            We&apos;ve received your information. Our team will be in touch
                            soon.
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}
