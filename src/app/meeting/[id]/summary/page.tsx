'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Loader2, Sparkles, CheckCircle, AlertCircle, ArrowLeft, Clock, Users, FileText } from 'lucide-react';
import Link from 'next/link';

interface SummaryData {
    summary_text: string;
    key_points: string[];
    generated_at: string;
}

interface ActionItem {
    id: string;
    title: string;
    description: string;
    status: string;
}

interface TechnicalDecision {
    id: string;
    title: string;
    description: string;
    rationale: string;
}

interface MeetingData {
    title: string;
    ended_at: string;
}

export default function MeetingSummaryPage() {
    const params = useParams();
    const router = useRouter();
    const meetingId = params.id as string;

    const [meeting, setMeeting] = useState<MeetingData | null>(null);
    const [summary, setSummary] = useState<SummaryData | null>(null);
    const [actionItems, setActionItems] = useState<ActionItem[]>([]);
    const [decisions, setDecisions] = useState<TechnicalDecision[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');

    const apiBase = process.env.NEXT_PUBLIC_API_URL;

    useEffect(() => {
        const fetchAll = async () => {
            try {
                const [meetingRes, summaryRes, actionsRes, decisionsRes] = await Promise.all([
                    fetch(`${apiBase}/api/meetings/${meetingId}/`),
                    fetch(`${apiBase}/api/meetings/${meetingId}/summary/`),
                    fetch(`${apiBase}/api/meetings/${meetingId}/action-items/`),
                    fetch(`${apiBase}/api/meetings/${meetingId}/technical-decisions/`),
                ]);

                if (meetingRes.ok) setMeeting(await meetingRes.json());
                if (summaryRes.ok) setSummary(await summaryRes.json());
                if (actionsRes.ok) setActionItems(await actionsRes.json());
                if (decisionsRes.ok) setDecisions(await decisionsRes.json());
            } catch (e) {
                setError('Could not load meeting data. The backend may be offline.');
            } finally {
                setIsLoading(false);
            }
        };
        fetchAll();
    }, [meetingId, apiBase]);

    if (isLoading) {
        return (
            <div className="min-h-screen bg-gray-900 flex items-center justify-center">
                <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
            </div>
        );
    }

    const formattedDate = meeting?.ended_at
        ? new Date(meeting.ended_at).toLocaleString()
        : 'Unknown';

    return (
        <div className="min-h-screen bg-gray-900 text-white">
            {/* Header */}
            <div className="border-b border-white/5 px-6 py-4 flex items-center gap-4">
                <Link href="/" className="text-gray-400 hover:text-white transition">
                    <ArrowLeft className="w-5 h-5" />
                </Link>
                <div>
                    <h1 className="text-lg font-semibold">{meeting?.title || 'Meeting'} — Summary</h1>
                    <p className="text-gray-400 text-xs flex items-center gap-1 mt-0.5">
                        <Clock className="w-3 h-3" /> Ended {formattedDate}
                    </p>
                </div>
            </div>

            <div className="max-w-3xl mx-auto px-6 py-8 space-y-8">

                {error && (
                    <div className="flex items-center gap-2 p-4 bg-red-900/20 border border-red-800/30 rounded-xl text-red-400 text-sm">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        {error}
                    </div>
                )}

                {/* Summary */}
                {summary ? (
                    <section>
                        <div className="flex items-center gap-2 mb-4">
                            <Sparkles className="w-5 h-5 text-emerald-400" />
                            <h2 className="text-base font-semibold text-emerald-400">AI Meeting Summary</h2>
                        </div>
                        <div className="bg-gray-800/60 border border-white/5 rounded-2xl p-5 space-y-5">
                            <p className="text-gray-300 leading-relaxed">{summary.summary_text}</p>

                            {summary.key_points?.length > 0 && (
                                <div>
                                    <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Key Points</h3>
                                    <ul className="space-y-2">
                                        {summary.key_points.map((pt, i) => (
                                            <li key={i} className="flex items-start gap-2 text-sm text-gray-300">
                                                <span className="text-emerald-500 mt-0.5 shrink-0">•</span>
                                                <span>{pt}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}

                            <p className="text-gray-600 text-xs">
                                Generated at {new Date(summary.generated_at).toLocaleString()}
                            </p>
                        </div>
                    </section>
                ) : (
                    <div className="bg-gray-800/40 border border-white/5 rounded-2xl p-8 text-center">
                        <FileText className="w-10 h-10 text-gray-600 mx-auto mb-3" />
                        <p className="text-gray-400 text-sm">No AI summary generated yet.</p>
                        <p className="text-gray-600 text-xs mt-1">
                            Open the Transcript panel during a meeting and click "Generate AI Summary".
                        </p>
                    </div>
                )}

                {/* Action Items */}
                {actionItems.length > 0 && (
                    <section>
                        <h2 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
                            <CheckCircle className="w-5 h-5 text-blue-400" />
                            Action Items
                            <span className="px-2 py-0.5 bg-blue-900/30 text-blue-400 text-xs rounded-full">{actionItems.length}</span>
                        </h2>
                        <div className="space-y-2">
                            {actionItems.map((item) => (
                                <div key={item.id} className="flex items-start gap-3 bg-gray-800/60 border border-white/5 rounded-xl px-4 py-3">
                                    <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${item.status === 'completed' ? 'bg-emerald-400' :
                                            item.status === 'in_progress' ? 'bg-amber-400' : 'bg-gray-500'
                                        }`} />
                                    <div>
                                        <p className="text-sm text-white font-medium">{item.title}</p>
                                        {item.description && (
                                            <p className="text-xs text-gray-400 mt-0.5">{item.description}</p>
                                        )}
                                    </div>
                                    <span className={`ml-auto text-[10px] px-2 py-0.5 rounded-full shrink-0 ${item.status === 'completed' ? 'bg-emerald-900/40 text-emerald-400' :
                                            item.status === 'in_progress' ? 'bg-amber-900/40 text-amber-400' :
                                                'bg-gray-700 text-gray-400'
                                        }`}>
                                        {item.status}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </section>
                )}

                {/* Technical Decisions */}
                {decisions.length > 0 && (
                    <section>
                        <h2 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
                            <Sparkles className="w-5 h-5 text-purple-400" />
                            Technical Decisions
                            <span className="px-2 py-0.5 bg-purple-900/30 text-purple-400 text-xs rounded-full">{decisions.length}</span>
                        </h2>
                        <div className="space-y-3">
                            {decisions.map((dec) => (
                                <div key={dec.id} className="bg-gray-800/60 border border-white/5 rounded-xl px-4 py-3 space-y-1">
                                    <p className="text-sm text-purple-300 font-medium">{dec.title}</p>
                                    <p className="text-xs text-gray-300">{dec.description}</p>
                                    {dec.rationale && (
                                        <p className="text-xs text-gray-500 italic">Rationale: {dec.rationale}</p>
                                    )}
                                </div>
                            ))}
                        </div>
                    </section>
                )}

                {/* Back to home */}
                <div className="pt-4 border-t border-white/5">
                    <Link
                        href="/"
                        className="inline-flex items-center gap-2 px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 hover:text-white text-sm rounded-xl transition"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        Back to Home
                    </Link>
                </div>
            </div>
        </div>
    );
}
