'use client';

import { Editor } from '@monaco-editor/react';
import { useState } from 'react';
import { Code, Copy, Maximize2, Minimize2 } from 'lucide-react';

interface CodeEditorProps {
    content: string;
    language: string;
    onChange?: (value: string | undefined) => void;
    onLanguageChange?: (language: string) => void;
    isFullscreen?: boolean;
    onToggleFullscreen?: () => void;
}

const LANGUAGES = [
    { value: 'javascript', label: 'JavaScript' },
    { value: 'typescript', label: 'TypeScript' },
    { value: 'python', label: 'Python' },
    { value: 'java', label: 'Java' },
    { value: 'cpp', label: 'C++' },
    { value: 'go', label: 'Go' },
    { value: 'rust', label: 'Rust' },
    { value: 'html', label: 'HTML' },
    { value: 'css', label: 'CSS' },
    { value: 'json', label: 'JSON' },
    { value: 'markdown', label: 'Markdown' },
];

export function CodeEditor({
    content,
    language,
    onChange,
    onLanguageChange,
    isFullscreen = false,
    onToggleFullscreen,
}: CodeEditorProps) {
    const [copied, setCopied] = useState(false);

    const handleCopy = () => {
        navigator.clipboard.writeText(content);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className="flex flex-col h-full bg-gray-900">
            {/* Toolbar */}
            <div className="flex items-center justify-between px-4 py-2 bg-gray-800 border-b border-gray-700">
                <div className="flex items-center gap-3">
                    <Code className="w-5 h-5 text-emerald-400" />
                    <select
                        value={language}
                        onChange={(e) => onLanguageChange?.(e.target.value)}
                        className="px-3 py-1 bg-gray-700 text-white rounded border border-gray-600 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
                    >
                        {LANGUAGES.map((lang) => (
                            <option key={lang.value} value={lang.value}>
                                {lang.label}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        onClick={handleCopy}
                        className="p-2 hover:bg-gray-700 rounded transition text-gray-300 hover:text-white"
                        title="Copy code"
                    >
                        <Copy className="w-4 h-4" />
                    </button>
                    {onToggleFullscreen && (
                        <button
                            onClick={onToggleFullscreen}
                            className="p-2 hover:bg-gray-700 rounded transition text-gray-300 hover:text-white"
                            title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
                        >
                            {isFullscreen ? (
                                <Minimize2 className="w-4 h-4" />
                            ) : (
                                <Maximize2 className="w-4 h-4" />
                            )}
                        </button>
                    )}
                </div>
            </div>

            {/* Copy notification */}
            {copied && (
                <div className="absolute top-16 right-4 bg-emerald-600 text-white px-4 py-2 rounded shadow-lg z-10">
                    Code copied!
                </div>
            )}

            {/* Editor */}
            <div className="flex-1">
                <Editor
                    height="100%"
                    language={language}
                    value={content}
                    onChange={onChange}
                    theme="vs-dark"
                    options={{
                        minimap: { enabled: false },
                        fontSize: 14,
                        lineNumbers: 'on',
                        roundedSelection: true,
                        scrollBeyondLastLine: false,
                        automaticLayout: true,
                        tabSize: 2,
                        wordWrap: 'on',
                    }}
                />
            </div>
        </div>
    );
}
