/**
 * Site local sem nenhuma chave: carrega o site inteiro como protótipo, sem Supabase, para revisar o visual.
 * Rode com: npm run previa:site  (http://127.0.0.1:5191)
 * envDir aponta para esta pasta, que não tem .env: o .env.local da produção nunca é lido.
 */
import path from 'node:path'
import { defineConfig, mergeConfig } from 'vite'
import base from '../../vite.config.ts'

const projeto = path.resolve(import.meta.dirname, '../..')

export default mergeConfig(base, defineConfig({
  root: projeto,
  envDir: import.meta.dirname,
  server: { port: 5191, strictPort: true, host: '127.0.0.1' },
}))
