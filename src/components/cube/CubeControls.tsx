import { AnimatePresence, motion } from 'framer-motion';
import { Dices, Play, RotateCcw, WandSparkles } from 'lucide-react';
import type { Face, TurnCount } from '../../types/cube';
import { formatMove } from '../../utils/notation';
import { useCubeStore } from '../../store/cubeStore';
import type { CubeStatus } from '../../store/cubeStore';
import { parseAlgorithm } from '../../utils/notation';
import { useState } from 'react';

const FACE_TILES: ReadonlyArray<{
  face: Face;
  name: string;
  swatch: string;
}> = [
  { face: 'U', name: 'Up', swatch: '#f4f6fb' },
  { face: 'D', name: 'Down', swatch: '#ffd60a' },
  { face: 'L', name: 'Left', swatch: '#ff6a13' },
  { face: 'R', name: 'Right', swatch: '#e0233b' },
  { face: 'F', name: 'Front', swatch: '#00a35c' },
  { face: 'B', name: 'Back', swatch: '#0b63e5' },
];

/** Clockwise, counter-clockwise, then half turn: R, R', R2. */
const TURN_VARIANTS: readonly TurnCount[] = [1, 3, 2];

const STATUS_BADGE: Record<CubeStatus, string> = {
  Solved: 'border-emerald-400/20 bg-emerald-400/10 text-emerald-300',
  Scrambled: 'border-amber-400/20 bg-amber-400/10 text-amber-300',
  Solving: 'border-blue-400/20 bg-blue-400/10 text-blue-300',
};

const SECTION_TITLE =
  'text-[11px] font-semibold uppercase tracking-[0.16em] text-gray-500';

export const CubeControls = () => {
  const [algorithm, setAlgorithm] = useState('');
  const [inputError, setInputError] = useState('');
  const status = useCubeStore((state) => state.status);
  const activeTurn = useCubeStore((state) => state.activeTurn);
  const queueLength = useCubeStore((state) => state.queue.length);
  const historyLength = useCubeStore((state) => state.history.length);
  const animationSpeed = useCubeStore((state) => state.animationSpeed);

  const enqueueMoves = useCubeStore((state) => state.enqueueMoves);
  const resetCube = useCubeStore((state) => state.resetCube);
  const scrambleCube = useCubeStore((state) => state.scrambleCube);
  const solveCube = useCubeStore((state) => state.solveCube);
  const solverError = useCubeStore((state) => state.solverError);
  const setAnimationSpeed = useCubeStore((state) => state.setAnimationSpeed);

  const canReset =
    historyLength > 0 ||
    queueLength > 0 ||
    activeTurn !== null ||
    status !== 'Solved';

  const pendingTurns = queueLength + (activeTurn ? 1 : 0);

  return (
    <div className="flex-1 space-y-6 overflow-y-auto px-4 py-5">
      {/* Primary reset action */}
      <section>
        <div className="mb-2 grid grid-cols-2 gap-2">
          <button type="button" onClick={scrambleCube} className="flex items-center justify-center gap-2 rounded-lg border border-blue-400/20 bg-blue-400/[0.08] px-2 py-2 text-xs font-medium text-blue-200 hover:bg-blue-400/[0.14]">
            <Dices size={14} /> New scramble
          </button>
          <span className="self-center text-right text-[10px] text-gray-600">25-turn scramble</span>
        </div>
        <button
          type="button"
          onClick={resetCube}
          disabled={!canReset}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2.5 text-sm font-medium text-gray-200 transition-colors hover:border-white/20 hover:bg-white/[0.06] hover:text-white active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-white/10 disabled:hover:bg-white/[0.03]"
        >
          <RotateCcw size={15} />
          Reset cube
        </button>
        <p className="mt-2 text-center text-[10px] text-gray-600">
          Restores the solved state and clears the queue
        </p>
      </section>

      <section>
        <button type="button" onClick={() => void solveCube()} disabled={status === 'Solving' || activeTurn !== null || queueLength > 0} className="mb-3 flex w-full items-center justify-center gap-2 rounded-lg border border-emerald-400/20 bg-emerald-400/[0.08] px-3 py-2.5 text-sm font-medium text-emerald-200 transition-colors hover:bg-emerald-400/[0.14] disabled:cursor-not-allowed disabled:opacity-40">
          <WandSparkles size={15} /> {status === 'Solving' ? 'Preparing solver…' : 'Solve cube'}
        </button>
        {solverError ? <p role="alert" className="mb-3 text-[10px] leading-relaxed text-rose-300">{solverError}</p> : null}
      </section>

      <section>
        <h2 className={`${SECTION_TITLE} mb-2`}>Manual notation</h2>
        <textarea value={algorithm} onChange={(event) => setAlgorithm(event.target.value)} placeholder="R U R' U' F2" rows={2} className="w-full resize-y rounded-lg border border-border bg-black/30 px-3 py-2 font-mono text-xs text-gray-200 outline-none placeholder:text-gray-700 focus:border-blue-400/40" />
        <div className="mt-2 flex items-center justify-between gap-2">
          <p role="alert" className="min-h-4 text-[10px] text-rose-300">{inputError}</p>
          <button type="button" onClick={() => { try { const moves = parseAlgorithm(algorithm); if (!moves.length) throw new Error('Enter at least one move.'); enqueueMoves(moves, 'sequence'); setInputError(''); } catch (error) { setInputError(error instanceof Error ? error.message : 'Invalid notation'); } }} className="flex items-center gap-1.5 rounded-md border border-white/10 px-2.5 py-1.5 text-[11px] text-gray-200 hover:border-blue-400/30 hover:text-white">
            <Play size={12} /> Queue moves
          </button>
        </div>
        <p className="mt-1 text-[10px] text-gray-600">Use U D L R F B with optional ' or 2.</p>
      </section>

      {/* Face turns */}
      <section>
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className={SECTION_TITLE}>Face rotations</h2>
          <span className="text-[10px] text-gray-600">CW · CCW · 180°</span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {FACE_TILES.map(({ face, name, swatch }) => {
            const isActive = activeTurn?.move.face === face;
            return (
              <div
                key={face}
                className={`rounded-lg border p-2.5 transition-colors duration-200 ${
                  isActive
                    ? 'border-blue-400/60 bg-blue-400/[0.08] shadow-[0_0_0_1px_rgba(96,165,250,0.12)]'
                    : 'border-border/80 bg-white/[0.02] hover:border-white/15'
                }`}
              >
                <div className="mb-2 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-[3px] ring-1 ring-black/40"
                      style={{ backgroundColor: swatch }}
                    />
                    <span className="text-sm font-semibold leading-none text-white">
                      {face}
                    </span>
                  </div>
                  <span className="text-[10px] uppercase tracking-wider text-gray-500">
                    {name}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-1">
                  {TURN_VARIANTS.map((turns) => {
                    const notation = formatMove({ face, turns });
                    const variantLabel =
                      turns === 1
                        ? 'clockwise'
                        : turns === 3
                          ? 'counter-clockwise'
                          : '180 degrees';
                    return (
                      <button
                        key={turns}
                        type="button"
                        onClick={() =>
                          enqueueMoves([{ face, turns }], 'manual')
                        }
                        aria-label={`${face} ${variantLabel} (${notation})`}
                        title={`${face} ${variantLabel}`}
                        className="rounded-md border border-white/[0.06] bg-black/30 py-1 font-mono text-[11px] font-medium text-gray-300 transition-all hover:border-blue-400/30 hover:bg-blue-400/10 hover:text-white active:scale-95"
                      >
                        {notation}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Status */}
      <section>
        <h2 className={`${SECTION_TITLE} mb-3`}>Status</h2>
        <div className="space-y-3 rounded-lg border border-border/80 bg-black/30 p-3">
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-400">Cube state</span>
            <span
              className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${STATUS_BADGE[status]}`}
            >
              {status}
            </span>
          </div>

          <div className="h-px bg-white/[0.05]" />

          <div className="grid grid-cols-2 gap-2">
            <div>
              <div className="text-[10px] uppercase tracking-wider text-gray-600">
                Applied
              </div>
              <div className="mt-0.5 font-mono text-sm text-gray-200">
                {historyLength}
              </div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-wider text-gray-600">
                In queue
              </div>
              <div className="mt-0.5 font-mono text-sm text-gray-200">
                {pendingTurns}
              </div>
            </div>
          </div>

          <AnimatePresence initial={false} mode="popLayout">
            {activeTurn ? (
              <motion.div
                key={activeTurn.id}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.15 }}
                className="flex items-center justify-between rounded-md border border-blue-400/15 bg-blue-400/[0.08] px-2.5 py-1.5 text-[11px]"
              >
                <span className="text-blue-200/80">Executing</span>
                <span className="font-mono font-semibold text-blue-200">
                  {formatMove(activeTurn.move)}
                </span>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </section>

      {/* Animation speed */}
      <section>
        <div className="mb-2 flex items-center justify-between">
          <label
            htmlFor="turn-speed"
            className={`${SECTION_TITLE} cursor-pointer`}
          >
            Animation speed
          </label>
          <span className="font-mono text-[11px] text-gray-400">
            {animationSpeed.toFixed(2)}×
          </span>
        </div>
        <input
          id="turn-speed"
          type="range"
          min={0.25}
          max={3}
          step={0.25}
          value={animationSpeed}
          onChange={(event) => setAnimationSpeed(Number(event.target.value))}
          className="h-1 w-full cursor-pointer accent-blue-500"
        />
        <div className="mt-1 flex justify-between text-[10px] text-gray-600">
          <span>Slower</span>
          <span>Faster</span>
        </div>
      </section>
    </div>
  );
};
