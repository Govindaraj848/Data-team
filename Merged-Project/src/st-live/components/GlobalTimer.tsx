
import * as React from 'react';
import { useTimer } from './TimerContext';
import { Timer as TimerIcon, StopCircle, CheckCircle, X, Move } from 'lucide-react';

interface Position {
    x: number;
    y: number;
}

export const GlobalTimer: React.FC = () => {
    const { timerSeconds, status, stopTimer, formatTime } = useTimer();

    // -- DRAG LOGIC STATE --
    const [position, setPosition] = React.useState<Position>(() => {
        const saved = localStorage.getItem('timer_position');
        if (saved) {
            try {
                return JSON.parse(saved);
            } catch (e) {
                console.error("Failed to parse timer position", e);
            }
        }
        // Default: Top-right corner
        return { x: window.innerWidth - 320, y: 24 };
    });

    const [isDragging, setIsDragging] = React.useState(false);
    const elementRef = React.useRef<HTMLDivElement>(null);
    const dragOffset = React.useRef({ x: 0, y: 0 });

    const isRunning = status === 'RUNNING';
    const isCompleted = status === 'COMPLETED';

    // Handle window resize - keep timer in bounds
    React.useEffect(() => {
        const handleResize = () => {
            setPosition(prev => {
                if (!elementRef.current) return prev;
                const rect = elementRef.current.getBoundingClientRect();
                const newX = Math.min(prev.x, window.innerWidth - rect.width - 24);
                const newY = Math.min(prev.y, window.innerHeight - rect.height - 24);
                return { x: Math.max(24, newX), y: Math.max(24, newY) };
            });
        };

        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    // Persistent Save
    React.useEffect(() => {
        localStorage.setItem('timer_position', JSON.stringify(position));
    }, [position]);

    // Drag Handlers
    const onMouseDown = (e: React.MouseEvent) => {
        if (e.button !== 0) return;
        if ((e.target as HTMLElement).closest('button')) return;
        startDrag(e.clientX, e.clientY);
    };

    const onTouchStart = (e: React.TouchEvent) => {
        if ((e.target as HTMLElement).closest('button')) return;
        const touch = e.touches[0];
        startDrag(touch.clientX, touch.clientY);
    };

    const startDrag = (clientX: number, clientY: number) => {
        setIsDragging(true);
        const rect = elementRef.current!.getBoundingClientRect();
        dragOffset.current = {
            x: clientX - rect.left,
            y: clientY - rect.top
        };
    };

    React.useEffect(() => {
        const handleMove = (clientX: number, clientY: number) => {
            if (!isDragging || !elementRef.current) return;

            let newX = clientX - dragOffset.current.x;
            let newY = clientY - dragOffset.current.y;

            const rect = elementRef.current.getBoundingClientRect();
            const maxX = window.innerWidth - rect.width - 12;
            const maxY = window.innerHeight - rect.height - 12;

            newX = Math.max(12, Math.min(newX, maxX));
            newY = Math.max(12, Math.min(newY, maxY));

            setPosition({ x: newX, y: newY });
        };

        const onMouseMove = (e: MouseEvent) => handleMove(e.clientX, e.clientY);
        const onTouchMove = (e: TouchEvent) => {
            // Prevent scrolling while dragging
            if (e.cancelable) e.preventDefault();
            handleMove(e.touches[0].clientX, e.touches[0].clientY);
        };

        const onEnd = () => setIsDragging(false);

        if (isDragging) {
            window.addEventListener('mousemove', onMouseMove);
            window.addEventListener('mouseup', onEnd);
            window.addEventListener('touchmove', onTouchMove, { passive: false });
            window.addEventListener('touchend', onEnd);
        }

        return () => {
            window.removeEventListener('mousemove', onMouseMove);
            window.removeEventListener('mouseup', onEnd);
            window.removeEventListener('touchmove', onTouchMove);
            window.removeEventListener('touchend', onEnd);
        };
    }, [isDragging]);

    if (status === 'IDLE') return null;

    return (
        <div
            ref={elementRef}
            style={{
                left: `${position.x}px`,
                top: `${position.y}px`,
                position: 'fixed',
                zIndex: 500,
                transition: isDragging ? 'none' : 'box-shadow 0.3s, transform 0.3s'
            }}
            onMouseDown={onMouseDown}
            onTouchStart={onTouchStart}
            className={`
                group select-none cursor-grab active:cursor-grabbing
                animate-in fade-in
                ${isDragging ? 'shadow-2xl scale-[1.02]' : 'shadow-lg'}
            `}
        >
            <div className={`
                flex items-center gap-4 px-5 py-2.5 rounded-2xl border transition-all duration-500 backdrop-blur-xl
                ${isRunning
                    ? 'bg-white/95 border-blue-100 ring-1 ring-blue-500/10'
                    : 'bg-gray-50/95 border-gray-200'
                }
            `}>
                {/* Drag Handle Icon (Visible on hover) */}
                <div className="absolute -left-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-800 text-white rounded-md p-1 cursor-grab">
                    <Move className="w-3 h-3" />
                </div>

                {/* Status Pulse */}
                <div className="flex items-center gap-3">
                    <div className="relative">
                        <div className={`absolute -inset-1 rounded-full opacity-20 ${isRunning ? 'bg-green-400 animate-pulse' : 'bg-gray-400'}`}></div>
                        <div className={`relative flex items-center justify-center rounded-full h-4 w-4 ${isRunning ? 'bg-green-500 ring-4 ring-green-100 shadow-[0_0_12px_rgba(34,197,94,0.4)]' : 'bg-gray-400'}`}>
                            {isRunning ? (
                                <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                            ) : (
                                <X className="w-2.5 h-2.5 text-white" />
                            )}
                        </div>
                    </div>

                    <div className="flex flex-col">
                        <div className="flex items-center gap-1.5 opacity-60 text-slate-500">
                            <TimerIcon className="w-3 h-3" />
                            <span className="text-[9px] uppercase font-black tracking-[0.1em] leading-none">
                                {isRunning ? 'Recording active' : 'Session closed'}
                            </span>
                        </div>
                        <span className={`font-mono text-2xl font-black tracking-tight tabular-nums leading-none mt-1 ${isRunning ? 'text-slate-900' : 'text-slate-400'}`}>
                            {formatTime(timerSeconds)}
                        </span>
                    </div>
                </div>

                {/* Divider */}
                <div className="w-[1px] h-8 bg-slate-200/50 mx-1"></div>

                {/* Action Button */}
                {isRunning ? (
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            if (window.confirm("Are you sure you want to complete this session?")) {
                                stopTimer();
                            }
                        }}
                        className="group relative flex items-center justify-center h-10 w-10 bg-red-500 hover:bg-red-600 text-white rounded-xl shadow-lg shadow-red-200 transition-all active:scale-90 overflow-hidden"
                        title="Complete Session"
                    >
                        <div className="absolute inset-0 bg-gradient-to-t from-red-600/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                        <StopCircle className="w-5 h-5 relative z-10 group-hover:scale-110 transition-transform" />
                    </button>
                ) : (
                    <div className="flex flex-col items-center">
                        <div className="h-10 w-10 flex items-center justify-center bg-green-50 text-green-600 rounded-xl border border-green-100 shadow-sm">
                            <CheckCircle className="w-6 h-6" />
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
