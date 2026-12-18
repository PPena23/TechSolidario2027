/**
 * Versão de produção: liga quando o site grava inscrições ou pede a conta do Google.
 * Nela somem a barra de protótipo e os números de exemplo das páginas públicas.
 */
export const producao = import.meta.env.VITE_INSCRICOES_REAIS === 'sim' || import.meta.env.VITE_ENTRADA_GOOGLE === 'sim'
