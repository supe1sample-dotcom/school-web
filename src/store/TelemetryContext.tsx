import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Bus, ToastItem } from '../types/transit';

export interface BusTelemetrySnapshot {
  x: number;
  y: number;
  etaMinutes: number | null;
  telemetrySource: Bus['telemetrySource'];
  lastPing: string;
}

interface TelemetryContextValue {
  telemetryMap: Record<string, BusTelemetrySnapshot>;
  refreshBusPositions: () => void;
  refreshBusEta: (id: string) => void;
  resetTelemetry: () => void;
}

const TelemetryContext = createContext<TelemetryContextValue | null>(null);

interface TelemetryProviderProps {
  buses: Bus[];
  activeSchoolId: string;
  telemetryStreamEnabled: boolean;
  addToast: (message: string, variant?: ToastItem['variant']) => void;
  children: React.ReactNode;
}

export function mergeBusTelemetry(
  bus: Bus,
  telemetryMap: Record<string, BusTelemetrySnapshot>
): Bus {
  const snap = telemetryMap[bus.id];
  if (!snap) return bus;
  return {
    ...bus,
    x: snap.x,
    y: snap.y,
    etaMinutes: snap.etaMinutes,
    telemetrySource: snap.telemetrySource,
    lastPing: snap.lastPing,
  };
}

export const TelemetryProvider: React.FC<TelemetryProviderProps> = ({
  buses,
  activeSchoolId,
  telemetryStreamEnabled,
  addToast,
  children,
}) => {
  const [telemetryMap, setTelemetryMap] = useState<Record<string, BusTelemetrySnapshot>>({});

  // Keep refs of structural buses & latest telemetry so interval and ETA refresh work reliably
  const busesRef = React.useRef<Bus[]>(buses);
  busesRef.current = buses;
  const telemetryMapRef = React.useRef<Record<string, BusTelemetrySnapshot>>(telemetryMap);
  telemetryMapRef.current = telemetryMap;

  useEffect(() => {
    if (!telemetryStreamEnabled) return;

    const timer = window.setInterval(() => {
      const nowStr = new Date().toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });

      setTelemetryMap((prev) => {
        const next: Record<string, BusTelemetrySnapshot> = { ...prev };
        let changed = false;

        for (const b of busesRef.current) {
          if (b.school_id !== activeSchoolId || b.status !== 'Online') continue;
          const current = prev[b.id] ?? {
            x: b.x,
            y: b.y,
            etaMinutes: b.etaMinutes,
            telemetrySource: b.telemetrySource,
            lastPing: b.lastPing,
          };
          const dx = (50 - current.x) * 0.04 + (Math.random() * 1.4 - 0.7);
          const dy = (49 - current.y) * 0.04 + (Math.random() * 1.4 - 0.7);
          const nextX = Math.min(88, Math.max(12, Number((current.x + dx).toFixed(1))));
          const nextY = Math.min(86, Math.max(14, Number((current.y + dy).toFixed(1))));
          const dist = Math.hypot(50 - nextX, 49 - nextY);
          const nextEta = Math.max(1, Math.round(dist / 3.5));

          next[b.id] = {
            x: nextX,
            y: nextY,
            etaMinutes: nextEta,
            telemetrySource: 'Simulated Telemetry',
            lastPing: nowStr,
          };
          changed = true;
        }

        return changed ? next : prev;
      });
    }, 3500);

    return () => window.clearInterval(timer);
  }, [telemetryStreamEnabled, activeSchoolId]);

  const refreshBusPositions = useCallback(() => {
    const nowStr = new Date().toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });

    setTelemetryMap((prev) => {
      const next: Record<string, BusTelemetrySnapshot> = { ...prev };
      for (const b of busesRef.current) {
        if (b.school_id !== activeSchoolId || b.status !== 'Online') continue;
        const current = prev[b.id] ?? {
          x: b.x,
          y: b.y,
          etaMinutes: b.etaMinutes,
          telemetrySource: b.telemetrySource,
          lastPing: b.lastPing,
        };
        const dx = (50 - current.x) * 0.06 + (Math.random() * 2.4 - 1.2);
        const dy = (49 - current.y) * 0.06 + (Math.random() * 2.4 - 1.2);
        const nextX = Math.min(88, Math.max(12, Number((current.x + dx).toFixed(1))));
        const nextY = Math.min(86, Math.max(14, Number((current.y + dy).toFixed(1))));
        const dist = Math.hypot(50 - nextX, 49 - nextY);
        const nextEta = Math.max(1, Math.round(dist / 3.5));

        next[b.id] = {
          x: nextX,
          y: nextY,
          etaMinutes: nextEta,
          telemetrySource: 'Simulated Telemetry',
          lastPing: nowStr,
        };
      }
      return next;
    });

    addToast('Telemetry positions refreshed');
  }, [activeSchoolId, addToast]);

  const refreshBusEta = useCallback(
    (id: string) => {
      const target = busesRef.current.find((b) => b.id === id);
      if (!target) return;

      const nowStr = new Date().toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });

      const current = telemetryMapRef.current[id] ?? {
        x: target.x,
        y: target.y,
        etaMinutes: target.etaMinutes,
        telemetrySource: target.telemetrySource,
        lastPing: target.lastPing,
      };
      const dist = Math.hypot(50 - current.x, 49 - current.y);
      const computedEta =
        target.status === 'Online'
          ? Math.max(1, Math.round(dist / 3.5) + (Math.random() > 0.5 ? 0 : 1))
          : Math.max(2, Math.round(dist / 3.2));

      const finalEta =
        target.status === 'Online' ? computedEta : current.etaMinutes ?? computedEta;
      const toastMsg =
        target.status === 'Online'
          ? `${target.number} ETA refreshed: ${finalEta} min`
          : `${target.number} estimated ETA: ${finalEta} min (${target.status})`;

      setTelemetryMap((prev) => ({
        ...prev,
        [id]: {
          ...current,
          etaMinutes: finalEta,
          lastPing: nowStr,
        },
      }));

      addToast(toastMsg, 'info');
    },
    [addToast]
  );

  const resetTelemetry = useCallback(() => {
    setTelemetryMap({});
  }, []);

  const value = useMemo<TelemetryContextValue>(
    () => ({
      telemetryMap,
      refreshBusPositions,
      refreshBusEta,
      resetTelemetry,
    }),
    [telemetryMap, refreshBusPositions, refreshBusEta, resetTelemetry]
  );

  return <TelemetryContext.Provider value={value}>{children}</TelemetryContext.Provider>;
};

export function useBusTelemetry(): TelemetryContextValue {
  const ctx = useContext(TelemetryContext);
  if (!ctx) {
    throw new Error('useBusTelemetry must be used within TelemetryProvider');
  }
  return ctx;
}
