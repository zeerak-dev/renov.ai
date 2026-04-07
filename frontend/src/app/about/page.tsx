import { Award, Users, Lightbulb, Shield } from "lucide-react";

const values = [
    {
        icon: Lightbulb,
        title: "Innovation",
        desc: "We leverage cutting-edge AI to make renovation planning accessible and efficient.",
    },
    {
        icon: Shield,
        title: "Transparency",
        desc: "Clear cost ranges, assumptions, and limitations — no hidden surprises.",
    },
    {
        icon: Users,
        title: "Customer First",
        desc: "Every feature is designed around the homeowner's journey from idea to action.",
    },
    {
        icon: Award,
        title: "Quality",
        desc: "Our AI is trained on real renovation data to provide accurate, actionable plans.",
    },
];

export default function AboutPage() {
    return (
        <div className="py-16">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="max-w-3xl mx-auto text-center mb-16">
                    <h1 className="text-4xl font-bold text-[var(--color-primary)] mb-4">
                        About RenovAI
                    </h1>
                    <p className="text-lg text-[var(--color-text-muted)] leading-relaxed">
                        RenovAI was founded to bridge the gap between renovation ideas and
                        action. We use artificial intelligence to help homeowners understand
                        the scope, cost, and timeline of their renovation projects — before
                        committing to a contractor.
                    </p>
                </div>

                <div className="grid md:grid-cols-2 gap-8 mb-16">
                    <div className="bg-white p-8 rounded-xl border border-[var(--color-border)]">
                        <h2 className="text-2xl font-bold text-[var(--color-primary)] mb-4">
                            Our Mission
                        </h2>
                        <p className="text-[var(--color-text-muted)] leading-relaxed">
                            To empower homeowners with AI-driven insights that make renovation
                            planning transparent, accessible, and stress-free. We believe
                            everyone deserves to understand what their renovation will cost
                            before they start.
                        </p>
                    </div>
                    <div className="bg-white p-8 rounded-xl border border-[var(--color-border)]">
                        <h2 className="text-2xl font-bold text-[var(--color-primary)] mb-4">
                            How We&apos;re Different
                        </h2>
                        <p className="text-[var(--color-text-muted)] leading-relaxed">
                            Unlike traditional estimates that require multiple contractor
                            visits, RenovAI gives you an instant AI-generated renovation plan
                            complete with cost ranges, materials, and timelines — all from
                            your photos. Professional site visits are recommended for final
                            pricing.
                        </p>
                    </div>
                </div>

                <div className="text-center mb-12">
                    <h2 className="text-3xl font-bold text-[var(--color-primary)] mb-4">
                        Our Values
                    </h2>
                </div>
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    {values.map((v, i) => (
                        <div key={i} className="text-center p-6">
                            <div className="w-14 h-14 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-4">
                                <v.icon className="w-7 h-7 text-[var(--color-primary)]" />
                            </div>
                            <h3 className="text-lg font-bold mb-2">{v.title}</h3>
                            <p className="text-sm text-[var(--color-text-muted)]">{v.desc}</p>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
