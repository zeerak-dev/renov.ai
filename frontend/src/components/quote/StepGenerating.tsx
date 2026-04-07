"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { Loader2, CheckCircle, XCircle } from "lucide-react";

interface Props {
    leadId: number;
    jobId: number;
}

export function StepGenerating({ leadId, jobId }: Props) {
    const router = useRouter();
    const [status, setStatus] = useState<string>("queued");
    const [error, setError] = useState("");
    const [progress, setProgress] = useState(0);
    const hasNavigated = useRef(false);

    const pollJob = useCallback(async () => {
        try {
            const job = await api.getJobStatus(jobId);
            setStatus(job.status);

            if (job.status === "running") {
                setProgress((p) => Math.min(p + 8, 85));
            } else if (job.status === "succeeded" && !hasNavigated.current) {
                hasNavigated.current = true;
                setProgress(100);
                setTimeout(() => {
                    router.push(`/quote/result/${leadId}`);
                }, 1000);
            } else if (job.status === "failed") {
                setError(job.error_message || "Generation failed. Please try again.");
            }
        } catch {
            // Retry on next poll
        }
    }, [jobId, leadId, router]);

    useEffect(() => {
        if (status === "succeeded" || status === "failed") return;
        const interval = setInterval(pollJob, 3000);
        pollJob(); // immediate first poll
        return () => clearInterval(interval);
    }, [pollJob, status]);

    // Simulate progress
    useEffect(() => {
        if (status === "queued" || status === "running") {
            const timer = setInterval(() => {
                setProgress((p) => Math.min(p + 2, status === "running" ? 85 : 30));
            }, 1000);
            return () => clearInterval(timer);
        }
    }, [status]);

    return (
        <div className="text-center py-12">
            {status === "failed" ? (
                <>
                    <XCircle className="w-16 h-16 text-[var(--color-error)] mx-auto mb-4" />
                    <h2 className="text-2xl font-bold text-[var(--color-error)] mb-2">
                        Generation Failed
                    </h2>
                    <p className="text-[var(--color-text-muted)] mb-6">{error}</p>
                    <button
                        onClick={() => window.location.reload()}
                        className="bg-[var(--color-primary)] text-white font-semibold px-6 py-3 rounded-lg"
                    >
                        Try Again
                    </button>
                </>
            ) : status === "succeeded" ? (
                <>
                    <CheckCircle className="w-16 h-16 text-[var(--color-success)] mx-auto mb-4" />
                    <h2 className="text-2xl font-bold text-[var(--color-success)] mb-2">
                        Your Report is Ready!
                    </h2>
                    <p className="text-[var(--color-text-muted)]">
                        Redirecting to your results...
                    </p>
                </>
            ) : (
                <>
                    <Loader2 className="w-16 h-16 text-[var(--color-primary)] mx-auto mb-4 animate-spin" />
                    <h2 className="text-2xl font-bold text-[var(--color-primary)] mb-2">
                        Generating Your Renovation Plan
                    </h2>
                    <p className="text-[var(--color-text-muted)] mb-8">
                        Our AI is analyzing your photos and creating a detailed plan. This
                        usually takes 30–90 seconds.
                    </p>

                    {/* Progress bar */}
                    <div className="max-w-md mx-auto">
                        <div className="w-full bg-gray-200 rounded-full h-3">
                            <div
                                className="bg-[var(--color-primary)] h-3 rounded-full transition-all duration-500"
                                style={{ width: `${progress}%` }}
                            />
                        </div>
                        <p className="text-sm text-[var(--color-text-muted)] mt-2">
                            {status === "queued" ? "In queue..." : "Analyzing photos & generating plan..."}
                        </p>
                    </div>

                    <div className="mt-8 space-y-2 text-sm text-[var(--color-text-muted)]">
                        <p className={progress > 10 ? "text-[var(--color-primary)]" : ""}>
                            ✓ Analyzing room photos
                        </p>
                        <p className={progress > 30 ? "text-[var(--color-primary)]" : ""}>
                            {progress > 30 ? "✓" : "○"} Identifying renovation needs
                        </p>
                        <p className={progress > 50 ? "text-[var(--color-primary)]" : ""}>
                            {progress > 50 ? "✓" : "○"} Estimating costs
                        </p>
                        <p className={progress > 70 ? "text-[var(--color-primary)]" : ""}>
                            {progress > 70 ? "✓" : "○"} Building timeline
                        </p>
                        <p className={progress > 90 ? "text-[var(--color-primary)]" : ""}>
                            {progress > 90 ? "✓" : "○"} Finalizing report
                        </p>
                    </div>
                </>
            )}
        </div>
    );
}
