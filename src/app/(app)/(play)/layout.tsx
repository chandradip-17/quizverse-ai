import { Logo } from "@/components/brand/logo";

/** No sidebar while playing: one task, one screen. */
export default function PlayLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-dvh overflow-clip">
      <div className="absolute -top-60 left-1/2 h-[30rem] w-[56rem] -translate-x-1/2 rounded-full bg-brand/12 blur-[150px]" aria-hidden="true" />
      <div className="relative mx-auto flex min-h-dvh max-w-5xl flex-col px-4 pt-5 pb-10 sm:px-8">
        <Logo className="sr-only" />
        {children}
      </div>
    </div>
  );
}
