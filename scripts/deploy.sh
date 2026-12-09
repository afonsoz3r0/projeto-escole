#!/usr/bin/env bash
# Publica a versão atual do site na VPS: faz o build, envia os ficheiros e reinicia o servidor.
# A base de dados (contas e progresso) fica intacta na VPS.
#
#   npm run deploy
set -euo pipefail
cd "$(dirname "$0")/.."

VPS="root@103.240.146.189"
KEY="$HOME/.ssh/am_vps"
APP="/opt/am-estudo/app"

echo "→ Verificar o conteúdo e fazer o build…"
npx tsx scripts/check-content.ts > /dev/null
npm run build > /dev/null

echo "→ Enviar para a VPS…"
rsync -az --delete -e "ssh -i $KEY" --rsync-path="sudo -u am rsync" dist server package.json "$VPS:$APP/"

echo "→ Reiniciar o servidor…"
ssh -i "$KEY" "$VPS" "sudo -iu am pm2 restart am-estudo > /dev/null"

sleep 2
code=$(curl -s -o /dev/null -w "%{http_code}" https://103-240-146-189.eu-md-cloud-xip.com/)
echo "✓ Publicado (o site respondeu $code): https://103-240-146-189.eu-md-cloud-xip.com"
