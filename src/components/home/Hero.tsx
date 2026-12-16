'use client';

import { motion } from 'framer-motion';
import SignatureLogo from '@/components/logo/SignatureLogo';
import StaggeredLink from '@/components/ui/StaggeredLink';
import { Reveal, SETTLE_DURATION, SETTLE_EASE, useIntro } from './Intro';

const Hero = () => {
    const { settled, skipped, still, onLogoDrawn } = useIntro();

    return (
        <header>
            <div className="relative w-[min(300px,70vw)] aspect-[10315/1590]">
                <div className={settled ? 'absolute inset-0' : 'fixed inset-0 z-30 flex items-center justify-center'}>
                    <motion.div
                        layout
                        transition={{ layout: { duration: still ? 0 : SETTLE_DURATION, ease: SETTLE_EASE } }}
                        className={settled ? 'w-full cursor-pointer' : 'w-[min(1300px,90vw)]'}
                    >
                        <SignatureLogo instant={skipped} onDrawn={onLogoDrawn} />
                    </motion.div>
                </div>
            </div>

            <Reveal className="pt-6">
                <p className="text-base md:text-lg leading-relaxed text-white/75">
                    Auburn University, Class of 2028
                    <br />
                    B.S. Computer Science | AI Engineering UCRT
                </p>
                <div className="flex gap-6 pt-4 text-sm md:text-base text-accent transition-colors duration-500">
                    <StaggeredLink href="https://github.com/mbouli">GitHub</StaggeredLink>
                    <StaggeredLink href="https://linkedin.com/in/masonboulier">LinkedIn</StaggeredLink>
                    <StaggeredLink href="https://mase.zip" newTab={true}>Photo Archive</StaggeredLink>
                    <StaggeredLink href="/404">???</StaggeredLink>
                </div>
            </Reveal>
        </header>
    )
}

export default Hero;
