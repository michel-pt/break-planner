import { Suspense } from "react";
import { Schedule, ScheduleSkeleton } from "./_schedule/schedule";

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6">
      <header className="space-y-1">
        <p className="font-mono text-xs break-words text-zinc-500">
          Kanal Nord · synthetic data · now is Wed 11 March 2026, 12:00 Berlin time
        </p>
        <h1 className="text-2xl font-semibold tracking-tight">Ad breaks</h1>
      </header>
      <Suspense fallback={<ScheduleSkeleton />}>
        <Schedule searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
