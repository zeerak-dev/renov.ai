import Link from "next/link";
import {
    Camera,
    Sparkles,
    FileText,
    Calendar,
    ArrowRight,
    CheckCircle,
} from "lucide-react";

const steps = [
    {
        icon: Camera,
        title: "Upload Photos",
        desc: "Take 2-10 photos of your room from different angles",
    },
    {
        icon: Sparkles,
        title: "AI Analyzes",
        desc: "Our AI creates a detailed renovation plan with estimates",
    },
    {
        icon: FileText,
        title: "Get Your Report",
        desc: "Review plan, scope, materials, costs, and download PDF",
    },
    {
        icon: Calendar,
        title: "Book Consultation",
        desc: "Connect with renovation professionals in your area",
    },
];

const features = [
    "AI-powered renovation plans in minutes",
    "Itemized cost estimate ranges",
    "Materials & scope of work breakdown",
    "Project timeline with phases",
    "Downloadable PDF reports",
    "Free consultation booking",
];

export default function HomePage() {
    return (
        <>
            {/* Hero */}
            <section className="bg-gradient-to-br from-[var(--color-primary)] to-[#2d4a7a] text-white">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28">
                    <div className="max-w-3xl">
                        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight mb-6">
                            AI-Powered Renovation Plans{" "}
                            <span className="text-[var(--color-accent)]">in Minutes</span>
                        </h1>
                        <p className="text-lg sm:text-xl text-blue-100 mb-8 leading-relaxed">
                            Upload photos of your room, enter your details, and get a
                            comprehensive renovation plan with cost estimates, materials list,
                            and project timeline — powered by AI.
                        </p>
                        <div className="flex flex-col sm:flex-row gap-4">
                            <Link
                                href="/quote"
                                className="inline-flex items-center justify-center gap-2 bg-[var(--color-accent)] hover:bg-[var(--color-accent-light)] text-white font-semibold px-8 py-4 rounded-lg text-lg transition-colors"
                            >
                                Get AI Quote <ArrowRight className="w-5 h-5" />
                            </Link>
                            <Link
                                href="/services"
                                className="inline-flex items-center justify-center gap-2 border-2 border-white/30 hover:border-white/60 text-white font-semibold px-8 py-4 rounded-lg text-lg transition-colors"
                            >
                                Learn More
                            </Link>
                        </div>
                    </div>
                </div>
            </section>

            {/* How It Works */}
            <section className="py-20 bg-white">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center mb-16">
                        <h2 className="text-3xl sm:text-4xl font-bold text-[var(--color-primary)] mb-4">
                            How It Works
                        </h2>
                        <p className="text-lg text-[var(--color-text-muted)] max-w-2xl mx-auto">
                            Get your AI renovation plan in 4 simple steps
                        </p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
                        {steps.map((step, i) => (
                            <div
                                key={i}
                                className="text-center p-6 rounded-xl border border-[var(--color-border)] hover:shadow-lg transition-shadow"
                            >
                                <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <step.icon className="w-8 h-8 text-[var(--color-primary)]" />
                                </div>
                                <div className="text-sm font-semibold text-[var(--color-accent)] mb-2">
                                    Step {i + 1}
                                </div>
                                <h3 className="text-lg font-bold mb-2">{step.title}</h3>
                                <p className="text-[var(--color-text-muted)] text-sm">
                                    {step.desc}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Features */}
            <section className="py-20 bg-[var(--color-bg)]">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="grid lg:grid-cols-2 gap-12 items-center">
                        <div>
                            <h2 className="text-3xl sm:text-4xl font-bold text-[var(--color-primary)] mb-6">
                                Everything You Need to Plan Your Renovation
                            </h2>
                            <p className="text-lg text-[var(--color-text-muted)] mb-8">
                                Our AI analyzes your space and generates a comprehensive
                                renovation report — no contractor visits needed for initial
                                planning.
                            </p>
                            <ul className="space-y-4">
                                {features.map((f, i) => (
                                    <li key={i} className="flex items-start gap-3">
                                        <CheckCircle className="w-6 h-6 text-[var(--color-success)] flex-shrink-0 mt-0.5" />
                                        <span className="text-lg">{f}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                        <div className="bg-white rounded-2xl shadow-xl p-8 border border-[var(--color-border)]">
                            <div className="aspect-[4/3] bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg flex items-center justify-center">
                                <div className="text-center">
                                    <Sparkles className="w-16 h-16 text-[var(--color-primary)] mx-auto mb-4" />
                                    <p className="text-[var(--color-primary)] font-semibold text-lg">
                                        AI Report Preview
                                    </p>
                                    <p className="text-[var(--color-text-muted)] text-sm mt-2">
                                        Plan • Scope • Estimate • Timeline
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* CTA */}
            <section className="py-20 bg-[var(--color-primary)] text-white">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
                    <h2 className="text-3xl sm:text-4xl font-bold mb-6">
                        Ready to Plan Your Renovation?
                    </h2>
                    <p className="text-xl text-blue-100 mb-8">
                        Get your AI-powered renovation plan with detailed cost estimates in
                        minutes.
                    </p>
                    <Link
                        href="/quote"
                        className="inline-flex items-center gap-2 bg-[var(--color-accent)] hover:bg-[var(--color-accent-light)] text-white font-semibold px-10 py-4 rounded-lg text-lg transition-colors"
                    >
                        Start Free AI Quote <ArrowRight className="w-5 h-5" />
                    </Link>
                </div>
            </section>
        </>
    );
}
