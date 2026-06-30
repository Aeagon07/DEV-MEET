'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import {
    Video, Brain, Sparkles,
    Heart, Zap, Shield, MonitorPlay,
    Mic2, ListChecks, Globe, Lock,
    Github, Linkedin, Twitter, Youtube,
    Briefcase, Terminal, Bot, Palette
} from 'lucide-react';


const fadeUp = {
    hidden: { opacity: 0, y: 30 },
    show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: 'easeOut' as const } },
};

const stagger = {
    hidden: {},
    show: { transition: { staggerChildren: 0.1 } },
};

const team = [
    { name: 'Steve Harrington', role: 'Co-founder & CEO', icon: <Briefcase className="w-7 h-7" />, color: 'from-emerald-500 to-teal-500' },
    { name: 'Hermione Granger', role: 'Co-founder & CTO', icon: <Terminal className="w-7 h-7" />, color: 'from-teal-500 to-cyan-500' },
    { name: 'Tyrion Lannister', role: 'Head of AI', icon: <Bot className="w-7 h-7" />, color: 'from-violet-500 to-purple-500' },
    { name: 'Harry Potter', role: 'Head of Design', icon: <Palette className="w-7 h-7" />, color: 'from-rose-500 to-pink-500' },
];

const values = [
    { icon: <Zap className="w-5 h-5" />, title: 'Speed First', desc: 'Every feature ships fast. Zero bloat, zero meetings-about-meetings.' },
    { icon: <Shield className="w-5 h-5" />, title: 'Privacy by Default', desc: 'Passwords hashed, no tracking, your data stays yours.' },
    { icon: <Heart className="w-5 h-5" />, title: 'Built for Devs', desc: 'By developers, for developers. We eat our own dogfood.' },
    { icon: <Brain className="w-5 h-5" />, title: 'AI-Augmented', desc: 'AI handles the busywork so you can focus on building.' },
];

export default function AboutPage() {
    return (
        <div className="min-h-screen bg-gray-950 text-white">

            {/* Nav */}
            <header className="border-b border-white/5 px-6 py-4 flex items-center justify-between">
                <Link href="/" className="flex items-center gap-2">
                    <div className="w-9 h-9 bg-gradient-to-br from-emerald-600 to-teal-600 rounded-lg flex items-center justify-center">
                        <Video className="w-5 h-5 text-white" />
                    </div>
                    <span className="text-xl font-bold bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent">DevMeet</span>
                </Link>
                <Link href="/" className="text-sm text-gray-400 hover:text-white transition">← Back to Home</Link>
            </header>

            {/* Hero */}
            <motion.section
                className="max-w-4xl mx-auto px-6 py-24 text-center"
                initial="hidden" animate="show" variants={stagger}
            >
                <motion.div variants={fadeUp} className="inline-flex items-center gap-2 px-4 py-1.5 bg-emerald-900/30 rounded-full mb-6 text-emerald-400 text-sm font-medium">
                    <Sparkles className="w-4 h-4" /> Our Story
                </motion.div>
                <motion.h1 variants={fadeUp} className="text-5xl md:text-6xl font-bold mb-6 leading-tight">
                    Built for developers,{' '}
                    <span className="bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent">by developer</span>
                </motion.h1>
                <motion.p variants={fadeUp} className="text-xl text-gray-400 max-w-2xl mx-auto leading-relaxed">
                    DevMeet was born out of frustration with generic video tools that don't understand how engineering teams actually work.
                    We built the meeting platform we always wanted — one with a live code editor, AI summaries, and a whiteboard baked right in.
                </motion.p>
            </motion.section>

            {/* Mission */}
            <motion.section
                className="max-w-5xl mx-auto px-6 pb-24"
                initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.2 }}
                variants={stagger}
            >
                <div className="grid md:grid-cols-2 gap-8">
                    <motion.div variants={fadeUp} className="bg-gray-900 border border-white/5 rounded-2xl p-8">
                        <h2 className="text-2xl font-bold mb-4 text-white">Our Mission</h2>
                        <p className="text-gray-400 leading-relaxed">
                            Eliminate the gap between having a great idea in a meeting and actually shipping it.
                            Too many decisions get lost in chat threads. Too many transcripts never get written.
                            DevMeet makes every meeting a structured, searchable artifact — automatically.
                        </p>
                    </motion.div>
                    <motion.div variants={fadeUp} className="bg-gradient-to-br from-emerald-900/30 to-teal-900/20 border border-emerald-800/30 rounded-2xl p-8">
                        <h2 className="text-2xl font-bold mb-5 text-white">What Makes Us Different</h2>
                        <ul className="space-y-3">
                            {[
                                { icon: <MonitorPlay className="w-4 h-4 text-emerald-400" />, text: 'Video + Code Editor + Whiteboard in one tab' },
                                { icon: <Brain className="w-4 h-4 text-emerald-400" />, text: 'Groq AI summarises every meeting automatically' },
                                { icon: <Lock className="w-4 h-4 text-emerald-400" />, text: 'Optional per-meeting password protection' },
                                { icon: <Mic2 className="w-4 h-4 text-emerald-400" />, text: 'Live captions with speaker attribution' },
                                { icon: <ListChecks className="w-4 h-4 text-emerald-400" />, text: 'Action items extracted from conversation' },
                                { icon: <Globe className="w-4 h-4 text-emerald-400" />, text: '100% open source — self-host or use our cloud' },
                            ].map(({ icon, text }) => (
                                <li key={text} className="flex items-center gap-3 text-gray-300 text-sm">
                                    <span className="flex-shrink-0">{icon}</span>
                                    {text}
                                </li>
                            ))}
                        </ul>
                    </motion.div>
                </div>
            </motion.section>

            {/* Values */}
            <motion.section
                className="max-w-5xl mx-auto px-6 pb-24"
                initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.2 }}
                variants={stagger}
            >
                <motion.h2 variants={fadeUp} className="text-3xl font-bold text-center mb-12">Our Values</motion.h2>
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    {values.map((v) => (
                        <motion.div key={v.title} variants={fadeUp} className="bg-gray-900 border border-white/5 rounded-2xl p-6 text-center">
                            <div className="w-11 h-11 bg-emerald-900/40 rounded-xl flex items-center justify-center mx-auto mb-4 text-emerald-400">
                                {v.icon}
                            </div>
                            <h3 className="text-white font-semibold mb-2">{v.title}</h3>
                            <p className="text-gray-400 text-sm leading-relaxed">{v.desc}</p>
                        </motion.div>
                    ))}
                </div>
            </motion.section>

            {/* Team */}
            <motion.section
                className="max-w-5xl mx-auto px-6 pb-24"
                initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.2 }}
                variants={stagger}
            >
                <motion.h2 variants={fadeUp} className="text-3xl font-bold text-center mb-12">The Team</motion.h2>
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    {team.map((member) => (
                        <motion.div key={member.name} variants={fadeUp}
                            whileHover={{ y: -4, transition: { duration: 0.2 } }}
                            className="bg-gray-900 border border-white/5 rounded-2xl p-6 text-center cursor-default"
                        >
                            <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${member.color} flex items-center justify-center mx-auto mb-4 text-white shadow-lg`}>
                                {member.icon}
                            </div>
                            <h3 className="text-white font-semibold">{member.name}</h3>
                            <p className="text-emerald-400 text-sm mt-1">{member.role}</p>
                        </motion.div>
                    ))}
                </div>
            </motion.section>

            {/* CTA */}
            <motion.section
                className="max-w-2xl mx-auto px-6 pb-24 text-center"
                initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.4 }}
                variants={fadeUp}
            >
                <div className="bg-gradient-to-r from-emerald-600 to-teal-600 rounded-3xl px-10 py-14">
                    <h2 className="text-3xl font-bold mb-3">Ready to try DevMeet?</h2>
                    <p className="text-emerald-100 mb-7">No sign-up required. Start a meeting in seconds.</p>
                    <Link href="/">
                        <button className="px-8 py-3 bg-white text-emerald-700 font-bold rounded-xl hover:bg-emerald-50 transition shadow-lg">
                            Start a Free Meeting
                        </button>
                    </Link>
                </div>
            </motion.section>

            {/* Footer */}
            <footer className="border-t border-white/5 px-6 py-8 text-center text-gray-600 text-sm">
                <div className="flex items-center justify-center gap-4 mb-4">
                    {[
                        { icon: <Twitter className="w-4 h-4" />, href: '#' },
                        { icon: <Github className="w-4 h-4" />, href: '#' },
                        { icon: <Linkedin className="w-4 h-4" />, href: '#' },
                        { icon: <Youtube className="w-4 h-4" />, href: '#' },
                    ].map((s, i) => (
                        <a key={i} href={s.href} className="hover:text-white transition">{s.icon}</a>
                    ))}
                </div>
                © 2026 DevMeet AI, Inc. All rights reserved.
            </footer>
        </div>
    );
}
