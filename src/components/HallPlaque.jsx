// A place in the Hockey Hall of Fame, cast in bronze the way the real plaques
// are: a player's (screens/RetirementScreen) or a coach's, who goes in as a
// builder (coach/CoachRetirement). children is what he did, in a sentence.
export default function HallPlaque({ name, inducted, children }) {
  return (
    <section className="rounded-2xl p-[6px] fade-up"
             style={{ background: 'linear-gradient(160deg, #3a2614, #1c120a)', boxShadow: '0 20px 50px -20px rgba(0,0,0,0.8)' }}>
      <div className="relative overflow-hidden rounded-xl px-5 sm:px-10 py-6 sm:py-8 text-center"
           style={{
             background: 'linear-gradient(155deg, #c9a46a 0%, #8f6a36 48%, #b38a50 72%, #7c5a2c 100%)',
             color: '#2b1c0c',
             textShadow: '0 1px 0 rgba(255,236,200,0.35)'
           }}>
        <div className="absolute inset-0 pointer-events-none"
             style={{ background: 'radial-gradient(70% 60% at 30% 0%, rgba(255,240,210,0.35), transparent 70%)' }} />
        {['left-3 top-3', 'right-3 top-3', 'left-3 bottom-3', 'right-3 bottom-3'].map(pos => (
          <span key={pos} className={`absolute ${pos} w-2.5 h-2.5 rounded-full`}
                style={{ background: 'radial-gradient(circle at 35% 35%, #f5deb0, #6b4a22)' }} />
        ))}
        <p className="relative text-[11px] sm:text-xs font-black tracking-[0.3em] uppercase">Hockey Hall of Fame</p>
        <p className="relative mt-1 text-[11px] sm:text-xs font-bold">{inducted}</p>
        <p className="relative mt-3 text-3xl sm:text-5xl font-black sports-font uppercase leading-none tracking-tight break-words">{name}</p>
        <div className="relative mx-auto mt-3 h-px w-40 sm:w-64" style={{ background: 'rgba(43,28,12,0.45)' }} />
        <p className="relative mt-3 text-[13px] sm:text-base font-bold leading-relaxed max-w-xl mx-auto">{children}</p>
      </div>
    </section>
  );
}
