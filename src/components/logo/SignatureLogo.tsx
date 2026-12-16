'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { LOGO_GLYPHS, LOGO_VIEWBOX } from './logoPaths';

const INTRO_DELAY = 1.7;
const STROKE_PX = 1.1;
const VIEWBOX_WIDTH = Number(LOGO_VIEWBOX.split(' ')[2]);
const EASE = [0.65, 0, 0.35, 1] as const;

const TIMING = (() => {
    let small = 0;
    return LOGO_GLYPHS.map((glyph, i) => {
        if (glyph.swash) {
            small = 0;
            return { start: i === 0 ? 0 : 1.2, duration: 1.05 };
        }
        const start = i < 5 ? 0.7 + 0.11 * small : 1.5 + 0.08 * small;
        small++;
        return { start, duration: 0.5 };
    });
})();

const FILL_DURATION = 0.5;
const TOTAL = Math.max(...TIMING.map(t => t.start + t.duration + FILL_DURATION));

const ERASE_STAGGER = 0.06;
const ERASE_TIMING = LOGO_GLYPHS.map((glyph, i) => ({
    start: (LOGO_GLYPHS.length - 1 - i) * ERASE_STAGGER,
    duration: glyph.swash ? 0.5 : 0.35,
}));
const ERASE_UNDRAW_AT = 0.3;
const ERASE_TOTAL = Math.max(...ERASE_TIMING.map(t => t.start + ERASE_UNDRAW_AT + t.duration));

export const LOGO_INTRO_END = INTRO_DELAY + TOTAL;

type SignatureLogoProps = {
    className?: string;
    instant?: boolean;
    onDrawn?: () => void;
    delay?: number;
    interactive?: boolean;
    replayKey?: number;
    onReplayed?: () => void;
};

const SignatureLogo = ({
    className = '',
    instant = false,
    onDrawn,
    delay = INTRO_DELAY,
    interactive = true,
    replayKey,
    onReplayed,
}: SignatureLogoProps) => {
    const reduceMotion = useReducedMotion();
    const [run, setRun] = useState(0);
    const [snapRun, setSnapRun] = useState(-1);
    const [erasing, setErasing] = useState(false);
    const svgRef = useRef<SVGSVGElement>(null);
    const [strokeWidth, setStrokeWidth] = useState(9);
    useEffect(() => {
        const svg = svgRef.current;
        if (!svg) return;
        const observer = new ResizeObserver(([entry]) => {
            const width = entry.contentRect.width;
            if (width > 0) setStrokeWidth(STROKE_PX * VIEWBOX_WIDTH / width);
        });
        observer.observe(svg);
        return () => observer.disconnect();
    }, []);
    const drawing = useRef(true);
    const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
    const onDrawnRef = useRef(onDrawn);
    useEffect(() => { onDrawnRef.current = onDrawn; }, [onDrawn]);
    const onReplayedRef = useRef(onReplayed);
    useEffect(() => { onReplayedRef.current = onReplayed; }, [onReplayed]);

    const finishAfter = useCallback((seconds: number, then?: () => void) => {
        clearTimeout(timer.current);
        drawing.current = true;
        timer.current = setTimeout(() => {
            drawing.current = false;
            then?.();
        }, seconds * 1000);
    }, []);

    useEffect(() => {
        finishAfter(delay + TOTAL, () => onDrawnRef.current?.());
        return () => clearTimeout(timer.current);
    }, [finishAfter]);

    useEffect(() => {
        if (!instant || !drawing.current) return;
        clearTimeout(timer.current);
        drawing.current = false;
        setSnapRun(run + 1);
        setRun(run + 1);
    }, [instant]);

    const replay = useCallback(() => {
        if (reduceMotion || drawing.current) return;
        setErasing(true);
        finishAfter(ERASE_TOTAL, () => {
            setErasing(false);
            setRun(r => r + 1);
            finishAfter(TOTAL, () => onReplayedRef.current?.());
        });
    }, [reduceMotion, finishAfter]);

    useEffect(() => {
        if (replayKey) replay();
    }, [replayKey, replay]);

    const hoverReplay = interactive ? replay : undefined;

    const snap = reduceMotion || run === snapRun;
    const baseDelay = run === 0 ? delay : 0;

    return (
        <svg
            ref={svgRef}
            role="img"
            aria-label="Mason Boulier"
            viewBox={LOGO_VIEWBOX}
            onPointerEnter={e => { if (e.pointerType === 'mouse') hoverReplay?.(); }}
            onClick={hoverReplay}
            className={`block w-full overflow-visible text-accent transition-colors duration-500 ${className}`}
        >
            <g key={run}>
                {LOGO_GLYPHS.map((glyph, i) => {
                    const { start, duration } = TIMING[i];
                    const fillAt = baseDelay + start + duration * 0.7;
                    const erase = ERASE_TIMING[i];
                    return (
                        <motion.path
                            key={i}
                            d={glyph.d}
                            fill="currentColor"
                            stroke="currentColor"
                            strokeWidth={strokeWidth}
                            strokeLinejoin="round"
                            initial={{ pathLength: 0, fillOpacity: 0, strokeOpacity: 1 }}
                            animate={erasing
                                ? { pathLength: 0, fillOpacity: 0, strokeOpacity: 1 }
                                : { pathLength: 1, fillOpacity: 1, strokeOpacity: 0 }}
                            transition={erasing ? {
                                strokeOpacity: { delay: erase.start, duration: 0.15 },
                                fillOpacity: { delay: erase.start + 0.05, duration: 0.25, ease: 'easeIn' },
                                pathLength: { delay: erase.start + ERASE_UNDRAW_AT, duration: erase.duration, ease: EASE },
                            } : snap ? { duration: 0 } : {
                                pathLength: { delay: baseDelay + start, duration, ease: EASE },
                                fillOpacity: { delay: fillAt, duration: FILL_DURATION, ease: 'easeOut' },
                                strokeOpacity: { delay: fillAt + FILL_DURATION, duration: 0.3 },
                            }}
                        />
                    );
                })}
            </g>
        </svg>
    );
};

export default SignatureLogo;
