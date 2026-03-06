
import * as React from 'react';

type TimerStatus = 'IDLE' | 'RUNNING' | 'COMPLETED';

interface TimerContextType {
    timerSeconds: number;
    status: TimerStatus;
    startTimer: () => void;
    stopTimer: () => void;
    resetTimer: () => void;
    formatTime: (seconds: number) => string;
}

const TimerContext = React.createContext<TimerContextType | undefined>(undefined);

export const TimerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [timerSeconds, setTimerSeconds] = React.useState(0);
    const [status, setStatus] = React.useState<TimerStatus>(() => {
        const saved = localStorage.getItem('timer_status');
        return (saved as TimerStatus) || 'IDLE';
    });

    const startTimeRef = React.useRef<number | null>(
        localStorage.getItem('timer_start_time') ? parseInt(localStorage.getItem('timer_start_time')!, 10) : null
    );

    const accumulatedTimeRef = React.useRef<number>(
        localStorage.getItem('timer_accumulated_time') ? parseInt(localStorage.getItem('timer_accumulated_time')!, 10) : 0
    );

    const formatTime = (totalSeconds: number) => {
        const h = Math.floor(totalSeconds / 3600);
        const m = Math.floor((totalSeconds % 3600) / 60);
        const s = totalSeconds % 60;
        return [h, m, s].map(v => v < 10 ? "0" + v : v).join(":");
    };

    const startTimer = () => {
        if (status === 'RUNNING') return;

        const now = Date.now();
        startTimeRef.current = now;
        localStorage.setItem('timer_start_time', String(now));
        localStorage.setItem('timer_status', 'RUNNING');
        setStatus('RUNNING');
    };

    const stopTimer = () => {
        if (status !== 'RUNNING') return;

        const elapsed = startTimeRef.current ? Math.floor((Date.now() - startTimeRef.current) / 1000) : 0;
        const finalSeconds = accumulatedTimeRef.current + elapsed;

        setTimerSeconds(finalSeconds);
        localStorage.setItem('timer_status', 'COMPLETED');
        localStorage.setItem('last_runtime', formatTime(finalSeconds));

        // Cleanup storage for running state but keep status
        localStorage.removeItem('timer_start_time');
        accumulatedTimeRef.current = 0;
        localStorage.setItem('timer_accumulated_time', '0');

        setStatus('COMPLETED');
    };

    const resetTimer = () => {
        setTimerSeconds(0);
        accumulatedTimeRef.current = 0;
        startTimeRef.current = null;
        localStorage.setItem('timer_accumulated_time', '0');
        localStorage.removeItem('timer_start_time');
        localStorage.setItem('timer_status', 'IDLE');
        setStatus('IDLE');
    };

    React.useEffect(() => {
        let interval: NodeJS.Timeout;

        if (status === 'RUNNING') {
            interval = setInterval(() => {
                const elapsed = startTimeRef.current ? Math.floor((Date.now() - startTimeRef.current) / 1000) : 0;
                setTimerSeconds(accumulatedTimeRef.current + elapsed);
            }, 1000);
        } else if (status === 'IDLE') {
            setTimerSeconds(0);
        } else if (status === 'COMPLETED') {
            // Just keep the last value
        }

        return () => clearInterval(interval);
    }, [status]);

    // Handle page refreshes: Sync timerSeconds initially if it was running
    React.useEffect(() => {
        if (status === 'RUNNING' && startTimeRef.current) {
            const elapsed = Math.floor((Date.now() - startTimeRef.current) / 1000);
            setTimerSeconds(accumulatedTimeRef.current + elapsed);
        } else if (status === 'COMPLETED') {
            const last = localStorage.getItem('last_runtime');
            if (last) {
                const parts = last.split(':').map(Number);
                if (parts.length === 3) {
                    setTimerSeconds(parts[0] * 3600 + parts[1] * 60 + parts[2]);
                }
            }
        }
    }, []);

    return (
        <TimerContext.Provider value={{ timerSeconds, status, startTimer, stopTimer, resetTimer, formatTime }}>
            {children}
        </TimerContext.Provider>
    );
};

export const useTimer = () => {
    const context = React.useContext(TimerContext);
    if (context === undefined) {
        throw new Error('useTimer must be used within a TimerProvider');
    }
    return context;
};
