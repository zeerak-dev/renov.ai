import Link from "next/link";
import { Sparkles } from "lucide-react";

export function Footer() {
    return (
        <footer className="bg-[var(--color-primary)] text-white py-12">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
                    <div>
                        <div className="flex items-center gap-2 mb-4">
                            <Sparkles className="w-6 h-6 text-[var(--color-accent)]" />
                            <span className="text-lg font-bold">RenovAI</span>
                        </div>
                        <p className="text-blue-200 text-sm leading-relaxed">
                            AI-powered renovation planning. Get instant plans, estimates, and
                            timelines for your next project.
                        </p>
                    </div>

                    <div>
                        <h4 className="font-semibold mb-4">Product</h4>
                        <ul className="space-y-2 text-sm text-blue-200">
                            <li>
                                <Link href="/quote" className="hover:text-white">
                                    AI Quote
                                </Link>
                            </li>
                            <li>
                                <Link href="/services" className="hover:text-white">
                                    Services
                                </Link>
                            </li>
                            <li>
                                <Link href="/pricing" className="hover:text-white">
                                    Pricing
                                </Link>
                            </li>
                            <li>
                                <Link href="/portfolio" className="hover:text-white">
                                    Portfolio
                                </Link>
                            </li>
                        </ul>
                    </div>

                    <div>
                        <h4 className="font-semibold mb-4">Company</h4>
                        <ul className="space-y-2 text-sm text-blue-200">
                            <li>
                                <Link href="/about" className="hover:text-white">
                                    About
                                </Link>
                            </li>
                            <li>
                                <Link href="/contact" className="hover:text-white">
                                    Contact
                                </Link>
                            </li>
                        </ul>
                    </div>

                    <div>
                        <h4 className="font-semibold mb-4">Legal</h4>
                        <ul className="space-y-2 text-sm text-blue-200">
                            <li>
                                <span className="cursor-default">Privacy Policy</span>
                            </li>
                            <li>
                                <span className="cursor-default">Terms of Service</span>
                            </li>
                        </ul>
                    </div>
                </div>

                <div className="border-t border-blue-800 mt-10 pt-6 text-center text-sm text-blue-300">
                    © {new Date().getFullYear()} RenovAI. All rights reserved. AI
                    estimates are approximate — professional assessment recommended.
                </div>
            </div>
        </footer>
    );
}
