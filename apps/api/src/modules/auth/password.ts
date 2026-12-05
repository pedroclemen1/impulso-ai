import bcrypt from 'bcryptjs';
import { z } from 'zod';

const ROUNDS = 12;

export const hashPassword = (plain: string) => bcrypt.hash(plain, ROUNDS);
export const verifyPassword = (plain: string, hash: string) => bcrypt.compare(plain, hash);

/** Hash fixo usado para equalizar o tempo de resposta quando o e-mail não existe. */
export const DUMMY_HASH = bcrypt.hashSync('impulso-timing-equalizer', ROUNDS);

/** Política de senha: ao menos 8 caracteres, com letras e números. */
export const passwordSchema = z
  .string()
  .min(8, 'A senha precisa ter ao menos 8 caracteres.')
  .max(200)
  .refine((v) => /[A-Za-z]/.test(v) && /\d/.test(v), 'A senha precisa ter letras e números.');
