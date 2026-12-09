// npm run dev: arranca o servidor da API (5181) e o Vite (5180) ao mesmo tempo.
import { spawn } from 'node:child_process'

const procs = [
  spawn(process.execPath, ['server/index.mjs'], { stdio: 'inherit' }),
  spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host'], { stdio: 'inherit' }),
]
const stop = () => { for (const p of procs) p.kill(); process.exit() }
process.on('SIGINT', stop)
process.on('SIGTERM', stop)
for (const p of procs) p.on('exit', (code) => { if (code) { console.error('Um dos processos terminou com erro.'); stop() } })
