'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import Matter from 'matter-js';
import SignatureLogo from './SignatureLogo';
import StaggeredLink from '@/components/ui/StaggeredLink';
import { LOGO_GLYPHS, LOGO_VIEWBOX } from './logoPaths';
import { LETTER_SHAPES } from './letterShapes';

const { Bodies, Body, Bounds, Composite, Engine, Mouse, MouseConstraint, Vertices } = Matter;

const [VB_X, VB_Y, VB_W] = LOGO_VIEWBOX.split(' ').map(Number);
const DRAW_DELAY = 0.3;
const HOLD_MS = 500;
const STEP_MS = 1000 / 120;
const MAX_SPEED = 42;
const WALL = 400;
const RETURN_MS = 900;

type Phase = 'drawing' | 'falling' | 'returning' | 'redrawing';

type Placement = {
    ox: number;
    oy: number;
    s: number;
    home: Matter.Vector[];
};

const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

const FallingLogo = () => {
    const reduceMotion = useReducedMotion();
    const [phase, setPhase] = useState<Phase>('drawing');
    const [replayKey, setReplayKey] = useState(0);

    const logoBoxRef = useRef<HTMLDivElement>(null);
    const worldRef = useRef<HTMLDivElement>(null);
    const floorRef = useRef<HTMLDivElement>(null);
    const glyphRefs = useRef<(SVGGElement | null)[]>([]);

    const engineRef = useRef<Matter.Engine>(null);
    const bodiesRef = useRef<Matter.Body[]>([]);
    const wallsRef = useRef<Matter.Body[]>([]);
    const placementRef = useRef<Placement>(null);
    const mouseConstraintRef = useRef<Matter.MouseConstraint>(null);
    const phaseRef = useRef<Phase>('drawing');
    useEffect(() => { phaseRef.current = phase; }, [phase]);

    const place = useCallback((i: number, x: number, y: number, angle: number) => {
        const el = glyphRefs.current[i];
        const p = placementRef.current;
        if (!el || !p) return;
        const cos = Math.cos(angle), sin = Math.sin(angle);
        const dx = p.ox - p.home[i].x, dy = p.oy - p.home[i].y;
        el.setAttribute('transform', `matrix(${p.s * cos} ${p.s * sin} ${-p.s * sin} ${p.s * cos} ${cos * dx - sin * dy + x} ${sin * dx + cos * dy + y})`);
    }, []);

    const layoutWalls = useCallback(() => {
        const [floor, left, right, ceiling] = wallsRef.current;
        if (!floor) return;
        const line = floorRef.current?.getBoundingClientRect();
        if (!line) return;
        const w = window.innerWidth, h = window.innerHeight;
        const floorY = line.top;
        Body.setPosition(floor, { x: w / 2, y: floorY + WALL / 2 });
        Body.setPosition(left, { x: line.left - WALL / 2, y: floorY - 5 * h });
        Body.setPosition(right, { x: line.right + WALL / 2, y: floorY - 5 * h });
        Body.setPosition(ceiling, { x: w / 2, y: floorY - 10 * h - WALL / 2 });
        for (const b of bodiesRef.current) {
            const half = (b.bounds.max.x - b.bounds.min.x) / 2;
            const x = Math.min(Math.max(b.position.x, line.left + half), line.right - half);
            const y = Math.min(b.position.y, floorY - (b.bounds.max.y - b.bounds.min.y) / 2);
            if (x !== b.position.x || y !== b.position.y) {
                Body.setPosition(b, { x, y });
                Matter.Sleeping.set(b, false);
            }
        }
    }, []);

    useEffect(() => {
        if (reduceMotion !== false) return;
        const world = worldRef.current!;
        const engine = Engine.create({ enableSleeping: true, positionIterations: 10, velocityIterations: 8 });
        engine.gravity.scale = 0.0014;
        engineRef.current = engine;

        const wall = (w: number, h: number) => Bodies.rectangle(0, 0, w, h, { isStatic: true, friction: 0.6 });
        const big = 40000;
        wallsRef.current = [wall(big, WALL), wall(WALL, big), wall(WALL, big), wall(big, WALL)];
        Composite.add(engine.world, wallsRef.current);
        layoutWalls();

        const mouse = Mouse.create(world);
        const m = mouse as unknown as { mousewheel: EventListener };
        mouse.element.removeEventListener('wheel', m.mousewheel);
        mouse.element.removeEventListener('mousewheel', m.mousewheel);
        mouse.element.removeEventListener('DOMMouseScroll', m.mousewheel);
        const mc = MouseConstraint.create(engine, {
            mouse,
            constraint: { stiffness: 0.2, damping: 0.1, render: { visible: false } } as Matter.IConstraintDefinition,
        });
        mouseConstraintRef.current = mc;
        Composite.add(engine.world, mc);

        const overLetter = (pt: Matter.Vector) => bodiesRef.current.some(b =>
            Bounds.contains(b.bounds, pt) && b.parts.slice(1).some(part => Vertices.contains(part.vertices, pt)));
        const cursorFor = (e: PointerEvent, pressed: boolean) => {
            const over = overLetter({ x: e.clientX, y: e.clientY });
            world.style.cursor = (pressed && over) || mc.body ? 'grabbing' : over ? 'grab' : '';
        };
        const onMove = (e: PointerEvent) => cursorFor(e, e.buttons > 0);
        const onDown = (e: PointerEvent) => cursorFor(e, true);
        const onUp = (e: PointerEvent) => {
            world.style.cursor = overLetter({ x: e.clientX, y: e.clientY }) ? 'grab' : '';
        };
        world.addEventListener('pointermove', onMove);
        world.addEventListener('pointerdown', onDown);
        world.addEventListener('pointerup', onUp);

        Matter.Events.on(engine, 'beforeUpdate', () => {
            for (const b of bodiesRef.current) {
                const speed = Math.hypot(b.velocity.x, b.velocity.y);
                if (speed > MAX_SPEED) Body.setVelocity(b, { x: b.velocity.x * MAX_SPEED / speed, y: b.velocity.y * MAX_SPEED / speed });
                if (Math.abs(b.angularVelocity) > 0.35) Body.setAngularVelocity(b, Math.sign(b.angularVelocity) * 0.35);
            }
        });

        let raf = 0, last = performance.now(), acc = 0;
        const loop = (now: number) => {
            raf = requestAnimationFrame(loop);
            acc = Math.min(acc + now - last, 50);
            last = now;
            if (phaseRef.current !== 'falling') { acc = 0; return; }
            while (acc >= STEP_MS) {
                Engine.update(engine, STEP_MS);
                acc -= STEP_MS;
            }
            bodiesRef.current.forEach((b, i) => {
                if (!b.isSleeping) place(i, b.position.x, b.position.y, b.angle);
            });
        };
        raf = requestAnimationFrame(loop);

        const onResize = () => layoutWalls();
        window.addEventListener('resize', onResize);
        const floorObserver = new ResizeObserver(onResize);
        if (floorRef.current) floorObserver.observe(floorRef.current);
        return () => {
            cancelAnimationFrame(raf);
            window.removeEventListener('resize', onResize);
            floorObserver.disconnect();
            world.removeEventListener('pointermove', onMove);
            world.removeEventListener('pointerdown', onDown);
            world.removeEventListener('pointerup', onUp);
            Engine.clear(engine);
            Composite.clear(engine.world, false);
        };
    }, [reduceMotion, layoutWalls, place]);

    const drop = useCallback(() => {
        const engine = engineRef.current;
        const box = logoBoxRef.current;
        if (!engine || !box) return;
        setTimeout(() => {
            const rect = box.getBoundingClientRect();
            const s = rect.width / VB_W;
            const ox = rect.left - VB_X * s, oy = rect.top - VB_Y * s;

            Composite.remove(engine.world, bodiesRef.current);
            const bodies = LETTER_SHAPES.map(shapes => {
                const parts = shapes.map(poly => {
                    const verts = poly.map(([x, y]) => ({ x: x * s + ox, y: y * s + oy }));
                    return Body.create({ position: Vertices.centre(verts), vertices: verts });
                });
                const body = Body.create({ parts, friction: 0.5, frictionStatic: 0.8, restitution: 0.18, frictionAir: 0.006 });
                Body.setVelocity(body, { x: (Math.random() - 0.5) * 1.6, y: -Math.random() * 1.2 });
                Body.setAngularVelocity(body, (Math.random() - 0.5) * 0.03);
                return body;
            });
            bodiesRef.current = bodies;
            placementRef.current = { ox, oy, s, home: bodies.map(b => ({ ...b.position })) };
            Composite.add(engine.world, bodies);
            layoutWalls();
            bodies.forEach((b, i) => place(i, b.position.x, b.position.y, 0));
            setPhase('falling');
        }, HOLD_MS);
    }, [layoutWalls, place]);

    const putBack = useCallback(() => {
        const p = placementRef.current;
        if (!p || phaseRef.current !== 'falling') return;
        setPhase('returning');
        const from = bodiesRef.current.map(b => ({
            x: b.position.x,
            y: b.position.y,
            angle: Math.atan2(Math.sin(b.angle), Math.cos(b.angle)),
        }));
        const start = performance.now();
        const stagger = 30;
        const total = RETURN_MS + stagger * (from.length - 1);
        const tick = (now: number) => {
            from.forEach((f, i) => {
                const t = easeInOutCubic(Math.min(Math.max((now - start - i * stagger) / RETURN_MS, 0), 1));
                place(i, f.x + (p.home[i].x - f.x) * t, f.y + (p.home[i].y - f.y) * t, f.angle * (1 - t));
            });
            if (now - start < total) requestAnimationFrame(tick);
            else {
                setPhase('redrawing');
                setReplayKey(k => k + 1);
            }
        };
        requestAnimationFrame(tick);
    }, [place]);

    const physical = phase === 'falling' || phase === 'returning';

    return (
        <div className="fixed inset-0 overflow-hidden">
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div ref={logoBoxRef} className="w-[min(1300px,calc(100vw-3rem))] md:w-[min(1300px,calc(100vw-4.5rem))]" style={{ opacity: physical ? 0 : 1 }}>
                    <SignatureLogo
                        delay={DRAW_DELAY}
                        interactive={false}
                        onDrawn={drop}
                        replayKey={replayKey}
                        onReplayed={drop}
                    />
                </div>
            </div>

            <div
                ref={worldRef}
                className="absolute inset-0 touch-none select-none"
                style={{ visibility: physical ? 'visible' : 'hidden' }}
            >
                <svg className="absolute inset-0 h-full w-full overflow-visible text-accent transition-colors duration-500" aria-hidden>
                    {LOGO_GLYPHS.map((glyph, i) => (
                        <g key={i} ref={el => { glyphRefs.current[i] = el; }}>
                            <path d={glyph.d} fill="currentColor" />
                        </g>
                    ))}
                </svg>
            </div>

            <div ref={floorRef} aria-hidden className="pointer-events-none absolute inset-x-6 bottom-12 h-px bg-white/15 md:inset-x-9" />

            <div className="absolute inset-x-0 top-24 z-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 px-6 text-center text-base leading-none md:top-28 md:text-lg md:leading-none">
                <p className="text-white/55">Uh oh, this page doesn&rsquo;t exist.</p>
                <span className="flex text-accent transition-colors duration-500">
                    <StaggeredLink href="/">Go home →</StaggeredLink>
                </span>
                <button
                    type="button"
                    onClick={putBack}
                    disabled={phase !== 'falling'}
                    className={`cursor-pointer text-white/55 transition-[color,opacity] duration-300 hover:text-white ${phase === 'falling' ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
                >
                    ↺ put it back
                </button>
            </div>
        </div>
    );
};

export default FallingLogo;
