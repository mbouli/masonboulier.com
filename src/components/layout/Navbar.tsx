'use client';
import { useState, useEffect, ReactNode } from "react";
import { motion, MotionValue, useScroll, useTransform } from "framer-motion";
import StaggeredLink from "@/components/ui/StaggeredLink";
import { useAccent } from "./AccentProvider";

const NAV_BAND = 76;

const Navbar = () => {
    const [currentTime, setCurrentTime] = useState('');
    const [overWork, setOverWork] = useState(false);
    const { cycle } = useAccent();
    const { scrollY } = useScroll();
    const opacity = useTransform(scrollY, [0, 120], [0, 1]);

    useEffect(() => {
        const section = document.getElementById('work');
        if (!section) return;

        const check = () => {
            const { top, bottom } = section.getBoundingClientRect();
            setOverWork(top <= NAV_BAND && bottom >= 0);
        };

        check();
        window.addEventListener('scroll', check, { passive: true });
        window.addEventListener('resize', check);

        return () => {
            window.removeEventListener('scroll', check);
            window.removeEventListener('resize', check);
        };
    }, []);

    useEffect(() => {
        const updateTime = () => {
            const now = new Date();
            const options: Intl.DateTimeFormatOptions = {
                hour: '2-digit',
                minute: '2-digit',
                hour12: true,
                timeZone: 'America/Chicago'
            };
            setCurrentTime(now.toLocaleTimeString('en-US', options));
        };

        updateTime();
        const intervalId = setInterval(updateTime, 1000);

        return () => clearInterval(intervalId);
    }, []);

    return (
        <nav className="fixed px-3 md:px-9 py-2 top-5 left-0 right-0 z-20 w-full flex justify-between items-center text-lg font-bold text-black">
            <div className={`space-x-4 md:space-x-8 text-xs font-bold md:text-sm transition-colors duration-300 ${overWork ? 'text-stone-300' : 'text-accent'}`}>
                <h1 className="link">
                    <button
                        type="button"
                        onClick={cycle}
                        aria-label="Change the site's accent color"
                        className="cursor-pointer select-none"
                    >
                        Time (CST) — {currentTime}
                    </button>
                </h1>
            </div>
        </nav>
    )
}

export default Navbar
