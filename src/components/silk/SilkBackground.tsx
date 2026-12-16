'use client';
import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import type { SilkProps } from './Silk';
import { useAccent } from '@/components/layout/AccentProvider';

const Silk = dynamic(() => import('./Silk'), { ssr: false });

const SilkBackground = (props: Omit<SilkProps, 'color' | 'active'>) => {
    const { silk } = useAccent();
    const containerRef = useRef<HTMLDivElement>(null);
    const [visible, setVisible] = useState(true);

    useEffect(() => {
        const el = containerRef.current;
        if (!el || typeof IntersectionObserver === 'undefined') return;

        const observer = new IntersectionObserver(
            ([entry]) => setVisible(entry.isIntersecting),
            { threshold: 0 }
        );
        observer.observe(el);
        return () => observer.disconnect();
    }, []);

    return (
        <div
            ref={containerRef}
            className="absolute inset-0"
            style={{
                background: `linear-gradient(140deg, ${silk} 0%, #171717 100%)`,
                transition: 'background 500ms',
            }}
        >
            <Silk
                speed={10}
                scale={0.75}
                noiseIntensity={7.1}
                rotation={1.53}
                {...props}
                color={silk}
                active={visible}
            />
        </div>
    );
};

export default SilkBackground;
