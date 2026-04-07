/**
 * RenovAI API Client
 * Handles all communication with the Django backend.
 */

const API_BASE =
    process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";

async function request<T>(
    path: string,
    options: RequestInit = {}
): Promise<T> {
    const url = `${API_BASE}/api${path}`;
    const { headers: customHeaders, ...restOptions } = options;
    const res = await fetch(url, {
        ...restOptions,
        headers: {
            "Content-Type": "application/json",
            ...(customHeaders as Record<string, string>),
        },
    });

    if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || body.detail || `API error ${res.status}`);
    }

    return res.json();
}

export const api = {
    // ── Leads ──────────────────────────────────────────────────────────
    createLead(data: {
        project_type: string;
        city: string;
        budget_band: string;
        style: string;
        condition: string;
        length_ft: number | null;
        width_ft: number | null;
        height_ft: number | null;
        sqft: number | null;
    }) {
        return request<{ lead_id: number }>("/leads/", {
            method: "POST",
            body: JSON.stringify(data),
        });
    },

    // ── Uploads ────────────────────────────────────────────────────────
    presignUpload(
        leadId: number,
        data: { filename: string; content_type: string; file_size: number }
    ) {
        return request<{ key: string; url: string; fields: Record<string, string> }>(
            `/leads/${leadId}/uploads/presign/`,
            { method: "POST", body: JSON.stringify(data) }
        );
    },

    confirmUpload(
        leadId: number,
        data: { key: string; file_type: string; file_size: number }
    ) {
        return request<{ upload_id: number }>(
            `/leads/${leadId}/uploads/confirm/`,
            { method: "POST", body: JSON.stringify(data) }
        );
    },

    // ── Generate ───────────────────────────────────────────────────────
    generateQuote(leadId: number) {
        return request<{ job_id: number; status: string }>(
            `/leads/${leadId}/generate/`,
            { method: "POST" }
        );
    },

    // ── Job Status ─────────────────────────────────────────────────────
    getJobStatus(jobId: number) {
        return request<{
            id: number;
            status: string;
            error_code: string;
            error_message: string;
        }>(`/ai-jobs/${jobId}/`);
    },

    // ── Result ─────────────────────────────────────────────────────────
    getResult(leadId: number) {
        return request<{
            lead_id: number;
            result: {
                id: number;
                schema_version: string;
                final_result_json: Record<string, unknown>;
                created_at: string;
            } | null;
            estimate_lines: Array<Record<string, unknown>>;
            pdf_ready: boolean;
            pdf_url: string;
        }>(`/leads/${leadId}/result/`);
    },

    // ── Submit Contact ─────────────────────────────────────────────────
    submitLead(
        leadId: number,
        data: {
            name: string;
            email: string;
            phone: string;
            address: string;
            consent: boolean;
            booking_intent: boolean;
        }
    ) {
        return request<{ status: string; lead_id: number }>(
            `/leads/${leadId}/submit/`,
            { method: "POST", body: JSON.stringify(data) }
        );
    },

    // ── Booking ────────────────────────────────────────────────────────
    trackBooking(leadId: number) {
        return request<{ status: string }>(
            `/leads/${leadId}/booking-clicked/`,
            { method: "POST" }
        );
    },

    // ── Chat ───────────────────────────────────────────────────────────
    chat(data: { session_id: string; message: string; context: Record<string, string> }) {
        return request<{
            answer: string;
            intent: string;
            suggested_questions: string[];
            ctas: Array<{ label: string; url: string }>;
        }>("/chat/", {
            method: "POST",
            body: JSON.stringify(data),
        });
    },
};
