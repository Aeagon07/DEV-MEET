'use client';

import { useRef, useEffect, useState, useCallback } from 'react';
import {
    Pencil, Eraser, Square, Circle, Minus,
    Download, Trash2, Maximize2, Minimize2,
    Plus, ChevronLeft, ChevronRight,
} from 'lucide-react';

interface WhiteboardProps {
    drawingData: any[];
    onDrawingUpdate?: (data: any) => void;
    isFullscreen?: boolean;
    onToggleFullscreen?: () => void;
}

type Tool = 'pen' | 'eraser' | 'rectangle' | 'circle' | 'line';

const CANVAS_HEIGHT = 2800;
const BG_COLOR = '#1f2937';

export function Whiteboard({ drawingData, onDrawingUpdate, isFullscreen = false, onToggleFullscreen }: WhiteboardProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const initializedRef = useRef(false);

    const [isDrawing, setIsDrawing] = useState(false);
    const [tool, setTool] = useState<Tool>('pen');
    const [color, setColor] = useState('#10b981');
    const [strokeWidth, setStrokeWidth] = useState(2);
    const [eraserSize, setEraserSize] = useState(24);
    const [startPos, setStartPos] = useState({ x: 0, y: 0 });

    // Page 0 = WebSocket-synced (uses drawingData prop)
    // Pages 1+ = local only
    const [localPages, setLocalPages] = useState<any[][]>([[], []]);
    const [currentPage, setCurrentPage] = useState(0);
    const [totalPages, setTotalPages] = useState(1);

    /* ── canvas helpers ─────────────────────────── */

    const fillBg = (ctx: CanvasRenderingContext2D) => {
        ctx.fillStyle = BG_COLOR;
        ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    };

    const drawPath = (ctx: CanvasRenderingContext2D, item: any) => {
        if (!item) return;
        if (item.type === 'clear') { fillBg(ctx); return; }

        ctx.strokeStyle = item.color ?? '#10b981';
        ctx.lineWidth = item.strokeWidth ?? 2;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        if (item.tool === 'pen' || item.tool === 'eraser') {
            if (!item.points?.length) return;
            ctx.beginPath();
            ctx.moveTo(item.points[0].x, item.points[0].y);
            item.points.forEach((p: any) => ctx.lineTo(p.x, p.y));
            ctx.stroke();
        } else if (item.tool === 'rectangle') {
            ctx.strokeRect(item.x, item.y, item.width, item.height);
        } else if (item.tool === 'circle') {
            ctx.beginPath();
            ctx.arc(item.x, item.y, item.radius, 0, 2 * Math.PI);
            ctx.stroke();
        } else if (item.tool === 'line') {
            ctx.beginPath();
            ctx.moveTo(item.x1, item.y1);
            ctx.lineTo(item.x2, item.y2);
            ctx.stroke();
        }
    };

    const redrawCanvas = useCallback((data: any[]) => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        fillBg(ctx);
        data.forEach(item => drawPath(ctx, item));
    }, []);

    /* ── init canvas once ───────────────────────── */
    useEffect(() => {
        if (initializedRef.current) return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        canvas.width = canvas.offsetWidth || 600;
        canvas.height = CANVAS_HEIGHT;
        const ctx = canvas.getContext('2d')!;
        fillBg(ctx);
        initializedRef.current = true;
    }, []);

    /* ── redraw on data / page change ───────────── */
    useEffect(() => {
        const data = currentPage === 0 ? drawingData : (localPages[currentPage] || []);
        redrawCanvas(data);
    }, [drawingData, currentPage, redrawCanvas]);

    /* ── redraw local pages when they change ────── */
    useEffect(() => {
        if (currentPage > 0) redrawCanvas(localPages[currentPage] || []);
    }, [localPages, currentPage, redrawCanvas]);

    /* ── mouse helpers ──────────────────────────── */
    const getPos = (e: React.MouseEvent<HTMLCanvasElement>) => {
        const canvas = canvasRef.current!;
        const r = canvas.getBoundingClientRect();
        // Scale mouse coords to match internal canvas resolution
        const scaleX = canvas.width / r.width;
        const scaleY = canvas.height / r.height;
        return {
            x: (e.clientX - r.left) * scaleX,
            y: (e.clientY - r.top) * scaleY,
        };
    };

    const canDraw = currentPage === 0 ? !!onDrawingUpdate : true;

    const pushToPage = (item: any) => {
        if (currentPage === 0) { onDrawingUpdate!(item); }
        else {
            setLocalPages(prev => {
                const u = [...prev];
                u[currentPage] = [...(u[currentPage] || []), item];
                return u;
            });
        }
    };

    const updateLastPointOnPage = (x: number, y: number) => {
        if (currentPage === 0) {
            const last = drawingData[drawingData.length - 1];
            if (last) { last.points.push({ x, y }); onDrawingUpdate!(last); }
        } else {
            setLocalPages(prev => {
                const u = [...prev];
                const page = [...(u[currentPage] || [])];
                const last = page[page.length - 1];
                if (last) { last.points = [...last.points, { x, y }]; page[page.length - 1] = last; }
                u[currentPage] = page;
                return u;
            });
        }
    };

    /* ── drawing handlers ───────────────────────── */
    const startDrawing = (e: React.MouseEvent<HTMLCanvasElement>) => {
        if (!canDraw) return;
        const { x, y } = getPos(e);
        setIsDrawing(true);
        setStartPos({ x, y });

        if (tool === 'pen' || tool === 'eraser') {
            pushToPage({
                tool,
                color: tool === 'eraser' ? BG_COLOR : color,
                strokeWidth: tool === 'eraser' ? eraserSize : strokeWidth,
                points: [{ x, y }],
            });
        }
    };

    const draw = (e: React.MouseEvent<HTMLCanvasElement>) => {
        if (!isDrawing || !canDraw) return;
        const { x, y } = getPos(e);
        if (tool === 'pen' || tool === 'eraser') updateLastPointOnPage(x, y);
    };

    const stopDrawing = (e: React.MouseEvent<HTMLCanvasElement>) => {
        if (!isDrawing || !canDraw) return;
        const { x, y } = getPos(e);

        if (tool === 'rectangle') {
            pushToPage({ tool, color, strokeWidth, x: Math.min(startPos.x, x), y: Math.min(startPos.y, y), width: Math.abs(x - startPos.x), height: Math.abs(y - startPos.y) });
        } else if (tool === 'circle') {
            const radius = Math.hypot(x - startPos.x, y - startPos.y);
            pushToPage({ tool, color, strokeWidth, x: startPos.x, y: startPos.y, radius });
        } else if (tool === 'line') {
            pushToPage({ tool, color, strokeWidth, x1: startPos.x, y1: startPos.y, x2: x, y2: y });
        }
        setIsDrawing(false);
    };

    /* ── page management ────────────────────────── */
    const addPage = () => {
        const newTotal = totalPages + 1;
        setTotalPages(newTotal);
        setLocalPages(prev => {
            const u = [...prev];
            while (u.length <= newTotal) u.push([]);
            return u;
        });
        setCurrentPage(newTotal - 1);
    };

    const goTo = (p: number) => { if (p >= 0 && p < totalPages) setCurrentPage(p); };

    /* ── clear / download ───────────────────────── */
    const clearPage = () => {
        if (currentPage === 0 && onDrawingUpdate) { onDrawingUpdate({ type: 'clear' }); }
        else {
            setLocalPages(prev => { const u = [...prev]; u[currentPage] = []; return u; });
            const ctx = canvasRef.current?.getContext('2d');
            if (ctx) fillBg(ctx);
        }
    };

    const download = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const a = document.createElement('a');
        a.download = `whiteboard-p${currentPage + 1}.png`;
        a.href = canvas.toDataURL('image/png');
        a.click();
    };

    const colors = ['#10b981', '#3b82f6', '#ef4444', '#f59e0b', '#8b5cf6', '#ec4899', '#ffffff', '#000000'];

    return (
        <div className="flex flex-col h-full" style={{ background: '#111827' }}>

            {/* ── Toolbar ── */}
            <div className="flex items-center justify-between px-3 py-2 bg-gray-800 border-b border-gray-700 flex-wrap gap-y-1 shrink-0">
                <div className="flex items-center gap-1 flex-wrap">
                    {/* Tool buttons */}
                    {([
                        ['pen', <Pencil className="w-4 h-4" />],
                        ['eraser', <Eraser className="w-4 h-4" />],
                        ['rectangle', <Square className="w-4 h-4" />],
                        ['circle', <Circle className="w-4 h-4" />],
                        ['line', <Minus className="w-4 h-4" />],
                    ] as [Tool, React.ReactNode][]).map(([t, icon]) => (
                        <button
                            key={t}
                            onClick={() => setTool(t)}
                            title={t}
                            className={`p-2 rounded transition-colors ${tool === t ? 'bg-emerald-600 text-white' : 'text-gray-300 hover:bg-gray-700'}`}
                        >{icon}</button>
                    ))}

                    <div className="w-px h-6 bg-gray-700 mx-1" />

                    {/* Colors */}
                    {colors.map(c => (
                        <button
                            key={c}
                            onClick={() => { setColor(c); setTool('pen'); }}
                            title={c}
                            className={`w-5 h-5 rounded-full border-2 transition-transform ${color === c && tool !== 'eraser' ? 'border-white scale-125' : 'border-gray-600 hover:border-gray-300'}`}
                            style={{ backgroundColor: c }}
                        />
                    ))}

                    <div className="w-px h-6 bg-gray-700 mx-1" />

                    {/* Size slider — eraser vs pen */}
                    {tool === 'eraser' ? (
                        <div className="flex items-center gap-1.5">
                            <Eraser className="w-3 h-3 text-gray-400" />
                            <input
                                type="range" min="8" max="80" value={eraserSize}
                                onChange={e => setEraserSize(+e.target.value)}
                                className="w-24 accent-red-500"
                                title="Eraser size"
                            />
                            <span className="text-gray-400 text-[11px] w-6">{eraserSize}</span>
                        </div>
                    ) : (
                        <div className="flex items-center gap-1.5">
                            <Pencil className="w-3 h-3 text-gray-400" />
                            <input
                                type="range" min="1" max="15" value={strokeWidth}
                                onChange={e => setStrokeWidth(+e.target.value)}
                                className="w-20 accent-emerald-500"
                                title="Stroke width"
                            />
                            <span className="text-gray-400 text-[11px] w-4">{strokeWidth}</span>
                        </div>
                    )}
                </div>

                <div className="flex items-center gap-1">
                    <button onClick={clearPage} className="p-2 hover:bg-gray-700 rounded text-gray-300 hover:text-white transition" title="Clear page">
                        <Trash2 className="w-4 h-4" />
                    </button>
                    <button onClick={download} className="p-2 hover:bg-gray-700 rounded text-gray-300 hover:text-white transition" title="Download">
                        <Download className="w-4 h-4" />
                    </button>
                    {onToggleFullscreen && (
                        <button onClick={onToggleFullscreen} className="p-2 hover:bg-gray-700 rounded text-gray-300 hover:text-white transition">
                            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                        </button>
                    )}
                </div>
            </div>

            {/* ── Scrollable Canvas ── */}
            <div ref={containerRef} className="flex-1 overflow-y-auto overflow-x-hidden">
                <canvas
                    ref={canvasRef}
                    onMouseDown={startDrawing}
                    onMouseMove={draw}
                    onMouseUp={stopDrawing}
                    onMouseLeave={stopDrawing}
                    className="w-full block"
                    style={{
                        height: `${CANVAS_HEIGHT}px`,
                        backgroundColor: BG_COLOR,
                        cursor: canDraw ? (tool === 'eraser' ? 'cell' : 'crosshair') : 'not-allowed',
                    }}
                />
            </div>

            {/* ── Page Navigation Bar ── */}
            <div className="flex items-center justify-center gap-2 px-4 py-1.5 bg-gray-800 border-t border-gray-700 shrink-0">
                <button
                    onClick={() => goTo(currentPage - 1)}
                    disabled={currentPage === 0}
                    className="p-1 rounded hover:bg-gray-700 text-gray-400 disabled:opacity-30 transition"
                >
                    <ChevronLeft className="w-4 h-4" />
                </button>

                {/* Page dots */}
                <div className="flex items-center gap-1">
                    {Array.from({ length: totalPages }).map((_, i) => (
                        <button
                            key={i}
                            onClick={() => goTo(i)}
                            title={`Page ${i + 1}`}
                            className={`rounded-full transition-all ${i === currentPage
                                ? 'w-5 h-2 bg-emerald-500'
                                : 'w-2 h-2 bg-gray-600 hover:bg-gray-400'
                            }`}
                        />
                    ))}
                </div>

                <button
                    onClick={() => goTo(currentPage + 1)}
                    disabled={currentPage === totalPages - 1}
                    className="p-1 rounded hover:bg-gray-700 text-gray-400 disabled:opacity-30 transition"
                >
                    <ChevronRight className="w-4 h-4" />
                </button>

                <span className="text-gray-500 text-xs">{currentPage + 1} / {totalPages}</span>

                <button
                    onClick={addPage}
                    className="flex items-center gap-1 px-2 py-1 bg-gray-700 hover:bg-emerald-700 text-gray-300 hover:text-white rounded text-xs transition ml-1"
                >
                    <Plus className="w-3 h-3" /> Page
                </button>
            </div>
        </div>
    );
}
