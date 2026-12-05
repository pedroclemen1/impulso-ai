import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

export const formatDate = (d?: string | null) =>
  d ? new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' }).format(new Date(d)) : '-';

export const formatDateTime = (d?: string | null) =>
  d ? new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(d)) : 'Nunca';

export const formatMinutes = (m: number) => {
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r ? `${h} h ${r} min` : `${h} h`;
};

export const scoreLabel = (score: number) => (score >= 85 ? 'Excelente' : score >= 70 ? 'Muito bom' : score >= 50 ? 'Em desenvolvimento' : 'Inicial');

export const firstName = (name?: string) => name?.split(' ')[0] ?? '';
