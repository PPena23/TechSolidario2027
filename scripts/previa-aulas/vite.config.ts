/**
 * Prévia local das aulas: mostra os arquivos de conteudo/aulas no mesmo leitor do portal do aluno,
 * sem banco, sem login e sem internet. Nada é gravado.
 * Rode com: npm run previa:aulas
 * envDir aponta para esta pasta, que não tem .env: as chaves do Supabase nunca são carregadas.
 */
import path from 'node:path'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

const projeto = path.resolve(import.meta.dirname, '../..')

export default defineConfig({
  root: import.meta.dirname,
  envDir: import.meta.dirname,
  // A pasta public do site, para o logotipo e as imagens da marca aparecerem como no portal.
  publicDir: path.join(projeto, 'public'),
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': path.join(projeto, 'src') } },
  server: { port: 5190, strictPort: true, host: '127.0.0.1', fs: { allow: [projeto] } },
})
