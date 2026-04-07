"use client";

import { QuoteFormData } from "@/app/quote/page";
import { Upload, X, Image as ImageIcon } from "lucide-react";
import { useRef, useState } from "react";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const MAX_FILES = 10;
const MIN_FILES = 2;

interface Props {
    data: QuoteFormData;
    onChange: (u: Partial<QuoteFormData>) => void;
    onNext: () => void;
    onBack: () => void;
}

export function StepUpload({ data, onChange, onNext, onBack }: Props) {
    const inputRef = useRef<HTMLInputElement>(null);
    const [dragOver, setDragOver] = useState(false);
    const [error, setError] = useState("");

    const addFiles = (newFiles: FileList | File[]) => {
        setError("");
        const arr = Array.from(newFiles);
        const current = data.files;

        if (current.length + arr.length > MAX_FILES) {
            setError(`Maximum ${MAX_FILES} files allowed.`);
            return;
        }

        const valid: File[] = [];
        for (const f of arr) {
            if (!ALLOWED_TYPES.includes(f.type)) {
                setError(`${f.name}: Only JPG, PNG, and WebP files are allowed.`);
                return;
            }
            if (f.size > MAX_FILE_SIZE) {
                setError(`${f.name}: File too large (max 10MB each).`);
                return;
            }
            valid.push(f);
        }

        onChange({ files: [...current, ...valid] });
    };

    const removeFile = (index: number) => {
        const updated = [...data.files];
        updated.splice(index, 1);
        onChange({ files: updated });
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        setDragOver(false);
        addFiles(e.dataTransfer.files);
    };

    return (
        <div>
            <h2 className="text-2xl font-bold text-[var(--color-primary)] mb-2">
                Upload Room Photos
            </h2>
            <p className="text-[var(--color-text-muted)] mb-6">
                Upload {MIN_FILES}–{MAX_FILES} photos of your room from different
                angles. JPG, PNG, or WebP. Max 10MB each.
            </p>

            {/* Drop zone */}
            <div
                onDragOver={(e) => {
                    e.preventDefault();
                    setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                onClick={() => inputRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors ${dragOver
                        ? "border-[var(--color-primary)] bg-blue-50"
                        : "border-[var(--color-border)] hover:border-gray-400"
                    }`}
            >
                <Upload className="w-10 h-10 text-gray-400 mx-auto mb-3" />
                <p className="font-semibold mb-1">
                    Drag & drop photos here, or click to browse
                </p>
                <p className="text-sm text-[var(--color-text-muted)]">
                    {data.files.length} of {MAX_FILES} files selected
                </p>
                <input
                    ref={inputRef}
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => e.target.files && addFiles(e.target.files)}
                />
            </div>

            {error && (
                <p className="text-red-600 text-sm mt-3">{error}</p>
            )}

            {/* Preview */}
            {data.files.length > 0 && (
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-3 mt-6">
                    {data.files.map((file, i) => (
                        <div key={i} className="relative group">
                            <div className="aspect-square rounded-lg overflow-hidden bg-gray-100 border border-[var(--color-border)]">
                                <img
                                    src={URL.createObjectURL(file)}
                                    alt={file.name}
                                    className="w-full h-full object-cover"
                                />
                            </div>
                            <button
                                onClick={() => removeFile(i)}
                                className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                                <X className="w-3 h-3" />
                            </button>
                            <p className="text-xs text-[var(--color-text-muted)] mt-1 truncate">
                                {file.name}
                            </p>
                        </div>
                    ))}
                </div>
            )}

            <div className="mt-8 flex justify-between">
                <button
                    onClick={onBack}
                    className="text-[var(--color-text-muted)] font-semibold px-6 py-3 hover:text-[var(--color-text)] transition-colors"
                >
                    ← Back
                </button>
                <button
                    onClick={onNext}
                    disabled={data.files.length < MIN_FILES}
                    className="bg-[var(--color-primary)] text-white font-semibold px-8 py-3 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-[var(--color-primary-light)] transition-colors"
                >
                    Next →
                </button>
            </div>
        </div>
    );
}
