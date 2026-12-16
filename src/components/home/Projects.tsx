'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, PanInfo } from 'framer-motion'
import Image, { StaticImageData } from 'next/image'
import calent from '../../../public/uploads/projects/calent-icon.webp'
import mindfuul from '../../../public/uploads/projects/mindfuul-preview.webp'
import archive from '../../../public/uploads/projects/archive-icon.webp'

type Project = {
    name: string;
    description: string;
    href: string;
    preview: StaticImageData;
}

const projects: Project[] = [
    {
        name: 'Mindfuul',
        description: 'A guided journaling app that prevents doomscrolling.',
        href: 'https://mindfuul.com',
        preview: mindfuul,
    },
    {
        name: 'Calent',
        description: 'A simple calendar app for students, without the clunkiness of the popular ones.',
        href: 'https://calent.xyz',
        preview: calent,
    },
    {
        name: 'Photography Archive',
        description: 'A simple photography portfolio that showcases my work through a sliding carousel of images.',
        href: 'https://photo.mase.zip',
        preview: archive,
    },
]

const SWIPE_DISTANCE = 60;
const SWIPE_VELOCITY = 400;

const slide = {
    enter: (dir: number) => ({ x: `${dir * 100}%` }),
    center: { x: '0%' },
    exit: (dir: number) => ({ x: `${dir * -100}%` }),
}

const Projects = () => {
    const [[index, dir], setState] = useState<[number, number]>([0, 0]);
    const dragged = useRef(false);

    const go = useCallback((step: number) => {
        setState(([i]) => [(i + step + projects.length) % projects.length, step]);
    }, []);

    const goTo = (target: number) => {
        if (target !== index) setState([target, target > index ? 1 : -1]);
    };

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'ArrowRight') go(1);
            if (e.key === 'ArrowLeft') go(-1);
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [go]);

    const onDragEnd = (_: unknown, { offset, velocity }: PanInfo) => {
        if (offset.x < -SWIPE_DISTANCE || velocity.x < -SWIPE_VELOCITY) go(1);
        else if (offset.x > SWIPE_DISTANCE || velocity.x > SWIPE_VELOCITY) go(-1);
    };

    const project = projects[index];

    return (
        <section id="work" aria-roledescription="carousel" className="flex min-h-0 flex-1 flex-col pt-12 md:pt-16">
            <div className="flex items-baseline justify-between text-base md:text-lg">
                <h2 className="text-white">Projects</h2>
                <div className="flex items-center gap-3">
                    <button type="button" onClick={() => go(-1)} aria-label="Previous project" className="cursor-pointer px-1 text-accent transition-[color,transform] duration-300 hover:-translate-x-0.5">
                        ←
                    </button>
                    <div className="flex items-center" role="tablist" aria-label="Projects">
                        {projects.map((p, i) => (
                            <button
                                key={p.name}
                                type="button"
                                role="tab"
                                aria-selected={i === index}
                                aria-label={p.name}
                                onClick={() => goTo(i)}
                                className="group/dot flex h-6 w-5 cursor-pointer items-center justify-center"
                            >
                                <span
                                    className={`block rounded-full transition-all duration-300 ${i === index
                                        ? 'size-2.5 bg-white'
                                        : 'size-1.5 bg-white/30 group-hover/dot:bg-white/60'}`}
                                />
                            </button>
                        ))}
                    </div>
                    <button type="button" onClick={() => go(1)} aria-label="Next project" className="cursor-pointer px-1 text-accent transition-[color,transform] duration-300 hover:translate-x-0.5">
                        →
                    </button>
                </div>
            </div>

            <div className="relative min-h-0 flex-1 overflow-x-clip mt-6 md:mt-8">
                <AnimatePresence initial={false} custom={dir}>
                    <motion.a
                        key={project.name}
                        href={project.href}
                        target="_blank"
                        rel="noopener"
                        custom={dir}
                        variants={slide}
                        initial="enter"
                        animate="center"
                        exit="exit"
                        transition={{ duration: 0.55, ease: [0.65, 0, 0.35, 1] }}
                        drag="x"
                        dragConstraints={{ left: 0, right: 0 }}
                        dragElastic={0.25}
                        onDragStart={() => { dragged.current = true; }}
                        onDragEnd={onDragEnd}
                        onClick={e => {
                            if (dragged.current) e.preventDefault();
                            dragged.current = false;
                        }}
                        className="group absolute inset-0 flex flex-col touch-pan-y"
                    >
                        <h3 className="text-base md:text-lg text-white">
                            {project.name}{' '}
                            <span className="inline-block text-accent transition-[color,transform] duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5">
                                ↗
                            </span>
                        </h3>
                        <p className="text-base md:text-lg leading-relaxed text-white/55">
                            {project.description}
                        </p>
                        <div className="mt-5 min-h-0 flex-1" style={{ containerType: 'size' }}>
                            <Image
                                src={project.preview}
                                alt={`${project.name} preview`}
                                sizes="(max-width: 688px) 100vw, 640px"
                                draggable={false}
                                priority={index === 0}
                                className="h-auto rounded-xl transition-opacity duration-300 group-hover:opacity-90"
                                style={{ width: `min(100cqw, calc(100cqh * ${project.preview.width / project.preview.height}))` }}
                            />
                        </div>
                    </motion.a>
                </AnimatePresence>
            </div>
        </section>
    )
}

export default Projects;
