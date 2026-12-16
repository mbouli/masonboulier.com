import Loader from '@/components/layout/Loader';
import Navbar from '@/components/layout/Navbar'
import Intro, { Reveal } from '@/components/home/Intro';
import Hero from '@/components/home/Hero';
import Projects from '@/components/home/Projects';
import { Analytics } from "@vercel/analytics/next"


export default function Home() {
  return (
    <>
      <Analytics />
      <Loader />
      <Navbar />
      <Intro>
        <main className="mx-auto flex h-svh w-full max-w-[640px] flex-col px-6 pt-28 pb-10 md:pt-32 md:pb-14">
          <Hero />
          <Reveal delay={0.15} className="flex min-h-0 flex-1 flex-col">
            <Projects />
          </Reveal>
        </main>
      </Intro>
    </>
  )
}
