// Confere o contraste (WCAG 2.2) dos pares de cor da marca azul oficial. Uso: node scripts/design/contraste.mjs
// Texto precisa de 4,5:1; controles, bordas de campo e ícones grandes, de 3:1.
const lum = (hex) => {
  const [r, g, b] = hex.replace('#', '').match(/../g).map((x) => parseInt(x, 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const razao = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05) }

export const cores = {
  azul: '#0092d6', azulTexto: '#0072a8', azulHover: '#00669a', azulTint: '#e2f2fb',
  azulEscuro: '#0f2942', azulEscuroFundo: '#0a1d30', sobreAzulEscuro: '#c9d8e6',
  logo: '#007dd1', logoClaro: '#61aee2',
  branco: '#ffffff', cinzaFundo: '#f3f5f7',
  textoApoio: '#4a5d70', campo: '#8496a8',
  info: '#0b5cad', infoTint: '#e3eefa', sucesso: '#11652f', sucessoTint: '#e2f3e8', atencao: '#96500a', erro: '#b42318',
}
const c = cores
const pares = [
  ['texto: azul-escuro sobre branco', c.azulEscuro, c.branco, 4.5], ['texto: azul-escuro sobre cinza', c.azulEscuro, c.cinzaFundo, 4.5],
  ['texto: apoio sobre branco', c.textoApoio, c.branco, 4.5], ['texto: apoio sobre cinza', c.textoApoio, c.cinzaFundo, 4.5],
  ['link: azul de texto sobre branco', c.azulTexto, c.branco, 4.5], ['link: azul de texto sobre cinza', c.azulTexto, c.cinzaFundo, 4.5], ['link: azul de texto sobre azul-claro', c.azulTexto, c.azulTint, 4.5],
  ['botão: branco sobre azul', c.branco, c.azulTexto, 4.5], ['botão: branco sobre azul (hover)', c.branco, c.azulHover, 4.5],
  ['texto: branco sobre azul-escuro', c.branco, c.azulEscuro, 4.5], ['texto: claro sobre azul-escuro', c.sobreAzulEscuro, c.azulEscuro, 4.5],
  ['texto: claro sobre fundo do rodapé', c.sobreAzulEscuro, c.azulEscuroFundo, 4.5],
  ['logo: azul do logo sobre branco', c.logo, c.branco, 3], ['logo: versão clara sobre azul-escuro', c.logoClaro, c.azulEscuro, 3], ['logo: versão clara sobre fundo do rodapé', c.logoClaro, c.azulEscuroFundo, 3],
  ['controle: borda do campo sobre branco', c.campo, c.branco, 3], ['foco: azul sobre branco', c.azul, c.branco, 3],
  ['info sobre branco', c.info, c.branco, 4.5], ['info sobre fundo info', c.info, c.infoTint, 4.5],
  ['sucesso sobre fundo verde', c.sucesso, c.sucessoTint, 4.5], ['atenção sobre branco', c.atencao, c.branco, 4.5], ['erro sobre branco', c.erro, c.branco, 4.5],
]
let falhas = 0
for (const [nome, a, b, min] of pares) {
  const r = razao(a, b)
  const ok = r >= min
  if (!ok) falhas++
  console.log(`${ok ? 'ok   ' : 'FALHA'} ${r.toFixed(2).padStart(5)}:1 (mín. ${min}) ${nome}`)
}
console.log(falhas ? `\n${falhas} par(es) abaixo do mínimo` : '\nTodos os pares passam no WCAG AA')
process.exitCode = falhas ? 1 : 0
