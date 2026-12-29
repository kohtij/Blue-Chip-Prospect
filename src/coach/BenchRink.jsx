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
        {/* Whole or not at all: near the edge of what the camera sees, the words move in. */}
        {[[38, 'Your End'], [162, 'Their End']].map(([x, text]) => [x, Math.min(cam + 119, Math.max(cam + 17, x)), text]).filter(([x, at]) => Math.abs(at - x) < 20).map(([x, at, text]) => (
          <text key={x} x={at} y="9.5" textAnchor="middle" fontSize="5" fontWeight="900" fill="#5E6E7E">{text}</text>
        ))}
        {benches && (
          <g strokeWidth="0.8" fill="#DCE5EC" stroke="#9FB2C4">
            <rect x="63.5" y="100.4" width="35" height="11.6" rx="4" />
            <rect x="101.5" y="100.4" width="35" height="11.6" rx="4" />
          </g>
        )}
        <path d={`M ${gate[0]} 99 H ${gate[1]}`} stroke="#1D5FD6" strokeWidth="2" opacity={open ? 1 : 0.35} />
        {!noGoalie && <Marker at={[15.5, 50 + Math.sin(now / 420) * 0.9 - 4 * beaten[0]]} label="G" kind="mate" r={5} />}
        <Marker at={[184.5, 50 + Math.sin(now / 450) * 0.9 - 4 * beaten[1]]} label="G" kind="opp" r={5} />
        {children}
      </g>
      {say && <text x="68" y="19" textAnchor="middle" fontSize="9" fontWeight="900" stroke="#F5F9FC" strokeWidth="2" paintOrder="stroke" fill={say.good ? '#0B8A43' : '#C2122B'}>{say.text.split(" ").map(w => w[0] + w.slice(1).toLowerCase()).join(" ")}</text>}
    </Surface>
  );
}
