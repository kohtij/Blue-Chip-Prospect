import { FullSheet, Marker, Surface } from '../components/rink/Ice';

/**
 * The rink from above with a camera on it, for the coaching games.
 *
 * cam is how far along it has slid (camFor in benchMoves). benches draws both
 * under the near boards, and gate lights a stretch of the boards, [from, to].
 * give is how far each net is pushed in, and beaten how far each goalie has
 * been pulled off his line, yours first. noGoalie leaves yours out.
 */
export default function BenchRink({ cam, now, benches = true, gate, open = false, give = [0, 0], beaten = [0, 0], noGoalie = false, say = null, children }) {
  return (
    <Surface view={`0 0 136 ${benches ? 113 : 100}`}>
      <g transform={`translate(${-cam} 0)`}>
        <FullSheet give={give} />
        {[[38, 'YOUR END'], [162, 'THEIR END']].map(([x, text]) => (
          <text key={x} x={x} y="9.5" textAnchor="middle" fontSize="5" fontWeight="900" fill="rgba(255,255,255,0.45)">{text}</text>
        ))}
        {benches && (
          <g strokeWidth="0.8" fill="#0d1523" stroke="rgba(148,163,184,0.4)">
            <rect x="63.5" y="100.4" width="35" height="11.6" rx="4" />
            <rect x="101.5" y="100.4" width="35" height="11.6" rx="4" />
          </g>
        )}
        <path d={`M ${gate[0]} 99 H ${gate[1]}`} stroke="#60a5fa" strokeWidth="2" opacity={open ? 1 : 0.35} />
        {!noGoalie && <Marker at={[15.5, 50 + Math.sin(now / 420) * 0.9 - 4 * beaten[0]]} label="G" kind="mate" r={5} />}
        <Marker at={[184.5, 50 + Math.sin(now / 450) * 0.9 - 4 * beaten[1]]} label="G" kind="opp" r={5} />
        {children}
      </g>
      {say && <text x="68" y="19" textAnchor="middle" fontSize="9" fontWeight="900" fill={say.good ? '#22E748' : '#f87171'}>{say.text}</text>}
    </Surface>
  );
}
