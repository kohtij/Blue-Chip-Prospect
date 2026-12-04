// The one place in the game where a sponsor can go, under the season recap.
// It is always the same size, so nothing below it moves when a real sponsor
// replaces the note from the game.
// shortcut: house note only; put the sponsor's image and link here when the first one signs.
export default function AdSlot() {
  return (
    <aside aria-label="From the game" className="panel-surface-xl mt-6 min-h-24 px-5 py-4 flex flex-col justify-center gap-1">
      <p className="text-sm text-slate-300">Enjoying your career? Tell me what you'd like to see in the game next.</p>
      <a
        href="https://x.com/ferreirahockey"
        target="_blank"
        rel="noopener noreferrer"
        className="w-fit py-1 text-sm font-bold text-[#22E748] hover:underline"
      >
        Send feedback
      </a>
    </aside>
  );
}
