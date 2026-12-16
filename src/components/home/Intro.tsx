'use client';

import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import SilkBackground from '@/components/silk/SilkBackground';
import { LOGO_INTRO_END } from '@/components/logo/SignatureLogo';


const SETTLE_PAUSE = 300;
export const SETTLE_DURATION = 0.9;
export const SETTLE_EASE = [0.65, 0, 0.35, 1] as const;

type IntroValue = {
    settled: boolean;
    skipped: boolean;
    still: boolean;
    onLogoDrawn: () => void;
};

const IntroContext = createContext<IntroValue>({
    settled: true,
    skipped: false,
    still: true,
    onLogoDrawn: () => { },
});

export const useIntro = () => useContext(IntroContext);

const SKIP_EVENTS = ['wheel', 'touchmove', 'pointerdown', 'keydown'] as const;

const Intro = ({ children }: { children: ReactNode }) => {
    const reduceMotion = useReducedMotion();
    const [settled, setSettled] = useState(false);
    const [skipped, setSkipped] = useState(false);
    const [silkMounted, setSilkMounted] = useState(true);

    const settle = useCallback(() => setSettled(true), []);

    const onLogoDrawn = useCallback(() => {
        setTimeout(settle, SETTLE_PAUSE);
    }, [settle]);

    useEffect(() => {
        if (reduceMotion) setSettled(true);
    }, [reduceMotion]);

    useEffect(() => {
        const id = setTimeout(settle, (LOGO_INTRO_END + 1) * 1000);
        return () => clearTimeout(id);
    }, [settle]);

    useEffect(() => {
        if (settled) return;
        const skip = () => {
            setSkipped(true);
            setSettled(true);
        };
        SKIP_EVENTS.forEach(e => window.addEventListener(e, skip, { passive: true }));
        return () => SKIP_EVENTS.forEach(e => window.removeEventListener(e, skip));
    }, [settled]);

    useEffect(() => {
        const root = document.documentElement;
        root.style.overflow = settled ? '' : 'hidden';
        return () => { root.style.overflow = ''; };
    }, [settled]);

    const still = !!reduceMotion;

    return (
        <IntroContext.Provider value={{ settled, skipped, still, onLogoDrawn }}>
            {silkMounted && (
                <motion.div
                    aria-hidden
                    className="pointer-events-none fixed inset-0"
                    initial={false}
                    animate={{ opacity: settled ? 0 : 1 }}
                    transition={{ duration: still ? 0 : SETTLE_DURATION, ease: SETTLE_EASE }}
                    onAnimationComplete={() => { if (settled) setSilkMounted(false); }}
                >
                    <SilkBackground />
                </motion.div>
            )}
            <div className="relative">{children}</div>
        </IntroContext.Provider>
    );
};

export const Reveal = ({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) => {
    const { settled, still } = useIntro();
    return (
        <motion.div
            className={className}
            initial={{ opacity: 0, y: 12 }}
            animate={settled ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
            transition={still ? { duration: 0 } : { duration: 0.6, ease: 'easeOut', delay: SETTLE_DURATION + delay }}
            style={{ pointerEvents: settled ? 'auto' : 'none' }}
        >
            {children}
        </motion.div>
    );
};

export default Intro;
