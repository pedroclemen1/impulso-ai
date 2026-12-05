import type { Competency } from '@/types';

const W = 580;
const H = 450;
const CX = W / 2;
const CY = H / 2;
const R = 140;
const RINGS = [20, 40, 60, 80, 100];

/** Ponto no eixo `i` (0 = topo, sentido horário) a uma fração `f` do raio. */
const point = (i: number, total: number, f: number) => {
  const angle = ((2 * Math.PI) / total) * i - Math.PI / 2;
  return { x: CX + Math.cos(angle) * R * f, y: CY + Math.sin(angle) * R * f, cos: Math.cos(angle), sin: Math.sin(angle) };
};
const polygon = (total: number, f: (i: number) => number) =>
  Array.from({ length: total }, (_, i) => {
    const p = point(i, total, f(i));
    return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
  }).join(' ');

/** Quebra o nome em até duas linhas equilibradas. */
function lines(name: string) {
  if (name.length <= 14) return [name];
  const words = name.split(' ');
  let best = [name];
  let bestDiff = Infinity;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' ');
    const b = words.slice(i).join(' ');
    const diff = Math.abs(a.length - b.length);
    if (diff < bestDiff) [best, bestDiff] = [[a, b], diff];
  }
  return best;
}

/**
 * Radar de competências (uma série): grade hexagonal de 0 a 100, a área preenchida mostra o nível atual
 * de cada competência e o valor aparece junto ao nome de cada eixo.
 */
export function CompetencyRadar({ competencies }: { competencies: Competency[] }) {
  const n = competencies.length;
  const summary = competencies.map((c) => `${c.name} ${c.score}`).join(', ');
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Radar de competências, de 0 a 100: ${summary}.`} className="mx-auto block h-auto w-full max-w-[580px]">
      {/* Grade: anéis de 20 em 20 e eixos. */}
      {RINGS.map((ring) => (
        <polygon key={ring} points={polygon(n, () => ring / 100)} className={ring === 100 ? 'fill-none stroke-foreground/25' : 'fill-none stroke-border'} strokeWidth={ring === 100 ? 1.5 : 1} />
      ))}
      {competencies.map((c, i) => {
        const p = point(i, n, 1);
        return <line key={c.key} x1={CX} y1={CY} x2={p.x} y2={p.y} className="stroke-border" strokeWidth={1} />;
      })}
      {[20, 60, 100].map((ring) => (
        <text key={ring} x={CX + 4} y={CY - R * (ring / 100) + 12} className="fill-muted-foreground text-[11px]">
          {ring}
        </text>
      ))}

      {/* Nível atual. */}
      <polygon
        points={polygon(n, (i) => Math.max(competencies[i].score, 1.5) / 100)}
        className="fill-primary/20 stroke-primary"
        strokeWidth={2}
        strokeLinejoin="round"
      />
      {competencies.map((c, i) => {
        const p = point(i, n, Math.max(c.score, 1.5) / 100);
        return (
          <g key={c.key}>
            <circle cx={p.x} cy={p.y} r={4.5} className="fill-primary stroke-card" strokeWidth={2} />
            <circle cx={p.x} cy={p.y} r={14} fill="transparent">
              <title>{`${c.name}: ${c.score} de 100 (${c.completed} de ${c.total} aulas)`}</title>
            </circle>
          </g>
        );
      })}

      {/* Rótulos: nome e valor de cada competência. */}
      {competencies.map((c, i) => {
        const p = point(i, n, 1);
        const anchor = Math.abs(p.cos) < 0.2 ? 'middle' : p.cos > 0 ? 'start' : 'end';
        const parts = lines(c.name);
        const lx = CX + p.cos * (R + 18);
        // Rótulos de cima sobem, os de baixo descem, os laterais ficam centralizados no eixo.
        const height = (parts.length + 1) * 19;
        const ly = p.sin < -0.5 ? CY + p.sin * (R + 14) - height + 12 : p.sin > 0.5 ? CY + p.sin * (R + 14) + 14 : CY + p.sin * (R + 10) - height / 2 + 12;
        return (
          <text key={c.key} x={lx} y={ly} textAnchor={anchor} className="fill-foreground text-[16px]">
            {parts.map((line, j) => (
              <tspan key={line} x={lx} dy={j === 0 ? 0 : 19} className="font-medium">
                {line}
              </tspan>
            ))}
            <tspan x={lx} dy={19} className="fill-muted-foreground text-[15px]">
              {c.score}/100
            </tspan>
          </text>
        );
      })}
    </svg>
  );
}
