import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, History, Pause, Play, RotateCcw, ScanEye } from 'lucide-react';
import { formatMove } from '../../utils/notation';
import { useCubeStore } from '../../store/cubeStore';

/**
 * Right-hand panel for Phase 2: a live log of every turn that the engine
 * has committed. The solution explorer will extend this panel in later
 * phases once a solver exists.
 */
export const MoveHistoryPanel = () => {
  const history = useCubeStore((state) => state.history);
  const queueLength = useCubeStore((state) => state.queue.length);
  const activeTurn = useCubeStore((state) => state.activeTurn);
  const solutionMoves = useCubeStore((state) => state.solutionMoves);
  const solutionStates = useCubeStore((state) => state.solutionStates);
  const solutionIndex = useCubeStore((state) => state.solutionIndex);
  const previewing = useCubeStore((state) => state.previewing);
  const playingSolution = useCubeStore((state) => state.playingSolution);
  const executeNext = useCubeStore((state) => state.executeNextSolutionMove);
  const selectState = useCubeStore((state) => state.selectSolutionState);
  const previewNext = useCubeStore((state) => state.previewNextMove);
  const setPlaying = useCubeStore((state) => state.setPlayingSolution);

  const total = history.length;
  const newestFirst = [...history].reverse();
  const pendingTurns = queueLength + (activeTurn ? 1 : 0);

  return (
    <aside className="hidden w-[300px] shrink-0 flex-col border-l border-border/80 bg-panel/95 xl:flex">
      <div className="flex items-center justify-between border-b border-border/80 px-4 py-4">
        <div className="flex items-center gap-2">
          <History size={15} className="text-gray-500" />
          <h2 className="text-sm font-semibold text-gray-200">
            Move history
          </h2>
        </div>
        <span className="rounded-full border border-white/10 bg-white/[0.03] px-2 py-0.5 font-mono text-[10px] text-gray-400">
          {total}
        </span>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-3">
        {solutionMoves.length > 0 ? (
          <section className="mb-5 rounded-lg border border-emerald-400/15 bg-emerald-400/[0.04] p-3">
            <div className="mb-2 flex items-center justify-between text-[11px]">
              <span className="font-medium text-emerald-200">Verified solution</span>
              <span className="font-mono text-gray-400">{solutionIndex}/{solutionMoves.length}</span>
            </div>
            <div className="mb-2 h-1 overflow-hidden rounded-full bg-white/[0.06]">
              <div className="h-full rounded-full bg-emerald-400 transition-[width]" style={{ width: `${solutionIndex / solutionMoves.length * 100}%` }} />
            </div>
            <p className="text-[10px] text-gray-500">{solutionStates.length} recorded states, including the start and verified solved state.</p>
            <div className="mt-3 rounded-md border border-blue-400/15 bg-blue-400/[0.05] px-2.5 py-2">
              <div className="text-[9px] font-semibold uppercase tracking-wider text-blue-300/70">Next move</div>
              <div className="mt-0.5 flex items-center justify-between">
                <span className="font-mono text-lg font-bold text-blue-100">{solutionMoves[solutionIndex] ? formatMove(solutionMoves[solutionIndex]) : 'Solved'}</span>
                <button type="button" disabled={solutionIndex >= solutionMoves.length || activeTurn !== null || queueLength > 0} onClick={previewNext} className={`rounded border px-2 py-1 text-[10px] ${previewing ? 'border-blue-300/40 bg-blue-300/15 text-blue-100' : 'border-white/10 text-gray-300 hover:text-white'} disabled:opacity-40`}><ScanEye size={12} className="mr-1 inline" />{previewing ? 'Stop preview' : 'Preview'}</button>
              </div>
            </div>
            <div className="mt-2 grid grid-cols-5 gap-1">
              <button type="button" disabled={solutionIndex === 0 || activeTurn !== null} onClick={() => selectState(solutionIndex - 1)} aria-label="Previous move" className="rounded border border-white/10 py-1.5 text-gray-300 hover:bg-white/5 disabled:opacity-30"><ArrowLeft size={13} className="mx-auto" /></button>
              <button type="button" disabled={solutionIndex >= solutionMoves.length || activeTurn !== null || queueLength > 0} onClick={executeNext} aria-label="Execute move" className="rounded border border-blue-400/20 bg-blue-400/10 py-1.5 text-blue-200 hover:bg-blue-400/20 disabled:opacity-30"><Play size={13} className="mx-auto" /></button>
              <button type="button" disabled={solutionIndex >= solutionMoves.length || activeTurn !== null} onClick={() => selectState(solutionIndex + 1)} aria-label="Next move state" className="rounded border border-white/10 py-1.5 text-gray-300 hover:bg-white/5 disabled:opacity-30"><ArrowRight size={13} className="mx-auto" /></button>
              <button type="button" disabled={!solutionMoves.length} onClick={() => setPlaying(!playingSolution)} aria-label={playingSolution ? 'Pause solution' : 'Play solution'} className="rounded border border-white/10 py-1.5 text-gray-300 hover:bg-white/5 disabled:opacity-30">{playingSolution ? <Pause size={13} className="mx-auto" /> : <Play size={13} className="mx-auto" />}</button>
              <button type="button" disabled={!solutionMoves.length || activeTurn !== null} onClick={() => selectState(0)} aria-label="Restart solution" className="rounded border border-white/10 py-1.5 text-gray-300 hover:bg-white/5 disabled:opacity-30"><RotateCcw size={13} className="mx-auto" /></button>
            </div>
            <div className="mt-2 break-words font-mono text-[11px] leading-5 text-gray-300">
              {solutionMoves.map((move, index) => <span key={`${index}-${formatMove(move)}`} className={index < solutionIndex ? 'text-emerald-300' : index === solutionIndex ? 'rounded bg-blue-400/15 px-0.5 text-blue-200' : ''}>{formatMove(move)} </span>)}
            </div>
          </section>
        ) : null}
        {newestFirst.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center px-6 text-center">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full border border-white/[0.07] bg-white/[0.02] text-gray-600">
              <History size={17} />
            </div>
            <p className="text-xs font-medium text-gray-400">No turns yet</p>
            <p className="mt-1.5 text-[11px] leading-relaxed text-gray-600">
              Use a face rotation button and the committed moves will appear
              here.
            </p>
          </div>
        ) : (
          <ol className="space-y-1">
            <AnimatePresence initial={false}>
              {newestFirst.map((move, index) => {
                const moveNumber = total - index;
                const isLatest = index === 0;
                return (
                  <motion.li
                    key={`${moveNumber}-${formatMove(move)}`}
                    layout
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.16, ease: 'easeOut' }}
                    className={`flex items-center gap-3 rounded-md border px-2.5 py-1.5 ${
                      isLatest
                        ? 'border-blue-400/25 bg-blue-400/[0.07]'
                        : 'border-transparent bg-white/[0.015]'
                    }`}
                  >
                    <span className="w-6 font-mono text-[10px] text-gray-600">
                      {String(moveNumber).padStart(2, '0')}
                    </span>
                    <span
                      className={`font-mono text-sm font-semibold ${
                        isLatest ? 'text-blue-200' : 'text-gray-300'
                      }`}
                    >
                      {formatMove(move)}
                    </span>
                    {isLatest ? (
                      <span className="ml-auto text-[10px] uppercase tracking-wider text-blue-300/60">
                        latest
                      </span>
                    ) : null}
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ol>
        )}
      </div>

      <div className="space-y-1.5 border-t border-border/80 bg-black/20 px-4 py-3 text-[11px]">
        <div className="flex items-center justify-between">
          <span className="text-gray-500">Applied turns</span>
          <span className="font-mono text-gray-300">{total}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-gray-500">Pending queue</span>
          <span className="font-mono text-gray-300">{pendingTurns}</span>
        </div>
      </div>
    </aside>
  );
};
