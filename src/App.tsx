import { useState } from 'react';
import { Box, GitBranch } from 'lucide-react';
import { CubeControls } from './components/cube/CubeControls';
import { MoveHistoryPanel } from './components/cube/MoveHistoryPanel';
import { RubiksCube } from './components/cube/RubiksCube';
import { Header } from './components/layout/Header';
import { Sidebar } from './components/layout/Sidebar';
import { useCubeStore } from './store/cubeStore';
import { formatMove } from './utils/notation';
import { SolutionTree } from './components/solver/SolutionTree';

type ViewTab = 'cube' | 'tree';

const App = () => {
  const [view, setView] = useState<ViewTab>('cube');
  const status = useCubeStore((state) => state.status);
  const activeTurn = useCubeStore((state) => state.activeTurn);
  const hasSolution = useCubeStore((state) => state.solutionStates.length > 0);

  const viewportChip = activeTurn ? (
    <>
      <span className="text-gray-500">Turning</span>
      <span className="font-mono font-semibold text-blue-300">
        {formatMove(activeTurn.move)}
      </span>
    </>
  ) : (
    <>
      <span className="text-gray-500">Cube</span>
      <span
        className={`font-medium ${
          status === 'Solved'
            ? 'text-emerald-300'
            : status === 'Scrambled'
              ? 'text-amber-300'
              : 'text-blue-300'
        }`}
      >
        {status}
      </span>
    </>
  );

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background font-sans text-white antialiased">
      {view === 'cube' ? <Sidebar>
        <Header />
        <CubeControls />
      </Sidebar> : null}

      {/* Center panel - live 3D viewport */}
      <main className="relative min-w-0 flex-1 overflow-hidden bg-[radial-gradient(ellipse_at_50%_36%,#181c28_0%,#0c0e14_46%,#060709_100%)]">
        {view === 'cube' ? <RubiksCube /> : null}

        {/* Subtle edge vignette keeps focus on the cube */}
        <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_140px_35px_rgba(0,0,0,0.5)]" />

        <div className="absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-4 p-5">
          <div>
            <div role="tablist" aria-label="Workspace view" className="flex items-center gap-1 rounded-lg border border-white/[0.08] bg-black/40 p-1 backdrop-blur-md">
              <button role="tab" aria-selected={view === 'cube'} onClick={() => setView('cube')} className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[11px] font-medium ${view === 'cube' ? 'bg-white/10 text-white' : 'text-gray-500 hover:text-gray-200'}`}><Box size={13} /> Cube</button>
              <button role="tab" aria-selected={view === 'tree'} onClick={() => setView('tree')} className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[11px] font-medium ${view === 'tree' ? 'bg-white/10 text-white' : 'text-gray-500 hover:text-gray-200'}`}><GitBranch size={13} /> Tree</button>
            </div>
            <p className="mt-2 text-[11px] text-gray-500">{view === 'cube' ? 'Drag to orbit · Scroll to zoom' : 'Expand any state to reveal its 18 possible turns'}</p>
          </div>

          <div className="flex items-center gap-2 rounded-full border border-white/[0.07] bg-black/30 px-3 py-1.5 text-[11px] backdrop-blur-md">
            {viewportChip}
          </div>
        </div>

        {view === 'tree' ? <div className="absolute inset-x-5 bottom-5 top-[94px] z-[1]">
          <SolutionTree fullscreen />
          {!hasSolution ? <div className="absolute inset-0 grid place-items-center text-sm text-gray-500">Generate a solution to explore the cube turn tree.</div> : null}
        </div> : null}

        {view === 'cube' ? <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5">
          <div className="flex items-center gap-2 text-[10px] text-gray-500">
            <span className="rounded border border-white/[0.06] bg-white/[0.02] px-1.5 py-0.5 font-mono text-gray-400">
              26
            </span>
            cubies
            <span className="ml-2 rounded border border-white/[0.06] bg-white/[0.02] px-1.5 py-0.5 font-mono text-gray-400">
              54
            </span>
            stickers
          </div>
          <p className="hidden text-right text-[10px] text-gray-600 lg:block">
            Every quarter turn updates the logical cube state
          </p>
        </div> : null}
      </main>

      {view === 'cube' ? <MoveHistoryPanel /> : null}
    </div>
  );
};

export default App;
