import 'react';
import { useAppContext } from '../AppContext';
import { pressHits } from '../handlers/pressConference';
import { PRESS_VIBES } from '../utils/appHelpers';
import { TAG, TITLE_MD } from '../utils/ui';

// What the room made of him, by how many answers landed.
const VERDICTS = [
  { title: 'PR Disaster', color: 'text-[#f87171]', text: 'You alienated everyone.', pills: ['-15 Fans', '-1 OVR'] },
  { title: 'Mixed Reception', color: 'text-[#F59E0B]', text: 'They twisted your words.', pills: ['-5 Fans'] },
  { title: 'Good Conference', color: 'text-[#60a5fa]', text: 'Solid, measured answers.', pills: ['+5 Fans'] },
  { title: 'Flawless Conference', color: 'text-[#22E748]', text: 'You read every one of them right.', pills: ['+15 Fans', '+1 OVR'] }
];

export default function PressScreen() {
  const { activePress, handleEndPress, handlePressAnswer, player, pressAnswerKeys } = useAppContext();
  return (() => {
          const q = activePress.questions[activePress.currentQ];
          const journalist = activePress.journalists[activePress.currentQ];
          const answerKeys = pressAnswerKeys;
          const over = activePress.answers.length === 3;
          const verdict = VERDICTS[pressHits(activePress)];

          return (
            <div className="game-panel p-4 sm:p-8 mt-2 text-left">
              <h2 className={`${TITLE_MD} mb-5 sm:mb-7`}>The press conference</h2>

              {/* The question and the verdict share the same space, so the
                  panel keeps its size when the verdict comes up. */}
              <div className="grid">
              <div key={activePress.answers.length} inert={over} className={`[grid-area:1/1] min-w-0 ${over ? 'invisible' : 'fade-up'}`}>
              
              <div className="bg-[#101319] border border-[rgba(255,255,255,0.065)] rounded-xl p-4 sm:p-5 mb-4 sm:mb-6 flex flex-col justify-center min-h-[100px]">
                <p className="text-[10px] sm:text-xs font-bold text-[#F59E0B] tracking-widest uppercase mb-1 font-sans">QUESTION {activePress.currentQ + 1} FROM:</p>
                
                {player.hockeyIQ >= 75 ? (
                  <>
                    <p className="text-sm sm:text-base font-black text-white mb-1 flex items-center flex-wrap gap-2">
                      🎙️ {journalist?.name}
                      {journalist?.outlet && <span className={`${TAG} text-[#c084fc]`}>{journalist.outlet}</span>}
                    </p>
                    <p className="text-xs sm:text-sm text-slate-400 italic">"{journalist?.desc}"</p>
                  </>
                ) : player.hockeyIQ >= 60 ? (
                  <>
                    <p className="text-sm sm:text-base font-black text-white mb-1 flex items-center flex-wrap gap-2">
                      🎙️ {journalist?.name}
                      {journalist?.outlet && <span className={`${TAG} text-[#c084fc]`}>{journalist.outlet}</span>}
                    </p>
                    <p className="text-xs sm:text-sm text-[#8c96a8]">You aren't quite sure what angle they're going for...</p>
                  </>
                ) : (
                  <>
                    <p className="text-sm sm:text-base font-black text-white mb-1">🎙️ Unfamiliar Reporter</p>
                    <p className="text-xs sm:text-sm text-[#8c96a8]">You have no idea who this is or what they want to hear.</p>
                  </>
                )}
              </div>

              {player.hockeyIQ >= 75 && (
                <div className="bg-[#3F6CF5]/10 border border-[#3F6CF5]/30 p-3 sm:p-4 rounded-xl mb-4 sm:mb-6 flex items-center gap-3">
                  <span className="text-xl sm:text-3xl">🧠</span>
                  <div>
                    <p className="text-[#9FB4FF] text-[9px] sm:text-[10px] font-black tracking-widest uppercase mb-1">HIGH IQ INSIGHT</p>
                    <p className="text-slate-300 text-[10px] sm:text-sm font-medium">Give this reporter a <span className="font-bold text-white uppercase">{journalist?.id}</span> answer.</p>
                  </div>
                </div>
              )}

              <p className="text-[9px] sm:text-[10px] font-bold text-[#3b82f6] tracking-widest uppercase mb-2">QUESTION {activePress.currentQ + 1} OF 3</p>
              <h3 className="text-lg sm:text-2xl font-bold text-white mb-4 sm:mb-6 leading-snug">"{q?.q}"</h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 mb-6">
                {answerKeys.map((vibeKey) => {
                  const vibe = PRESS_VIBES[vibeKey];
                  
                  // Pick a string deterministically to satisfy React purity rules
                  const seed = (player.age || 18) + activePress.currentQ + (player.stats?.seasonsPlayed || 0);
                  const answerText = Array.isArray(q.answers[vibeKey]) 
                    ? q.answers[vibeKey][seed % q.answers[vibeKey].length]
                    : q.answers[vibeKey];

                  return (
                    <button key={vibeKey} onClick={() => handlePressAnswer(vibeKey)} className="bg-[#101319] hover:bg-[#151a22] border border-[rgba(255,255,255,0.065)] text-left p-4 sm:p-5 rounded-xl transition-colors group flex flex-col justify-center cursor-pointer h-auto">
                       <p className="text-sm sm:text-base text-slate-300 font-medium group-hover:text-white transition-colors italic leading-relaxed">
                         "{answerText}"
                       </p>
                       
                       {player.hockeyIQ >= 75 && (
                         <div className="flex items-center gap-2 mt-3 opacity-40 group-hover:opacity-100 transition-opacity">
                           <span className={`${TAG} ${vibe.color}`}>
                             {vibe.icon} {vibe.label}
                           </span>
                         </div>
                       )}
                    </button>
                  )
                })}
              </div>
              </div>

              {over && (
                <div role="status" className="fade-up [grid-area:1/1] min-w-0 mb-6 flex flex-col gap-5 sm:gap-7">
                  <div className="flex-1 flex flex-col items-center justify-center text-center">
                    <h3 className={`text-2xl sm:text-4xl font-black uppercase tracking-tight leading-none text-balance ${verdict.color}`}>{verdict.title}</h3>
                    <p className="mt-2 text-sm sm:text-base text-slate-300">{verdict.text}</p>
                    <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                      {verdict.pills.map(t => <span key={t} className={`${TAG} ${t.startsWith('-') ? 'text-[#f87171]' : 'text-[#22E748]'}`}>{t}</span>)}
                    </div>
                  </div>
                  <ul className="flex flex-col gap-2">
                    {activePress.answers.map((ans, i) => {
                      const hit = ans === activePress.journalists?.[i]?.id;
                      const wanted = PRESS_VIBES[activePress.journalists?.[i]?.id];
                      return (
                        <li key={i} className={`grid grid-cols-[minmax(0,1fr)_auto] gap-3 items-center rounded-xl px-4 py-3 ${hit ? 'bg-[#22E748]/10' : 'bg-[#f87171]/10'}`}>
                          <span className="min-w-0">
                            <span className="block text-sm font-bold text-white break-words">{activePress.journalists?.[i]?.name || `Question ${i + 1}`}</span>
                            <span className="block mt-0.5 text-xs text-slate-300">
                              {hit ? `Wanted ${wanted?.label}, and got it.` : `Wanted ${wanted?.label}, and got ${PRESS_VIBES[ans]?.label}.`}
                            </span>
                          </span>
                          <span className={`text-sm font-black uppercase ${hit ? 'text-[#22E748]' : 'text-[#f87171]'}`}>{hit ? 'Match' : 'Miss'}</span>
                        </li>
                      );
                    })}
                  </ul>
                  <button type="button" onClick={handleEndPress} className="btn-primary w-full py-3.5 rounded-xl text-base sm:text-lg cursor-pointer">Continue</button>
                </div>
              )}
              </div>

              <div className="flex gap-2 w-full h-1 mt-auto">
                 {[0,1,2].map(step => {
                    const ans = activePress.answers[step];
                    return <div key={step} className={`flex-1 rounded-full transition-colors ${ans && over ? (ans === activePress.journalists?.[step]?.id ? 'bg-[#22E748]' : 'bg-[#f87171]') : step <= activePress.currentQ ? 'bg-[#3b82f6]' : 'bg-[#1c222c]'}`}></div>;
                 })}
              </div>
            </div>
          );
        })();
}