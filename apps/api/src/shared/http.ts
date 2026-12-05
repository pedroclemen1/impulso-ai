/** Envelope padrão das respostas da API. */
export const ok = <T>(data: T) => ({ data });

export const round = (n: number, digits = 1) => {
  const f = 10 ** digits;
  return Math.round(n * f) / f;
};
