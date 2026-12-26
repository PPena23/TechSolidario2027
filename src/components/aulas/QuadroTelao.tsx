import { Markdown } from '@/lib/markdown'
import type { MensagemTelao } from '@/lib/professor'
import { cn } from '@/lib/utils'

type Slide = Extract<MensagemTelao, { tipo: 'slide' }>

/**
 * Uma tela do telão em 16:9. Recebe só título, texto e imagem: nunca notas do professor,
 * gabarito, nomes ou notas de alunos. As letras crescem com a largura (unidades cqw).
 */
export function QuadroTelao({ slide, className }: { slide: Slide | null; className?: string }) {
  return (
    <div className={cn('@container relative aspect-video w-full overflow-hidden bg-telao text-on-telao', className)}>
      {!slide ? (
        <div className="flex size-full items-center justify-center text-[3cqw] font-bold">Tech Solidário</div>
      ) : (
        <div className="flex size-full flex-col px-[5cqw] py-[4cqw]">
          <p className="text-[1.6cqw] font-bold tracking-wider text-on-navy uppercase">{slide.curso} · {slide.aula}</p>
          <div className={cn('mt-[2cqw] flex min-h-0 flex-1 gap-[4cqw]', slide.imagem ? 'items-center' : 'flex-col justify-center')}>
            <div className="min-w-0 flex-1">
              <h2 className="text-[5cqw] leading-[1.05]">{slide.titulo}</h2>
              {slide.texto && <Markdown texto={slide.texto} className="mt-[2cqw] [&_aside]:bg-white/10 [&_aside]:text-[2.4cqw] [&_li]:text-[2.6cqw] [&_li]:leading-snug [&_p]:text-[2.8cqw] [&_p]:leading-snug [&_strong]:text-white" />}
            </div>
            {slide.imagem && <img src={slide.imagem.url} alt={slide.imagem.alt} className="max-h-full max-w-[45%] rounded-[1cqw] bg-white object-contain p-[1cqw]" />}
          </div>
          <p className="mt-[1.5cqw] text-right text-[1.4cqw] text-on-navy tabular-nums">{slide.indice + 1} / {slide.total}</p>
        </div>
      )}
    </div>
  )
}
