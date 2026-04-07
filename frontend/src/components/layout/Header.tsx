"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, X, Sparkles } from "lucide-react";

const navLinks = [
    { href: "/", label: "Home" },
    { href: "/services", label: "Services" },
    { href: "/pricing", label: "Pricing" },
    { href: "/portfolio", label: "Portfolio" },
    { href: "/about", label: "About" },
    { href: "/contact", label: "Contact" },
];

export function Header() {
    const [open, setOpen] = useState(false);

    return (
        <header className="bg-white border-b border-[var(--color-border)] sticky top-0 z-50">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between h-16">
                    {/* Logo */}
                    <Link href="/" className="flex items-center gap-2">
                        <Sparkles className="w-7 h-7 text-[var(--color-accent)]" />
                        <span className="text-xl font-bold text-[var(--color-primary)]">
                            RenovAI
                        </span>
                    </Link>

                    {/* Desktop nav */}
                    <nav className="hidden md:flex items-center gap-6">
                        {navLinks.map((link) => (
                            <Link
                                key={link.href}
                                href={link.href}
                                className="text-sm font-medium text-[var(--color-text-muted)] hover:text-[var(--color-primary)] transition-colors"
                            >
                                {link.label}
                            </Link>
                        ))}
                        <Link
                            href="/quote"
                            className="bg-[var(--color-accent)] hover:bg-[var(--color-accent-light)] text-white font-semibold px-5 py-2 rounded-lg text-sm transition-colors"
                        >
                            Get AI Quote
                        </Link>
                    </nav>

                    {/* Mobile menu button */}
                    <button
                        onClick={() => setOpen(!open)}
                        className="md:hidden p-2 text-[var(--color-text)]"
                        aria-label="Toggle menu"
                    >
                        {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
                    </button>
                </div>

                {/* Mobile nav */}
                {open && (
                    <nav className="md:hidden pb-4 space-y-2">
                        {navLinks.map((link) => (
                            <Link
                                key={link.href}
                                href={link.href}
                                onClick={() => setOpen(false)}
                                className="block px-3 py-2 text-[var(--color-text)] hover:bg-gray-50 rounded-lg"
                            >
                                {link.label}
                            </Link>
                        ))}
                        <Link
                            href="/quote"
                            onClick={() => setOpen(false)}
                            className="block text-center bg-[var(--color-accent)] text-white font-semibold px-5 py-2.5 rounded-lg"
                        >
                            Get AI Quote
                        </Link>
                    </nav>
                )}
            </div>
        </header>
    );
}
