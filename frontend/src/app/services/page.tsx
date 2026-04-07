import Link from "next/link";
import { ArrowRight, Home, Bath, BedDouble, Sofa, Briefcase } from "lucide-react";

const services = [
    {
        icon: Home,
        title: "Kitchen Renovation",
        desc: "Complete kitchen remodels — cabinets, countertops, appliances, flooring, lighting, and layout optimization.",
        price: "From $5,000",
    },
    {
        icon: Bath,
        title: "Bathroom Remodel",
        desc: "Full bathroom renovations — fixtures, tiling, vanities, shower/tub, plumbing updates, and accessibility.",
        price: "From $4,000",
    },
    {
        icon: BedDouble,
        title: "Bedroom Makeover",
        desc: "Bedroom transformations — flooring, paint, closets, lighting, and layout redesign.",
        price: "From $3,000",
    },
    {
        icon: Sofa,
        title: "Living Room Transformation",
        desc: "Living room updates — flooring, built-ins, fireplace, paint, lighting, and open-plan conversions.",
        price: "From $4,000",
    },
    {
        icon: Briefcase,
        title: "Home Office Setup",
        desc: "Productive workspace design — built-in desks, shelving, lighting, electrical, and sound insulation.",
        price: "From $2,500",
    },
];

export default function ServicesPage() {
    return (
        <div className="py-16">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="text-center mb-16">
                    <h1 className="text-4xl font-bold text-[var(--color-primary)] mb-4">
                        Our Services
                    </h1>
                    <p className="text-lg text-[var(--color-text-muted)] max-w-2xl mx-auto">
                        We provide AI-powered renovation planning for every room in your
                        home. Get detailed plans, cost estimates, and professional guidance.
                    </p>
                </div>

                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {services.map((svc, i) => (
                        <div
                            key={i}
                            className="bg-white rounded-xl border border-[var(--color-border)] p-6 hover:shadow-lg transition-shadow"
                        >
                            <div className="w-12 h-12 bg-blue-50 rounded-lg flex items-center justify-center mb-4">
                                <svc.icon className="w-6 h-6 text-[var(--color-primary)]" />
                            </div>
                            <h3 className="text-xl font-bold mb-2">{svc.title}</h3>
                            <p className="text-[var(--color-text-muted)] mb-4">{svc.desc}</p>
                            <p className="text-[var(--color-primary)] font-semibold mb-4">
                                {svc.price}
                            </p>
                            <Link
                                href="/quote"
                                className="inline-flex items-center gap-1 text-[var(--color-accent)] font-semibold hover:underline"
                            >
                                Get AI Quote <ArrowRight className="w-4 h-4" />
                            </Link>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
