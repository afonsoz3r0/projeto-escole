// pm2: mantém o site de AM sempre ligado (servidor da API + site).
// Em desenvolvimento usa:  npm run dev   (abre em http://localhost:5180)
// Em produção (VPS):      npm run build && pm2 start ecosystem.config.cjs
module.exports = {
  apps: [
    {
      name: 'am-estudo',
      cwd: __dirname,
      script: 'server/index.mjs',
      env: { NODE_ENV: 'production', PORT: 5181 },
      autorestart: true,
      max_restarts: 50,
      restart_delay: 3000,
    },
  ],
}
