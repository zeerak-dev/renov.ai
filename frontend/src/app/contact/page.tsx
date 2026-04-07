import { Mail, Phone, MapPin } from "lucide-react";
import Link from "next/link";

export default function ContactPage() {
    const calendlyUrl =
        process.env.NEXT_PUBLIC_CALENDLY_URL || "https://calendly.com";

    return (
        <div className="py-16">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="text-center mb-16">
                    <h1 className="text-4xl font-bold text-[var(--color-primary)] mb-4">
                        Contact Us
                    </h1>
                    <p className="text-lg text-[var(--color-text-muted)] max-w-2xl mx-auto">
                        Have questions? Want to discuss your renovation project? We&apos;re
                        here to help.
                    </p>
                </div>

                <div className="grid md:grid-cols-2 gap-12 max-w-5xl mx-auto">
                    <div>
                        <h2 className="text-2xl font-bold text-[var(--color-primary)] mb-6">
                            Get in Touch
                        </h2>
                        <div className="space-y-6">
                            <div className="flex items-start gap-4">
                                <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center flex-shrink-0">
                                    <Mail className="w-5 h-5 text-[var(--color-primary)]" />
                                </div>
                                <div>
                                    <h3 className="font-semibold">Email</h3>
                                    <p className="text-[var(--color-text-muted)]">
                                        hello@renovai.com
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-start gap-4">
                                <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center flex-shrink-0">
                                    <Phone className="w-5 h-5 text-[var(--color-primary)]" />
                                </div>
                                <div>
                                    <h3 className="font-semibold">Phone</h3>
                                    <p className="text-[var(--color-text-muted)]">
                                        (555) 123-4567
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-start gap-4">
                                <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center flex-shrink-0">
                                    <MapPin className="w-5 h-5 text-[var(--color-primary)]" />
                                </div>
                                <div>
                                    <h3 className="font-semibold">Location</h3>
                                    <p className="text-[var(--color-text-muted)]">
                                        Serving all major US cities
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="mt-10">
                            <h3 className="text-lg font-bold mb-3">
                                Prefer a scheduled call?
                            </h3>
                            <a
                                href={calendlyUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-2 bg-[var(--color-accent)] hover:bg-[var(--color-accent-light)] text-white font-semibold px-6 py-3 rounded-lg transition-colors"
                            >
                                Book a Consultation
                            </a>
                        </div>
                    </div>

                    <div className="bg-white p-8 rounded-xl border border-[var(--color-border)]">
                        <h2 className="text-2xl font-bold text-[var(--color-primary)] mb-6">
                            Quick Start
                        </h2>
                        <p className="text-[var(--color-text-muted)] mb-6">
                            The fastest way to get renovation insights is to use our AI Quote
                            tool. It&apos;s free and takes just a few minutes.
                        </p>
                        <Link
                            href="/quote"
                            className="block text-center bg-[var(--color-primary)] hover:bg-[var(--color-primary-light)] text-white font-semibold px-6 py-4 rounded-lg transition-colors"
                        >
                            Get Your Free AI Quote →
                        </Link>
                        <p className="text-xs text-[var(--color-text-muted)] mt-4 text-center">
                            No signup required. Upload photos and get instant results.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
