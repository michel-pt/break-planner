"use client";

export default function Error({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="mx-auto w-full max-w-6xl space-y-3 px-4 py-8 sm:px-6">
      <h1 className="text-lg font-medium">The schedule could not be loaded</h1>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        Is the database running? Start it with <code>pnpm db:setup</code>, then try again.
      </p>
      <button
        type="button"
        onClick={retry}
        className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm dark:border-zinc-700"
      >
        Try again
      </button>
    </main>
  );
}
