/**
 * Em qual ambiente o site está rodando. Vem de VITE_AMBIENTE no build.
 * Falha segura: valor desconhecido, ou servidor local (npm run dev) sem a variável, vira "desenvolvimento",
 * e aí nada sai do site. Só o build de produção sem a variável (ou com "producao") é produção.
 */
export type Ambiente = 'producao' | 'homologacao' | 'desenvolvimento'

export function lerAmbiente(valor: string | undefined, build: boolean): Ambiente {
  if (valor === 'producao' || valor === 'homologacao' || valor === 'desenvolvimento') return valor
  if (valor) return 'desenvolvimento'
  return build ? 'producao' : 'desenvolvimento'
}

export const ambiente: Ambiente = lerAmbiente(import.meta.env.VITE_AMBIENTE as string | undefined, import.meta.env.PROD)

/** Fora da produção, nada sai do site: WhatsApp e outros avisos reais ficam desligados. */
export const mensagensReais = ambiente === 'producao'
