import React, { useEffect, useRef, useState } from 'react';

interface LongPressButtonProps {
  onLongPress: () => void;
  durationMs?: number;
  className?: string;
  fillClassName?: string;
  children: React.ReactNode;
  title?: string;
  ariaLabel?: string;
  disabled?: boolean;
}

export const LongPressButton: React.FC<LongPressButtonProps> = ({
  onLongPress,
  durationMs = 2500,
  className = '',
  fillClassName = 'bg-primary/25',
  children,
  title,
  ariaLabel,
  disabled = false,
}) => {
  const [isPressing, setIsPressing] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const startTimeRef = useRef<number>(0);
  const animFrameRef = useRef<number | null>(null);
  const triggeredRef = useRef<boolean>(false);

  const stopPress = () => {
    setIsPressing(false);
    setElapsedMs(0);
    if (animFrameRef.current !== null) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
  };

  const beginHold = () => {
    if (disabled || isPressing) return;
    triggeredRef.current = false;
    setIsPressing(true);
    setElapsedMs(0);
    startTimeRef.current = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTimeRef.current;
      if (elapsed >= durationMs) {
        if (!triggeredRef.current) {
          triggeredRef.current = true;
          stopPress();
          onLongPress();
        }
        return;
      }
      setElapsedMs(elapsed);
      animFrameRef.current = requestAnimationFrame(tick);
    };

    animFrameRef.current = requestAnimationFrame(tick);
  };

  const startPointerPress = (e: React.MouseEvent | React.TouchEvent) => {
    if ('button' in e && e.button !== 0) return;
    beginHold();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      if (!e.repeat) {
        beginHold();
      }
    }
  };

  const handleKeyUp = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      stopPress();
    }
  };

  useEffect(() => {
    return () => {
      if (animFrameRef.current !== null) {
        cancelAnimationFrame(animFrameRef.current);
      }
    };
  }, []);

  const progress = Math.min(100, (elapsedMs / durationMs) * 100);
  const remainingSec = Math.max(0, (durationMs - elapsedMs) / 1000).toFixed(1);

  return (
    <button
      type="button"
      data-long-press="true"
      disabled={disabled}
      onMouseDown={startPointerPress}
      onMouseUp={stopPress}
      onMouseLeave={stopPress}
      onBlur={stopPress}
      onTouchStart={startPointerPress}
      onTouchEnd={stopPress}
      onTouchCancel={stopPress}
      onKeyDown={handleKeyDown}
      onKeyUp={handleKeyUp}
      onContextMenu={(e) => e.preventDefault()}
      title={title}
      aria-label={ariaLabel}
      className={`relative overflow-hidden select-none min-h-11 sm:min-h-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50 disabled:pointer-events-none ${className}`}
    >
      {isPressing && (
        <span
          aria-hidden="true"
          className={`absolute inset-y-0 left-0 pointer-events-none transition-none ${fillClassName}`}
          style={{ width: `${progress}%` }}
        />
      )}
      <span className="relative z-10 inline-flex items-center justify-center gap-1.5">
        {children}
        {isPressing && (
          <span className="font-mono text-[11px] font-semibold tabular-nums">
            {remainingSec}s
          </span>
        )}
      </span>
    </button>
  );
};
