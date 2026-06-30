'use client';

import { useRef, useEffect, useState } from 'react';
import { Mic, MicOff, Loader2, Sparkles, CheckCircle, ChevronDown, AlertCircle } from 'lucide-react';
import type { TranscriptEntry } from '@/hooks/useTranscription';

interface SummaryResult {
    summary: string;
    key_points: string[];
    action_items: { title: string; description: string; assigned_to?: string }[];
    technical_decisions: { title: string; description: string; rationale?: string }[];
}

interface TranscriptPanelProps {
    entries: TranscriptEntry[];
    liveText: string;
    isListening: boolean;
    isSupported: boolean;
    username: string;
    onGenerateSummary: () => Promise<SummaryResult>;
}

export function TranscriptPanel({
    entries,
    liveText,
    isListening,
    isSupported,
    username,
    onGenerateSummary,
}: TranscriptPanelProps) {
    const bottomRef = useRef<HTMLDivElement>(null);
    const [summary, setSummary] = useState<SummaryResult | null>(null);
    const [isGenerating, setIsGenerating] = useState(false);
    const [error, setError] = useState('');
    const [showSummary, setShowSummary] = useState(false);

    // Scroll to bottom on new entries
    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [entries, liveText]);

    const handleGenerate = async () => {
        if (entries.length === 0) {
            setError('No transcript yet — speak first!');
            return;
        }
        setError('');
        setIsGenerating(true);
        try {
            const result = await onGenerateSummary();
            setSummary(result);
            setShowSummary(true);
        } catch (e: any) {
            setError('Failed to generate summary. Check backend connection.');
        } finally {
            setIsGenerating(false);
        }
    };

    const formatTime = (date: Date) =>
        date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

    return (
        <div className="flex flex-col h-full overflow-hidden">

            {/* Status bar */}
            <div className="flex items-center gap-2 px-4 py-2 border-b border-white/5 shrink-0">
                {isSupported ? (
                    isListening ? (
                        <span className="flex items-center gap-1.5 text-emerald-400 text-xs font-medium">
                            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                            Live — capturing your speech
                        </span>
                    ) : (
                        <span className="flex items-center gap-1.5 text-gray-400 text-xs">
                            <MicOff className="w-3.5 h-3.5" />
                            Transcription paused
                        </span>
                    )
                ) : (
                    <span className="flex items-center gap-1.5 text-amber-400 text-xs">
                        <AlertCircle className="w-3.5 h-3.5" />
                        Speech API not supported in this browser
                    </span>
                )}
            </div>

            {/* Transcript scroll area */}
            <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 min-h-0">
                {entries.length === 0 && !liveText && (
                    <div className="flex flex-col items-center justify-center h-full text-center">
                        <Mic className="w-10 h-10 text-gray-600 mb-3" />
                        <p className="text-gray-500 text-sm">No transcript yet</p>
                        <p className="text-gray-600 text-xs mt-1">Speak into your mic to begin</p>
                    </div>
                )}

                {entries.map((entry) => (
                    <div key={entry.id} className="group">
                        <div className="flex items-baseline gap-2 mb-0.5">
                            <span className={`text-xs font-semibold ${entry.speaker === username ? 'text-emerald-400' : 'text-blue-400'}`}>
                                {entry.speaker === username ? 'You' : entry.speaker}
                            </span>
                            <span className="text-gray-600 text-[10px]">{formatTime(entry.timestamp)}</span>
                        </div>
                        <p className="text-gray-300 text-sm leading-relaxed bg-white/5 rounded-lg px-3 py-2">
                            {entry.text}
                        </p>
                    </div>
                ))}

                {/* Live interim text */}
                {liveText && (
                    <div>
                        <div className="flex items-baseline gap-2 mb-0.5">
                            <span className="text-xs font-semibold text-emerald-400">You</span>
                            <span className="text-emerald-500 text-[10px] animate-pulse">speaking…</span>
                        </div>
                        <p className="text-gray-400 text-sm leading-relaxed bg-emerald-900/10 border border-emerald-800/30 rounded-lg px-3 py-2 italic">
                            {liveText}
                        </p>
                    </div>
                )}

                <div ref={bottomRef} />
            </div>

            {/* Summary section */}
            {summary && showSummary && (
                <div className="border-t border-white/5 shrink-0 max-h-72 overflow-y-auto">
                    <button
                        onClick={() => setShowSummary((v) => !v)}
                        className="flex items-center justify-between w-full px-4 py-2.5 text-left hover:bg-white/5 transition"
                    >
                        <span className="flex items-center gap-2 text-emerald-400 text-sm font-semibold">
                            <Sparkles className="w-4 h-4" />
                            AI Summary
                        </span>
                        <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${showSummary ? 'rotate-180' : ''}`} />
                    </button>

                    <div className="px-4 pb-4 space-y-3">
                        {/* Summary paragraph */}
                        <p className="text-gray-300 text-sm leading-relaxed">{summary.summary}</p>

                        {/* Key points */}
                        {summary.key_points.length > 0 && (
                            <div>
                                <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Key Points</h4>
                                <ul className="space-y-1">
                                    {summary.key_points.map((pt, i) => (
                                        <li key={i} className="flex items-start gap-2 text-sm text-gray-300">
                                            <span className="text-emerald-500 mt-0.5 shrink-0">•</span>
                                            <span>{pt}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        {/* Action items */}
                        {summary.action_items.length > 0 && (
                            <div>
                                <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Action Items</h4>
                                <div className="space-y-1.5">
                                    {summary.action_items.map((item, i) => (
                                        <div key={i} className="bg-blue-900/20 border border-blue-800/30 rounded-lg px-3 py-2">
                                            <p className="text-sm text-blue-300 font-medium">{item.title}</p>
                                            {item.assigned_to && item.assigned_to !== 'Unknown' && (
                                                <p className="text-xs text-gray-400 mt-0.5">→ {item.assigned_to}</p>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Technical decisions */}
                        {summary.technical_decisions.length > 0 && (
                            <div>
                                <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Technical Decisions</h4>
                                <div className="space-y-1.5">
                                    {summary.technical_decisions.map((dec, i) => (
                                        <div key={i} className="bg-purple-900/20 border border-purple-800/30 rounded-lg px-3 py-2">
                                            <p className="text-sm text-purple-300 font-medium">{dec.title}</p>
                                            {dec.rationale && (
                                                <p className="text-xs text-gray-400 mt-0.5">{dec.rationale}</p>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Generate Summary button */}
            <div className="px-4 py-3 border-t border-white/5 shrink-0">
                {error && (
                    <p className="text-red-400 text-xs mb-2 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" />{error}
                    </p>
                )}
                <button
                    onClick={handleGenerate}
                    disabled={isGenerating || entries.length === 0}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700
                               disabled:bg-gray-700 disabled:text-gray-500 disabled:cursor-not-allowed
                               text-white text-sm font-medium rounded-xl transition-all"
                >
                    {isGenerating ? (
                        <><Loader2 className="w-4 h-4 animate-spin" /> Generating…</>
                    ) : summary ? (
                        <><CheckCircle className="w-4 h-4" /> Regenerate Summary</>
                    ) : (
                        <><Sparkles className="w-4 h-4" /> Generate AI Summary</>
                    )}
                </button>
                <p className="text-gray-600 text-[10px] text-center mt-1.5">
                    {entries.length} utterance{entries.length !== 1 ? 's' : ''} captured
                </p>
            </div>
        </div>
    );
}
