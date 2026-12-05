import { useEffect, useMemo, useRef, useState } from 'react';
import type { Activity } from '@/types';

const DAY = 86_400_000;
const CELL = 11;
const GAP = 3;
const STEP = CELL + GAP;
const LEFT = 30;
const TOP = 18;
const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const WEEKDAYS: [number, string][] = [
  [1, 'seg'],
  [3, 'qua'],
  [5, 'sex'],
];
/** Escala sequencial de uma cor (índigo da marca), do mais claro (nenhum envio) ao mais escuro. */
const RAMP = ['#e5e9f0', '#c7d2fe', '#818cf8', '#4f46e5', '#3730a3'];
const bucket = (count: number) => (count === 0 ? 0 : count === 1 ? 1 : count === 2 ? 2 : count <= 4 ? 3 : 4);

const parse = (key: string) => {
  const [y, m, d] = key.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
};
const toKey = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const longDate = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const formatDay = (key: string) => longDate.format(parse(key));
const envios = (n: number) => (n === 0 ? 'Nenhum envio' : n === 1 ? '1 envio' : `${n} envios`);

interface Cell {
  key: string;
  count: number;
  week: number;
  day: number;
}

/** Quadro de atividade (estilo GitHub): um quadrado por dia nas últimas 53 semanas, mais escuro com mais envios. */
export function ActivityHeatmap({ activity }: { activity: Activity }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<Cell | null>(null);

  const { cells, weeks, months } = useMemo(() => {
    const counts = new Map(activity.days.map((d) => [d.date, d.count]));
    const today = parse(activity.today);
    const from = parse(activity.from);
    const start = from - new Date(from).getUTCDay() * DAY; // domingo da primeira semana
    const list: Cell[] = [];
    for (let t = from; t <= today; t += DAY) {
      const offset = Math.round((t - start) / DAY);
      list.push({ key: toKey(t), count: counts.get(toKey(t)) ?? 0, week: Math.floor(offset / 7), day: offset % 7 });
    }
    const total = Math.floor(Math.round((today - start) / DAY) / 7) + 1;
    // Rótulo do mês na primeira semana em que ele aparece, sem sobrepor o anterior.
    const labels: { week: number; label: string }[] = [];
    for (let w = 0; w < total; w++) {
      const month = new Date(start + w * 7 * DAY).getUTCMonth();
      const prev = w === 0 ? -1 : new Date(start + (w - 1) * 7 * DAY).getUTCMonth();
      if (month !== prev && (labels.length === 0 || w - labels[labels.length - 1].week >= 3)) labels.push({ week: w, label: MONTHS[month] });
    }
    return { cells: list, weeks: total, months: labels };
  }, [activity]);

  // No celular o quadro rola na horizontal: começa mostrando as semanas mais recentes.
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, [weeks]);

  const width = LEFT + weeks * STEP;
  const height = TOP + 7 * STEP;
  const activeDays = [...activity.days].reverse();

  return (
    <div>
      <div ref={scrollRef} className="relative overflow-x-auto pt-9">
        <svg
          width={width}
          height={height}
          role="img"
          aria-label={`Quadro de atividade: ${envios(activity.total).toLowerCase()} em ${activity.days.length === 1 ? '1 dia' : `${activity.days.length} dias`} nos últimos 12 meses.`}
          className="block"
        >
          {months.map((m) => (
            <text key={m.week} x={LEFT + m.week * STEP} y={10} className="fill-muted-foreground text-[10px]">
              {m.label}
            </text>
          ))}
          {WEEKDAYS.map(([day, label]) => (
            <text key={label} x={0} y={TOP + day * STEP + CELL - 1} className="fill-muted-foreground text-[10px]">
              {label}
            </text>
          ))}
          {cells.map((c) => (
            <rect
              key={c.key}
              x={LEFT + c.week * STEP}
              y={TOP + c.day * STEP}
              width={CELL}
              height={CELL}
              rx={2}
              fill={RAMP[bucket(c.count)]}
              className={hover?.key === c.key ? 'stroke-foreground' : undefined}
              strokeWidth={1}
              onMouseEnter={() => setHover(c)}
              onMouseLeave={() => setHover(null)}
            />
          ))}
        </svg>
        {hover && (
          <div
            role="tooltip"
            className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-md bg-foreground px-2.5 py-1.5 text-xs text-background shadow"
            style={{ left: LEFT + hover.week * STEP + CELL / 2, top: 36 + TOP + hover.day * STEP - 6 }}
          >
            <strong className="font-semibold">{envios(hover.count)}</strong> em {formatDay(hover.key)}
          </div>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
        <details className="group">
          <summary className="cursor-pointer hover:text-foreground">Ver os dias com atividade</summary>
          {activeDays.length ? (
            <table className="mt-2 text-sm text-foreground">
              <thead className="text-left text-xs text-muted-foreground">
                <tr>
                  <th scope="col" className="pr-6 font-medium">Dia</th>
                  <th scope="col" className="font-medium">Envios</th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {activeDays.map((d) => (
                  <tr key={d.date}>
                    <td className="pr-6">{formatDay(d.date)}</td>
                    <td>{d.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="mt-2">Nenhum envio nos últimos 12 meses.</p>
          )}
        </details>
        <div className="flex items-center gap-1" aria-hidden>
          <span className="mr-1">Menos</span>
          {RAMP.map((color) => (
            <span key={color} className="h-[11px] w-[11px] rounded-[2px]" style={{ background: color }} />
          ))}
          <span className="ml-1">Mais</span>
        </div>
      </div>
    </div>
  );
}
