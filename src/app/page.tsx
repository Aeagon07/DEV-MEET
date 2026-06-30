'use client';

import Link from "next/link";
import { useRouter } from "next/navigation";
import { UserButton, useUser } from '@clerk/nextjs';
import { useState, useEffect } from "react";
import { motion, AnimatePresence, type Variants } from "framer-motion";
import {
    Video, Code, Brain, Sparkles, Users, MessageSquare,
    FileText, Zap, Lock, Shield, Globe, Twitter, Linkedin,
    Github, Youtube, ChevronRight, Play, LogIn
} from "lucide-react";

// ── Animation helpers ─────────────────────────────────────────────────────────

const fadeUp: Variants = {
    hidden: { opacity: 0, y: 40 },
    show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: 'easeOut' as const } },
};

const stagger: Variants = {
    hidden: {},
    show: { transition: { staggerChildren: 0.12 } },
};

const fadeIn: Variants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' as const } },
};

const scaleIn: Variants = {
    hidden: { opacity: 0, scale: 0.92 },
    show: { opacity: 1, scale: 1, transition: { duration: 0.5, ease: 'easeOut' as const } },
};

// ── Component ─────────────────────────────────────────────────────────────────

const animatedWords = ["Meet", "Code", "Collaborate"];

export default function Home() {
    const router = useRouter();
    const { isSignedIn, user } = useUser();
    const [meetingTitle, setMeetingTitle] = useState('');
    const [meetingPassword, setMeetingPassword] = useState('');
    const [joinId, setJoinId] = useState('');
    const [joinPassword, setJoinPassword] = useState('');
    const [isCreating, setIsCreating] = useState(false);
    const [isJoining, setIsJoining] = useState(false);
    const [joinError, setJoinError] = useState('');
    const [wordIndex, setWordIndex] = useState(0);

    useEffect(() => {
        const interval = setInterval(() => {
            setWordIndex((prev) => (prev + 1) % animatedWords.length);
        }, 2000);
        return () => clearInterval(interval);
    }, []);

    const createMeeting = async () => {
        setIsCreating(true);
        try {
            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/meetings/`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    title: meetingTitle || 'Quick Meeting',
                    description: '',
                    password: meetingPassword || undefined,
                }),
            });
            if (response.ok) {
                const meeting = await response.json();
                if (meetingPassword) sessionStorage.setItem(`pwd_${meeting.id}`, meetingPassword);
                router.push(`/meeting/${meeting.id}`);
            } else {
                alert(`Failed to create meeting: ${response.status}`);
            }
        } catch (error) {
            alert(`Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
        } finally {
            setIsCreating(false);
        }
    };

    const joinMeeting = async () => {
        if (!joinId.trim()) return;
        setIsJoining(true);
        setJoinError('');
        try {
            const res = await fetch(
                `${process.env.NEXT_PUBLIC_API_URL}/api/meetings/${joinId.trim()}/verify-password/`,
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ password: joinPassword }),
                }
            );
            if (res.status === 404) { setJoinError('Meeting not found.'); setIsJoining(false); return; }
            const data = await res.json();
            if (!data.valid) { setJoinError('Incorrect password.'); setIsJoining(false); return; }
            if (joinPassword) sessionStorage.setItem(`pwd_${joinId.trim()}`, joinPassword);
            router.push(`/meeting/${joinId.trim()}`);
        } catch {
            setJoinError('Could not reach server.');
            setIsJoining(false);
        }
    };

    const features = [
        { icon: <Video className="w-6 h-6" />, color: "emerald", title: "HD Video Conferencing", desc: "Crystal-clear WebRTC video with screen sharing and speaking indicators." },
        { icon: <Code className="w-6 h-6" />, color: "teal", title: "Live Code Editor", desc: "Monaco Editor with 10+ languages and real-time sync." },
        { icon: <Brain className="w-6 h-6" />, color: "green", title: "AI Meeting Intelligence", desc: "Auto transcription, summaries, action items & decisions via Groq AI." },
        { icon: <Lock className="w-6 h-6" />, color: "blue", title: "Password Protection", desc: "Optional per-meeting passwords with SHA-256 hashing." },
        { icon: <MessageSquare className="w-6 h-6" />, color: "orange", title: "Live Transcription", desc: "Real-time captions using the Web Speech API — free, no third-party." },
        { icon: <FileText className="w-6 h-6" />, color: "purple", title: "Post-Meeting Report", desc: "Auto-generated summary page with key points and decisions." },
    ];

    const colorMap: Record<string, string> = {
        emerald: "bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400",
        teal: "bg-teal-100 dark:bg-teal-900/30 text-teal-600 dark:text-teal-400",
        green: "bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400",
        blue: "bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400",
        orange: "bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400",
        purple: "bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400",
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-teal-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">

            {/* ── Header ── */}
            <header className="border-b bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm sticky top-0 z-50">
                <div className="container mx-auto px-4 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <div className="w-10 h-10 bg-gradient-to-br from-emerald-600 to-teal-600 rounded-lg flex items-center justify-center">
                            <Video className="w-6 h-6 text-white" />
                        </div>
                        <span className="text-2xl font-bold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
                            DevMeet
                        </span>
                    </div>
                    <nav className="hidden md:flex items-center gap-6">
                        <Link href="#features" className="text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white transition">Features</Link>
                        <Link href="#how-it-works" className="text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white transition">How It Works</Link>
                        {isSignedIn ? (
                            <div className="flex items-center gap-3">
                                <span className="text-sm text-gray-600 dark:text-gray-300">{user?.firstName || user?.username || 'User'}</span>
                                <UserButton afterSignOutUrl="/" />
                            </div>
                        ) : (
                            <Link href="/sign-in">
                                <button className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition">Sign In</button>
                            </Link>
                        )}
                    </nav>
                </div>
            </header>

            {/* ── Hero ── */}
            <section className="container mx-auto px-4 py-24 text-center">
                <motion.div
                    className="max-w-4xl mx-auto"
                    initial="hidden"
                    animate="show"
                    variants={stagger}
                >
                    <motion.div variants={fadeIn} className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-100 dark:bg-emerald-900/30 rounded-full mb-6">
                        <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        <span className="text-sm font-medium text-emerald-600 dark:text-emerald-400">AI-Powered Developer Collaboration</span>
                    </motion.div>

                    <motion.h1 variants={fadeUp} className="text-5xl md:text-6xl font-bold mb-6 leading-tight">
                        <span className="inline-block h-[1.2em] overflow-hidden align-middle">
                            <AnimatePresence mode="wait">
                                <motion.span
                                    key={animatedWords[wordIndex]}
                                    initial={{ y: "100%", opacity: 0 }}
                                    animate={{ y: "0%", opacity: 1 }}
                                    exit={{ y: "-100%", opacity: 0 }}
                                    transition={{ duration: 0.6, ease: "easeInOut" }}
                                    className="inline-block bg-gradient-to-r from-emerald-600 via-teal-600 to-green-600 bg-clip-text text-transparent"
                                >
                                    {animatedWords[wordIndex]}
                                </motion.span>
                            </AnimatePresence>
                        </span>
                        <span className="bg-gradient-to-r from-emerald-600 via-teal-600 to-green-600 bg-clip-text text-transparent">
                            {" "}in one AI-Powered Workspace
                        </span>
                    </motion.h1>

                    <motion.p variants={fadeIn} className="text-xl text-gray-600 dark:text-gray-300 mb-12 max-w-2xl mx-auto">
                        From live developer meetings to organised, searchable insights — all in one place.
                    </motion.p>

                    {/* ── Create / Join Cards ── */}
                    <motion.div variants={stagger} className="flex flex-col sm:flex-row items-start justify-center gap-6 mb-16">

                        {/* Create */}
                        <motion.div variants={scaleIn} className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-700 p-6 w-full max-w-sm text-left">
                            <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-4">New Meeting</h3>
                            <div className="space-y-3">
                                <input type="text" placeholder="Meeting title (optional)" value={meetingTitle} onChange={(e) => setMeetingTitle(e.target.value)}
                                    className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none text-sm" />
                                <input type="password" placeholder="Password (optional)" value={meetingPassword} onChange={(e) => setMeetingPassword(e.target.value)}
                                    className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none text-sm" />
                                <button onClick={createMeeting} disabled={isCreating}
                                    className="w-full flex items-center justify-center gap-2 px-6 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-lg font-semibold hover:from-emerald-700 hover:to-teal-700 transition shadow-md disabled:opacity-50 disabled:cursor-not-allowed text-sm">
                                    <Play className="w-4 h-4 fill-white" />
                                    {isCreating ? 'Creating...' : 'Start Meeting'}
                                </button>
                            </div>
                        </motion.div>

                        {/* Divider */}
                        <div className="flex sm:flex-col items-center gap-3 sm:pt-16">
                            <div className="flex-1 sm:flex-none h-px sm:h-12 sm:w-px w-12 bg-gray-200 dark:bg-gray-700" />
                            <span className="text-gray-400 text-xs whitespace-nowrap">or join existing</span>
                            <div className="flex-1 sm:flex-none h-px sm:h-12 sm:w-px w-12 bg-gray-200 dark:bg-gray-700" />
                        </div>

                        {/* Join */}
                        <motion.div variants={scaleIn} className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-700 p-6 w-full max-w-sm text-left">
                            <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-4">Join a Meeting</h3>
                            <div className="space-y-3">
                                <input type="text" placeholder="Meeting ID" value={joinId}
                                    onChange={(e) => { setJoinId(e.target.value); setJoinError(''); }}
                                    onKeyDown={(e) => e.key === 'Enter' && joinMeeting()}
                                    className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none text-sm font-mono" />
                                <input type="password" placeholder="Password (if required)" value={joinPassword}
                                    onChange={(e) => { setJoinPassword(e.target.value); setJoinError(''); }}
                                    onKeyDown={(e) => e.key === 'Enter' && joinMeeting()}
                                    className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none text-sm" />
                                {joinError && <p className="text-red-500 text-xs">{joinError}</p>}
                                <button onClick={joinMeeting} disabled={isJoining || !joinId.trim()}
                                    className="w-full flex items-center justify-center gap-2 px-6 py-2.5 bg-gray-900 dark:bg-gray-700 text-white rounded-lg font-semibold hover:bg-gray-800 transition shadow-md disabled:opacity-50 disabled:cursor-not-allowed text-sm">
                                    <LogIn className="w-4 h-4" />
                                    {isJoining ? 'Joining...' : 'Join Meeting'}
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>

                    {/* Stats */}
                    <motion.div variants={stagger} className="grid grid-cols-3 gap-8 max-w-2xl mx-auto">
                        {[['100%', 'Free & Open Source'], ['Real-time', 'Collaboration'], ['AI-Powered', 'Intelligence']].map(([val, label]) => (
                            <motion.div key={label} variants={fadeIn}>
                                <div className="text-3xl font-bold text-gray-900 dark:text-white">{val}</div>
                                <div className="text-sm text-gray-600 dark:text-gray-400">{label}</div>
                            </motion.div>
                        ))}
                    </motion.div>
                </motion.div>
            </section>

            {/* ── Features ── */}
            <section id="features" className="container mx-auto px-4 py-24">
                <motion.div
                    className="text-center mb-16"
                    initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.3 }}
                    variants={fadeUp}
                >
                    <h2 className="text-4xl font-bold mb-4 text-gray-900 dark:text-white">Everything You Need for Developer Meetings</h2>
                    <p className="text-xl text-gray-600 dark:text-gray-300">Built specifically for development teams</p>
                </motion.div>

                <motion.div
                    className="grid md:grid-cols-2 lg:grid-cols-3 gap-8"
                    initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.1 }}
                    variants={stagger}
                >
                    {features.map((f) => (
                        <motion.div
                            key={f.title}
                            variants={fadeIn}
                            whileHover={{ y: -6, transition: { duration: 0.2 } }}
                            className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-lg hover:shadow-2xl transition-shadow border border-gray-200 dark:border-gray-700 cursor-default"
                        >
                            <div className={`w-12 h-12 rounded-lg flex items-center justify-center mb-4 ${colorMap[f.color]}`}>{f.icon}</div>
                            <h3 className="text-xl font-semibold mb-2 text-gray-900 dark:text-white">{f.title}</h3>
                            <p className="text-gray-600 dark:text-gray-300">{f.desc}</p>
                        </motion.div>
                    ))}
                </motion.div>
            </section>

            {/* ── How It Works ── */}
            <section id="how-it-works" className="container mx-auto px-4 py-24">
                <motion.div
                    className="text-center mb-16"
                    initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.3 }}
                    variants={fadeUp}
                >
                    <h2 className="text-4xl font-bold mb-4 text-gray-900 dark:text-white">How It Works</h2>
                    <p className="text-xl text-gray-600 dark:text-gray-300">Simple, powerful, and intelligent</p>
                </motion.div>

                <motion.div
                    className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto"
                    initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.2 }}
                    variants={stagger}
                >
                    {[
                        { num: '1', color: 'from-emerald-500 to-teal-500', title: 'Start a Meeting', desc: 'Create a room instantly and invite your team with a simple link or meeting ID.' },
                        { num: '2', color: 'from-teal-500 to-green-500', title: 'Collaborate in Real-Time', desc: 'Video chat, code together in Monaco Editor, and sketch ideas on the whiteboard.' },
                        { num: '3', color: 'from-green-500 to-emerald-600', title: 'Get AI Insights', desc: 'Receive automatic summaries, action items, and technical decisions after the meeting.' },
                    ].map((step) => (
                        <motion.div
                            key={step.num}
                            variants={fadeIn}
                            className="text-center p-8 bg-white dark:bg-gray-800 rounded-2xl shadow-lg border border-gray-100 dark:border-gray-700"
                        >
                            <div className={`w-16 h-16 bg-gradient-to-br ${step.color} rounded-full flex items-center justify-center mx-auto mb-5 text-white text-2xl font-bold shadow-lg`}>
                                {step.num}
                            </div>
                            <h3 className="text-xl font-semibold mb-3 text-gray-900 dark:text-white">{step.title}</h3>
                            <p className="text-gray-600 dark:text-gray-300">{step.desc}</p>
                        </motion.div>
                    ))}
                </motion.div>
            </section>

            {/* ── CTA Banner ── */}
            <motion.section
                className="container mx-auto px-4 py-16 mb-8"
                initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.4 }}
                variants={fadeUp}
            >
                <div className="bg-gradient-to-r from-emerald-600 to-teal-600 rounded-3xl px-10 py-16 text-center text-white shadow-2xl">
                    <h2 className="text-3xl md:text-4xl font-bold mb-4">Ready to meet smarter?</h2>
                    <p className="text-emerald-100 text-lg mb-8 max-w-xl mx-auto">
                        Start a meeting in seconds — no account required.
                    </p>
                    <button
                        onClick={createMeeting}
                        disabled={isCreating}
                        className="inline-flex items-center gap-2 px-8 py-3.5 bg-white text-emerald-700 font-bold rounded-xl hover:bg-emerald-50 transition shadow-lg text-base"
                    >
                        {isCreating ? 'Creating...' : 'Start a Free Meeting'}
                        <ChevronRight className="w-5 h-5" />
                    </button>
                </div>
            </motion.section>

            {/* ── Footer ── */}
            <footer className="bg-gray-950 text-gray-400 border-t border-white/5">
                <div className="container mx-auto px-6 py-16">
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-10 mb-14">

                        {/* Brand */}
                        <div className="col-span-2">
                            <div className="flex items-center gap-2 mb-4">
                                <div className="w-9 h-9 bg-gradient-to-br from-emerald-600 to-teal-600 rounded-lg flex items-center justify-center">
                                    <Video className="w-5 h-5 text-white" />
                                </div>
                                <span className="text-xl font-bold text-white">DevMeet</span>
                            </div>
                            <p className="text-sm leading-relaxed mb-6 max-w-xs">
                                AI-powered video meetings built for developers. Code, collaborate, and ship faster — together.
                            </p>
                            <div className="flex items-center gap-4">
                                {[
                                    { icon: <Twitter className="w-4 h-4" />, href: '#' },
                                    { icon: <Github className="w-4 h-4" />, href: '#' },
                                    { icon: <Linkedin className="w-4 h-4" />, href: '#' },
                                    { icon: <Youtube className="w-4 h-4" />, href: '#' },
                                ].map((s, i) => (
                                    <a key={i} href={s.href}
                                        className="w-9 h-9 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center transition text-gray-400 hover:text-white">
                                        {s.icon}
                                    </a>
                                ))}
                            </div>
                        </div>

                        {/* Product */}
                        <div>
                            <h4 className="text-white text-sm font-semibold mb-4 uppercase tracking-wider">Product</h4>
                            <ul className="space-y-3 text-sm">
                                {['Video Meetings', 'Code Editor', 'Whiteboard', 'AI Transcription', 'Meeting Summaries'].map((item) => (
                                    <li key={item}><a href="#" className="hover:text-white transition">{item}</a></li>
                                ))}
                            </ul>
                        </div>

                        {/* Company */}
                        <div>
                            <h4 className="text-white text-sm font-semibold mb-4 uppercase tracking-wider">Company</h4>
                            <ul className="space-y-3 text-sm">
                                <li><Link href="/about" className="hover:text-white transition">About Us</Link></li>
                                <li><Link href="/about" className="hover:text-white transition">Blog</Link></li>
                                {['Careers', 'Press', 'Contact'].map((item) => (
                                    <li key={item}><a href="#" className="hover:text-white transition">{item}</a></li>
                                ))}
                            </ul>
                        </div>

                        {/* Support & Legal */}
                        <div>
                            <h4 className="text-white text-sm font-semibold mb-4 uppercase tracking-wider">Legal</h4>
                            <ul className="space-y-3 text-sm">
                                {['Privacy Policy', 'Terms of Service', 'Cookie Policy', 'Security', 'Accessibility'].map((item) => (
                                    <li key={item}><a href="#" className="hover:text-white transition">{item}</a></li>
                                ))}
                            </ul>
                        </div>
                    </div>

                    {/* Bottom bar */}
                    <div className="border-t border-white/5 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm">
                        <p>© 2026 DevMeet AI, Inc. All rights reserved.</p>
                        <div className="flex items-center gap-6">
                            <span className="flex items-center gap-1.5">
                                <Shield className="w-3.5 h-3.5 text-emerald-500" /> SOC 2 Compliant
                            </span>
                            <span className="flex items-center gap-1.5">
                                <Globe className="w-3.5 h-3.5 text-emerald-500" /> Global CDN
                            </span>
                            <span className="flex items-center gap-1.5">
                                <Zap className="w-3.5 h-3.5 text-emerald-500" /> 99.9% Uptime
                            </span>
                        </div>
                    </div>
                </div>
            </footer>
        </div>
    );
}
