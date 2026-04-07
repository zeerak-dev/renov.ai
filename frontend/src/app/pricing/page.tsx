import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";

const tiers = [
    {
        name: "Economy",
        range: "$5,000 – $15,000",
        desc: "Essential renovations with quality materials at value pricing.",
        features: [
            "AI renovation plan",
            "Scope of work",
            "Materials list",
            "Cost estimate range",
            "PDF report",
            "Email support",
        ],
        popular: false,
    },
    {
        name: "Standard",
        range: "$15,000 – $40,000",
        desc: "Full-featured renovation with mid-range finishes and modern design.",
        features: [
            "Everything in Economy",
            "Detailed timeline",
            "Priority consultation",
            "Style recommendations",
            "Contractor matching",
            "Phone support",
        ],
        popular: true,
    },
    {
        name: "Premium",
        range: "$40,000 – $80,000",
        desc: "High-end renovation with premium materials and custom details.",
        features: [
            "Everything in Standard",
            "Custom design concepts",
            "Premium material sourcing",
            "Project management tips",
            "3D visualization notes",
            "Dedicated support",
        ],
        popular: false,
    },
    {
        name: "Luxury",
        range: "$80,000+",
        desc: "Bespoke renovation with the finest materials and full customization.",
        features: [
            "Everything in Premium",
            "Bespoke design direction",
            "Luxury material curation",
            "Full project coordination",
            "VIP consultation",
            "White-glove service",
        ],
        popular: false,
    },
];

export default function PricingPage() {
    return (
        <div className="py-16">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="text-center mb-16">
                    <h1 className="text-4xl font-bold text-[var(--color-primary)] mb-4">
                        Pricing & Budget Ranges
                    </h1>
                    <p className="text-lg text-[var(--color-text-muted)] max-w-2xl mx-auto">
                        Our AI generates estimates based on your budget range, room
                        condition, and city. All estimates are ranges — a site visit is
                        recommended for final pricing.
                    </p>
                </div>

                <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {tiers.map((tier, i) => (
                        <div
                            key={i}
                            className={`bg-white rounded-xl border-2 p-6 relative ${tier.popular
                                    ? "border-[var(--color-accent)] shadow-lg"
                                    : "border-[var(--color-border)]"
                                }`}
                        >
                            {tier.popular && (
                                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-[var(--color-accent)] text-white text-xs font-bold px-3 py-1 rounded-full">
                                    MOST POPULAR
                                </div>
                            )}
                            <h3 className="text-xl font-bold mb-1">{tier.name}</h3>
                            <p className="text-2xl font-bold text-[var(--color-primary)] mb-2">
                                {tier.range}
                            </p>
                            <p className="text-sm text-[var(--color-text-muted)] mb-6">
                                {tier.desc}
                            </p>
                            <ul className="space-y-2 mb-6">
                                {tier.features.map((f, j) => (
                                    <li
                                        key={j}
                                        className="flex items-start gap-2 text-sm"
                                    >
                                        <Check className="w-4 h-4 text-[var(--color-success)] flex-shrink-0 mt-0.5" />
                                        {f}
                                    </li>
                                ))}
                            </ul>
                            <Link
                                href="/quote"
                                className={`block text-center py-3 rounded-lg font-semibold transition-colors ${tier.popular
                                        ? "bg-[var(--color-accent)] text-white hover:bg-[var(--color-accent-light)]"
                                        : "bg-[var(--color-primary)] text-white hover:bg-[var(--color-primary-light)]"
                                    }`}
                            >
                                Get AI Quote
                            </Link>
                        </div>
                    ))}
                </div>

                <p className="text-center text-sm text-[var(--color-text-muted)] mt-8">
                    * All prices are estimated ranges per room. Actual costs depend on
                    scope, materials, and local labor rates. A professional site visit is
                    recommended.
                </p>
            </div>
        </div>
    );
}
