"use client";

import { useState } from "react";
import { StepProjectType } from "@/components/quote/StepProjectType";
import { StepUpload } from "@/components/quote/StepUpload";
import { StepDetails } from "@/components/quote/StepDetails";
import { StepGenerating } from "@/components/quote/StepGenerating";
import { api } from "@/lib/api";

export interface QuoteFormData {
    project_type: string;
    files: File[];
    uploadKeys: string[];
    city: string;
    budget_band: string;
    style: string;
    condition: string;
    length_ft: string;
    width_ft: string;
    height_ft: string;
    sqft: string;
}

const initialData: QuoteFormData = {
    project_type: "",
    files: [],
    uploadKeys: [],
    city: "",
    budget_band: "",
    style: "",
    condition: "",
    length_ft: "",
    width_ft: "",
    height_ft: "",
    sqft: "",
};

const STEPS = ["Project Type", "Upload Photos", "Details", "Generate"];

export default function QuotePage() {
    const [step, setStep] = useState(0);
    const [formData, setFormData] = useState<QuoteFormData>(initialData);
    const [leadId, setLeadId] = useState<number | null>(null);
    const [jobId, setJobId] = useState<number | null>(null);
    const [error, setError] = useState("");

    const updateForm = (updates: Partial<QuoteFormData>) => {
        setFormData((prev) => ({ ...prev, ...updates }));
    };

    const handleNext = () => setStep((s) => Math.min(s + 1, STEPS.length - 1));
    const handleBack = () => setStep((s) => Math.max(s - 1, 0));

    const handleCreateLeadAndGenerate = async () => {
        setError("");
        try {
            // 1. Create lead (or reuse existing on retry)
            let currentLeadId = leadId;
            if (!currentLeadId) {
                const leadRes = await api.createLead({
                    project_type: formData.project_type,
                    city: formData.city,
                    budget_band: formData.budget_band,
                    style: formData.style,
                    condition: formData.condition,
                    length_ft: formData.length_ft ? parseFloat(formData.length_ft) : null,
                    width_ft: formData.width_ft ? parseFloat(formData.width_ft) : null,
                    height_ft: formData.height_ft ? parseFloat(formData.height_ft) : null,
                    sqft: formData.sqft ? parseFloat(formData.sqft) : null,
                });
                currentLeadId = leadRes.lead_id;
                setLeadId(currentLeadId);
            }

            // 2. Upload files via presigned URLs
            for (const file of formData.files) {
                const presignRes = await api.presignUpload(currentLeadId, {
                    filename: file.name,
                    content_type: file.type as "image/jpeg" | "image/png" | "image/webp",
                    file_size: file.size,
                });

                // Upload to S3
                const uploadForm = new FormData();
                Object.entries(presignRes.fields).forEach(([k, v]) =>
                    uploadForm.append(k, v)
                );
                uploadForm.append("file", file);
                const s3Res = await fetch(presignRes.url, { method: "POST", body: uploadForm });
                if (!s3Res.ok) {
                    throw new Error(`Upload failed for ${file.name} (status ${s3Res.status})`);
                }

                // Confirm
                await api.confirmUpload(currentLeadId, {
                    key: presignRes.key,
                    file_type: file.type,
                    file_size: file.size,
                });
            }

            // 3. Generate
            const genRes = await api.generateQuote(currentLeadId);
            setJobId(genRes.job_id);

            // Move to generating step
            handleNext();
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : "Something went wrong";
            setError(msg);
        }
    };

    return (
        <div className="py-12">
            <div className="max-w-3xl mx-auto px-4 sm:px-6">
                {/* Progress */}
                <div className="mb-10">
                    <div className="flex items-center justify-between mb-2">
                        {STEPS.map((label, i) => (
                            <div key={i} className="flex items-center gap-2">
                                <div
                                    className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${i <= step
                                            ? "bg-[var(--color-primary)] text-white"
                                            : "bg-gray-200 text-gray-500"
                                        }`}
                                >
                                    {i + 1}
                                </div>
                                <span
                                    className={`text-sm hidden sm:inline ${i <= step
                                            ? "text-[var(--color-primary)] font-semibold"
                                            : "text-gray-400"
                                        }`}
                                >
                                    {label}
                                </span>
                            </div>
                        ))}
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                            className="bg-[var(--color-primary)] h-2 rounded-full transition-all"
                            style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
                        />
                    </div>
                </div>

                {error && (
                    <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
                        {error}
                        <button
                            onClick={() => setError("")}
                            className="ml-2 underline text-sm"
                        >
                            Dismiss
                        </button>
                    </div>
                )}

                {/* Steps */}
                {step === 0 && (
                    <StepProjectType
                        data={formData}
                        onChange={updateForm}
                        onNext={handleNext}
                    />
                )}
                {step === 1 && (
                    <StepUpload
                        data={formData}
                        onChange={updateForm}
                        onNext={handleNext}
                        onBack={handleBack}
                    />
                )}
                {step === 2 && (
                    <StepDetails
                        data={formData}
                        onChange={updateForm}
                        onGenerate={handleCreateLeadAndGenerate}
                        onBack={handleBack}
                    />
                )}
                {step === 3 && leadId && jobId && (
                    <StepGenerating leadId={leadId} jobId={jobId} />
                )}
            </div>
        </div>
    );
}
