# Como funciona o GitHub + deploy automático

Resumo numa frase: **fazes commit e push para a `main` → o GitHub constrói o site e envia-o sozinho para a VPS.**

```
o teu Mac ──git push──▶ GitHub ──(GitHub Actions)──▶ build ──rsync + ssh──▶ VPS (pm2 restart)
```

---

## 1. Pôr o projeto no GitHub (o que foi feito)

```bash
cd ~/Downloads/AM-Estudo
git init -b main                 # transforma a pasta num repositório git, com a branch "main"
git add -A                       # escolhe todos os ficheiros (menos os do .gitignore)
git commit -m "Primeira versão"  # tira uma "fotografia" do projeto
git remote add origin https://github.com/afonsoz3r0/projeto-escole.git
git push -u origin main          # envia para o GitHub
```

### O `.gitignore` é o mais importante

O repositório é **público**: qualquer pessoa o pode ler. Por isso o `.gitignore` deixa de fora:

| Fica fora | Porquê |
|---|---|
| `data/` | é a base de dados, com as contas e o progresso de toda a gente |
| `CONTAS-DE-TESTE.md`, `.env` | têm palavras-passe |
| `node_modules/`, `dist/` | o GitHub volta a criá-los (`npm ci` e `npm run build`) |

Regra de ouro: **nunca faças commit de palavras-passe, chaves ou bases de dados.** Depois de chegarem a um repositório público, considera-as roubadas, mesmo que as apagues a seguir.

---

## 2. O deploy automático (GitHub Actions)

O ficheiro `.github/workflows/deploy.yml` é uma "receita" que o GitHub corre num computador dele sempre que há um push na `main`:

1. **checkout**: descarrega o código;
2. **setup-node** + `npm ci`: instala o Node e as dependências;
3. `npm run check`: verifica os YAML e as fórmulas. Se houver um erro, **pára aqui** e não estraga o site online;
4. `npm run build`: cria a pasta `dist/`;
5. **rsync**: copia `dist/`, `server/` e `package.json` para `/opt/am-estudo/app` na VPS (a base de dados não é tocada);
6. **ssh** `pm2 restart am-estudo`: reinicia o servidor;
7. **curl**: confirma que o site responde.

Para ver se correu bem: no GitHub, separador **Actions**. ✅ verde = publicado, ❌ vermelho = clica e lê o passo que falhou.
Também podes publicar à mão: **Actions → Deploy para a VPS → Run workflow**.

### Como é que o GitHub entra na VPS? Com uma chave SSH

- Foi criada uma chave nova só para isto, no teu Mac: `~/.ssh/am_deploy` (privada) e `~/.ssh/am_deploy.pub` (pública).
- A **pública** fica na VPS, em `/opt/am-estudo/.ssh/authorized_keys` (do utilizador `am`, **não** do root). Ou seja, mesmo que alguém roubasse a chave, só mexia no site, não no servidor todo.
- A **privada** fica no GitHub como **segredo** (`VPS_SSH_KEY`): ninguém a consegue ler depois de gravada, nem tu.

Valores que o workflow usa (Settings → Secrets and variables → Actions):

| Nome | Tipo | Para quê |
|---|---|---|
| `VPS_SSH_KEY` | Secret | a chave privada para entrar na VPS |
| `VPS_HOST` | Variable | o IP da VPS |
| `VPS_KNOWN_HOSTS` | Variable | a "impressão digital" da VPS, para o GitHub ter a certeza de que fala com o servidor certo |
| `SITE_URL` | Variable | endereço do site, para o teste final |

---

## 3. O teu dia a dia a partir de agora

```bash
cd ~/Downloads/AM-Estudo
npm run dev                         # trabalhas e vês em http://localhost:5180
git add -A
git commit -m "O que mudei"
git push                            # e pronto: 1–2 minutos depois está online
```

Comandos úteis:

```bash
git status          # o que mudou desde o último commit
git log --oneline   # lista de commits
gh run list         # últimos deploys (precisa do gh)
gh run watch        # ver o deploy a acontecer em direto
```

O `npm run deploy` (o script antigo, `scripts/deploy.sh`) continua a funcionar para publicar diretamente do Mac, se o GitHub estiver em baixo.
