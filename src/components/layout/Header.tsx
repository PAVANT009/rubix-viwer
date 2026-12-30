import { Box } from 'lucide-react';

export const Header = () => {
  return (
    <header className="flex items-center gap-3 border-b border-border/80 px-4 py-4">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-blue-500/10 text-blue-300 shadow-inner shadow-white/5">
        <Box size={18} strokeWidth={2} />
      </div>
      <div className="min-w-0">
        <h1 className="truncate text-[15px] font-semibold tracking-tight text-white">
          Rubik&apos;s Solver <span className="text-blue-400">3D</span>
        </h1>
        <p className="mt-0.5 text-[11px] text-gray-500">
          Interactive cube engine
        </p>
      </div>
      <span className="ml-auto rounded-full border border-white/10 bg-white/[0.03] px-2 py-0.5 text-[10px] font-semibold tracking-wider text-gray-400">
        3×3
      </span>
    </header>
  );
};
