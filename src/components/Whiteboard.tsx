'use client';

import { useRef, useEffect, useState } from 'react';
import { Pencil, Eraser, Square, Circle, Minus, Download, Trash2, Undo, Redo, Maximize2, Minimize2 } from 'lucide-react';

interface WhiteboardProps {
    drawingData: any[];
    onDrawingUpdate?: (data: any) => void;
    isFullscreen?: boolean;
    onToggleFullscreen?: () => void;
}

type Tool = 'pen' | 'eraser' | 'rectangle' | 'circle' | 'line';

export function Whiteboard({ drawingData, onDrawingUpdate, isFullscreen = false, onToggleFullscreen }: WhiteboardProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [isDrawing, setIsDrawing] = useState(false);
    const [tool, setTool] = useState<Tool>('pen');
    const [color, setColor] = useState('#10b981'); // emerald-500
    const [strokeWidth, setStrokeWidth] = useState(2);
    const [startPos, setStartPos] = useState({ x: 0, y: 0 });

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Set canvas size
        canvas.width = canvas.offsetWidth;
        canvas.height = canvas.offsetHeight;

        // Redraw from drawing data
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        drawingData.forEach((item) => {
            drawPath(ctx, item);
        });
    }, [drawingData]);

    const drawPath = (ctx: CanvasRenderingContext2D, item: any) => {
        ctx.strokeStyle = item.color;
        ctx.lineWidth = item.strokeWidth;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        if (item.tool === 'pen' || item.tool === 'eraser') {
            ctx.beginPath();
            ctx.moveTo(item.points[0].x, item.points[0].y);
            item.points.forEach((point: any) => {
                ctx.lineTo(point.x, point.y);
            });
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

    const startDrawing = (e: React.MouseEvent<HTMLCanvasElement>) => {
        if (!onDrawingUpdate) return;
        const canvas = canvasRef.current;
        if (!canvas) return;

        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        setIsDrawing(true);
        setStartPos({ x, y });

        if (tool === 'pen' || tool === 'eraser') {
            const newItem = {
                tool,
                color: tool === 'eraser' ? '#1f2937' : color,
                strokeWidth: tool === 'eraser' ? strokeWidth * 3 : strokeWidth,
                points: [{ x, y }],
            };
            onDrawingUpdate(newItem);
        }
    };

    const draw = (e: React.MouseEvent<HTMLCanvasElement>) => {
        if (!isDrawing) return;

        const canvas = canvasRef.current;
        if (!canvas) return;

        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        if (tool === 'pen' || tool === 'eraser') {
            const lastItem = drawingData[drawingData.length - 1];
            if (lastItem) {
                lastItem.points.push({ x, y });
                onDrawingUpdate(lastItem);
            }
        }
    };

    const stopDrawing = (e: React.MouseEvent<HTMLCanvasElement>) => {
        if (!isDrawing) return;

        const canvas = canvasRef.current;
        if (!canvas) return;

        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        if (tool === 'rectangle') {
            const newItem = {
                tool,
                color,
                strokeWidth,
                x: Math.min(startPos.x, x),
                y: Math.min(startPos.y, y),
                width: Math.abs(x - startPos.x),
                height: Math.abs(y - startPos.y),
            };
            onDrawingUpdate(newItem);
        } else if (tool === 'circle') {
            const radius = Math.sqrt(Math.pow(x - startPos.x, 2) + Math.pow(y - startPos.y, 2));
            const newItem = {
                tool,
                color,
                strokeWidth,
                x: startPos.x,
                y: startPos.y,
                radius,
            };
            onDrawingUpdate(newItem);
        } else if (tool === 'line') {
            const newItem = {
                tool,
                color,
                strokeWidth,
                x1: startPos.x,
                y1: startPos.y,
                x2: x,
                y2: y,
            };
            onDrawingUpdate(newItem);
        }

        setIsDrawing(false);
    };

    const clearCanvas = () => {
        onDrawingUpdate({ type: 'clear' });
    };

    const downloadCanvas = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const url = canvas.toDataURL('image/png');
        const link = document.createElement('a');
        link.download = 'whiteboard.png';
        link.href = url;
        link.click();
    };

    const colors = ['#10b981', '#3b82f6', '#ef4444', '#f59e0b', '#8b5cf6', '#ec4899', '#000000'];

    return (
        <div className="flex flex-col h-full bg-gray-900">
            {/* Toolbar */}
            <div className="flex items-center justify-between px-4 py-2 bg-gray-800 border-b border-gray-700">
                <div className="flex items-center gap-2">
                    {/* Tools */}
                    <button
                        onClick={() => setTool('pen')}
                        className={`p-2 rounded transition ${tool === 'pen' ? 'bg-emerald-600 text-white' : 'text-gray-300 hover:bg-gray-700'}`}
                        title="Pen"
                    >
                        <Pencil className="w-4 h-4" />
                    </button>
                    <button
                        onClick={() => setTool('eraser')}
                        className={`p-2 rounded transition ${tool === 'eraser' ? 'bg-emerald-600 text-white' : 'text-gray-300 hover:bg-gray-700'}`}
                        title="Eraser"
                    >
                        <Eraser className="w-4 h-4" />
                    </button>
                    <button
                        onClick={() => setTool('rectangle')}
                        className={`p-2 rounded transition ${tool === 'rectangle' ? 'bg-emerald-600 text-white' : 'text-gray-300 hover:bg-gray-700'}`}
                        title="Rectangle"
                    >
                        <Square className="w-4 h-4" />
                    </button>
                    <button
                        onClick={() => setTool('circle')}
                        className={`p-2 rounded transition ${tool === 'circle' ? 'bg-emerald-600 text-white' : 'text-gray-300 hover:bg-gray-700'}`}
                        title="Circle"
                    >
                        <Circle className="w-4 h-4" />
                    </button>
                    <button
                        onClick={() => setTool('line')}
                        className={`p-2 rounded transition ${tool === 'line' ? 'bg-emerald-600 text-white' : 'text-gray-300 hover:bg-gray-700'}`}
                        title="Line"
                    >
                        <Minus className="w-4 h-4" />
                    </button>

                    <div className="w-px h-6 bg-gray-700 mx-2" />

                    {/* Colors */}
                    {colors.map((c) => (
                        <button
                            key={c}
                            onClick={() => setColor(c)}
                            className={`w-6 h-6 rounded border-2 ${color === c ? 'border-white' : 'border-gray-600'}`}
                            style={{ backgroundColor: c }}
                            title={c}
                        />
                    ))}

                    <div className="w-px h-6 bg-gray-700 mx-2" />

                    {/* Stroke width */}
                    <input
                        type="range"
                        min="1"
                        max="10"
                        value={strokeWidth}
                        onChange={(e) => setStrokeWidth(Number(e.target.value))}
                        className="w-20"
                        title="Stroke width"
                    />
                </div>

                <div className="flex items-center gap-2">
                    <button
                        onClick={clearCanvas}
                        className="p-2 hover:bg-gray-700 rounded transition text-gray-300 hover:text-white"
                        title="Clear canvas"
                    >
                        <Trash2 className="w-4 h-4" />
                    </button>
                    <button
                        onClick={downloadCanvas}
                        className="p-2 hover:bg-gray-700 rounded transition text-gray-300 hover:text-white"
                        title="Download"
                    >
                        <Download className="w-4 h-4" />
                    </button>
                    {onToggleFullscreen && (
                        <button
                            onClick={onToggleFullscreen}
                            className="p-2 hover:bg-gray-700 rounded transition text-gray-300 hover:text-white"
                            title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
                        >
                            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                        </button>
                    )}
                </div>
            </div>

            {/* Canvas */}
            <div className="flex-1 bg-gray-800">
                <canvas
                    ref={canvasRef}
                    onMouseDown={onDrawingUpdate ? startDrawing : undefined}
                    onMouseMove={onDrawingUpdate ? draw : undefined}
                    onMouseUp={onDrawingUpdate ? stopDrawing : undefined}
                    onMouseLeave={onDrawingUpdate ? stopDrawing : undefined}
                    className={`w-full h-full ${onDrawingUpdate ? 'cursor-crosshair' : 'cursor-not-allowed'}`}
                    style={{ backgroundColor: '#1f2937' }}
                />
            </div>
        </div>
    );
}
