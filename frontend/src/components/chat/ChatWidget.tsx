"use client";

import { useState, useRef, useEffect } from "react";
import { MessageSquare, X, Send, Loader2 } from "lucide-react";
import { api } from "@/lib/api";

interface Message {
    role: "user" | "assistant";
    content: string;
    ctas?: Array<{ label: string; url: string }>;
    suggested?: string[];
}

export function ChatWidget() {
    const [open, setOpen] = useState(false);
    const [messages, setMessages] = useState<Message[]>([
        {
            role: "assistant",
            content:
                "Hi! 👋 I'm RenovAI's assistant. I can help with renovation questions, cost estimates, and planning. How can I help you today?",
            suggested: [
                "How does the AI quote work?",
                "What rooms do you support?",
                "How accurate are the estimates?",
            ],
        },
    ]);
    const [input, setInput] = useState("");
    const [loading, setLoading] = useState(false);
    const [sessionId] = useState(() => crypto.randomUUID());
    const bottomRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    const sendMessage = async (text?: string) => {
        const msg = text || input.trim();
        if (!msg || loading) return;

        setInput("");
        setMessages((prev) => [...prev, { role: "user", content: msg }]);
        setLoading(true);

        try {
            const res = await api.chat({
                session_id: sessionId,
                message: msg,
                context: { page: window.location.pathname },
            });

            setMessages((prev) => [
                ...prev,
                {
                    role: "assistant",
                    content: res.answer,
                    ctas: res.ctas,
                    suggested: res.suggested_questions,
                },
            ]);
        } catch {
            setMessages((prev) => [
                ...prev,
                {
                    role: "assistant",
                    content:
                        "Sorry, I'm having trouble connecting. Please try again or use our AI Quote tool for instant renovation estimates.",
                },
            ]);
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            {/* Toggle button */}
            {!open && (
                <button
                    onClick={() => setOpen(true)}
                    className="fixed bottom-6 right-6 w-14 h-14 bg-[var(--color-primary)] text-white rounded-full shadow-lg flex items-center justify-center hover:bg-[var(--color-primary-light)] transition-colors z-50"
                    aria-label="Open chat"
                >
                    <MessageSquare className="w-6 h-6" />
                </button>
            )}

            {/* Chat window */}
            {open && (
                <div className="fixed bottom-6 right-6 w-[380px] max-w-[calc(100vw-2rem)] h-[520px] bg-white rounded-2xl shadow-2xl border border-[var(--color-border)] flex flex-col z-50">
                    {/* Header */}
                    <div className="flex items-center justify-between px-4 py-3 bg-[var(--color-primary)] text-white rounded-t-2xl">
                        <div className="flex items-center gap-2">
                            <MessageSquare className="w-5 h-5" />
                            <span className="font-semibold">RenovAI Assistant</span>
                        </div>
                        <button
                            onClick={() => setOpen(false)}
                            className="hover:bg-white/20 rounded p-1"
                            aria-label="Close chat"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    {/* Messages */}
                    <div className="flex-1 overflow-y-auto p-4 space-y-4">
                        {messages.map((msg, i) => (
                            <div key={i}>
                                <div
                                    className={`max-w-[85%] p-3 rounded-xl text-sm ${msg.role === "user"
                                            ? "ml-auto bg-[var(--color-primary)] text-white rounded-br-none"
                                            : "bg-[var(--color-bg)] text-[var(--color-text)] rounded-bl-none"
                                        }`}
                                >
                                    {msg.content}
                                </div>

                                {/* CTAs */}
                                {msg.ctas && msg.ctas.length > 0 && (
                                    <div className="flex flex-wrap gap-2 mt-2">
                                        {msg.ctas.map((cta, j) => (
                                            <a
                                                key={j}
                                                href={cta.url}
                                                className="text-xs bg-[var(--color-accent)] text-white px-3 py-1.5 rounded-full font-semibold hover:bg-[var(--color-accent-light)]"
                                            >
                                                {cta.label}
                                            </a>
                                        ))}
                                    </div>
                                )}

                                {/* Suggested questions */}
                                {msg.suggested && msg.suggested.length > 0 && (
                                    <div className="flex flex-wrap gap-2 mt-2">
                                        {msg.suggested.map((q, j) => (
                                            <button
                                                key={j}
                                                onClick={() => sendMessage(q)}
                                                className="text-xs border border-[var(--color-border)] text-[var(--color-text-muted)] px-3 py-1.5 rounded-full hover:bg-[var(--color-bg)] transition-colors"
                                            >
                                                {q}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ))}
                        {loading && (
                            <div className="flex items-center gap-2 text-[var(--color-text-muted)] text-sm">
                                <Loader2 className="w-4 h-4 animate-spin" />
                                Thinking...
                            </div>
                        )}
                        <div ref={bottomRef} />
                    </div>

                    {/* Input */}
                    <div className="p-3 border-t border-[var(--color-border)]">
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                sendMessage();
                            }}
                            className="flex gap-2"
                        >
                            <input
                                type="text"
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                placeholder="Ask about renovations..."
                                maxLength={2000}
                                className="flex-1 border border-[var(--color-border)] rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-[var(--color-primary)] outline-none"
                            />
                            <button
                                type="submit"
                                disabled={!input.trim() || loading}
                                className="bg-[var(--color-primary)] text-white p-2 rounded-lg disabled:opacity-50 hover:bg-[var(--color-primary-light)] transition-colors"
                            >
                                <Send className="w-4 h-4" />
                            </button>
                        </form>
                        <p className="text-[10px] text-[var(--color-text-muted)] mt-1 text-center">
                            AI responses are approximate. Professional assessment recommended.
                        </p>
                    </div>
                </div>
            )}
        </>
    );
}
