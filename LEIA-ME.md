# Limite — Matemática sem medo

Site de estudo para o **Teste A** de Análise Matemática (ESTG-IPVC, Eng.ª Informática):
capítulo 1 (funções de uma variável) e capítulo 5 (cálculo diferencial em ℝⁿ).
Tem contas (login) e guarda o progresso e as notas dos testes de cada pessoa numa base de dados.

## O que tem

- **13 temas** (6 do capítulo 1, 7 do capítulo 5), cada um com: ideia simples, teoria, método passo a passo,
  exemplo resolvido, erros comuns, mini-quiz e exercícios (88 no total) com dicas e resolução.
- **Testes**: 2 simulações novas do Teste A (20 valores, 1h15) e as perguntas dos capítulos 1 e 5 dos testes
  e exames de 2025/26. Modo "a sério" com cronómetro e autocorreção; a nota fica guardada na conta.
- **Programa de estudo** com 17 blocos, que se marcam como feitos.
- **Formulário** (imprimível) e **perfil** com a evolução das notas.
- Gráficos de funções, domínios no plano, linhas de nível e quadros de sinais, desenhados pelo próprio site.

## Acesso: só entra quem o administrador quiser

- Na página de login, quem não tem conta carrega em **Pedir acesso**. A conta fica **à espera** e não consegue entrar
  até o administrador a aprovar.
- O administrador tem o menu **Administração**, onde pode:
  aprovar ou recusar pedidos, **criar contas** (com palavra-passe gerada), bloquear e desbloquear,
  repor palavras-passe, tornar outra pessoa admin, apagar contas e ver o progresso e as notas de cada um.
- Também pode **fechar os pedidos de acesso**: aí só entra quem ele criar.
- Para criar o **primeiro admin** (ou recuperar a palavra-passe de um admin), no terminal:

  ```bash
  npm run admin -- o-teu-utilizador
  npm run admin -- o-teu-utilizador --nova-pass
  ```

## Correr no Mac (desenvolvimento)

```bash
npm run dev
```

Abre em <http://localhost:5180>. Isto arranca dois processos: o servidor da API (porta 5181, com a base de dados
em `data/am.db`) e o Vite (porta 5180), que reencaminha os pedidos `/api` para a API.

## Mudar a data do teste

Em `content/am/provas.yaml`, preenche `teste.data` no formato `AAAA-MM-DD` (por ex. `'2026-11-26'`).
A contagem decrescente aparece logo na página inicial e na página dos testes.

## Disciplinas

O site está dividido por disciplinas. Cada uma tem o seu endereço, o seu menu e a sua cor.
O login, o ranking e o perfil são os mesmos para todas.

| Disciplina | Endereço | Conteúdo | Código das páginas |
|---|---|---|---|
| Análise Matemática | `#/am` | `content/am/` | `src/pages/` |
| Matemática Discreta | `#/md` | `content/md/` | `src/md/` |
| Álgebra Linear e Geometria Analítica | `#/alga` | (ainda sem conteúdo) | `src/pages/Alga.tsx` |

- A lista das disciplinas está em `src/lib/disciplinas.ts`; as cores estão em `src/index.css` (`.disc-md`, `.disc-alga`).
- O progresso de todas fica na conta da pessoa: os temas em `progress.topics` (os ids dos temas não se podem repetir
  entre disciplinas) e o resto de MD (modo exame, cartões, frequências) em `progress.md`.
- Os endereços antigos (`#/tema/…`, `#/testes`, …) continuam a funcionar: vão dar a Análise Matemática.

## Editar conteúdo

Tudo o que é texto está em `content/am/` e `content/md/` (YAML). Depois de editar, corre as verificações
(verificam as duas disciplinas):

```bash
npm run check     # YAML, fórmulas KaTeX, gráficos e ligações entre ficheiros
npm run verify    # confirma as contas com o sympy (precisa de: pip install sympy pyyaml)
```

Para publicar: `git add -A && git commit -m "…" && git push` (ver `COMO-FUNCIONA-O-DEPLOY.md`).

## Pôr online numa VPS

O servidor (`server/index.mjs`) não tem dependências externas: usa o SQLite e o scrypt que vêm com o Node
(precisa do **Node 22.5 ou mais recente**). Uma VPS com 1 vCPU e 1 GB de RAM chega.

1. No Mac: `npm run build` (cria a pasta `dist/`).
2. Copia para a VPS as pastas `dist/`, `server/` e o ficheiro `package.json` (não precisas de `node_modules`).
   Depois, na VPS, cria o teu administrador: `npm run admin -- o-teu-utilizador`.
3. Na VPS, arranca o servidor (de preferência com o pm2, que o volta a ligar se falhar):

   ```bash
   NODE_ENV=production PORT=5181 COOKIE_SECURE=1 node server/index.mjs
   ```

   ou `pm2 start ecosystem.config.cjs` (acrescenta `COOKIE_SECURE: 1` em `env` quando tiveres HTTPS).
4. Põe um **nginx** ou **Caddy** à frente, com HTTPS (Let's Encrypt), a reencaminhar para `127.0.0.1:5181`.
   Com o Caddy basta:

   ```
   o-teu-dominio.pt {
     reverse_proxy 127.0.0.1:5181
   }
   ```

5. A base de dados fica em `data/am.db`. Faz cópias de segurança desse ficheiro (por ex. uma vez por dia).

### Segurança

- As palavras-passe são guardadas com **scrypt** (com sal), nunca em texto.
- A sessão é um cookie `HttpOnly` e `SameSite=Lax`; em produção com HTTPS usa `COOKIE_SECURE=1`.
- Há um limite de tentativas de login por IP (20 em 15 minutos), **desligado por defeito**. Para o ligar, põe `LOGIN_LIMIT: "1"` no `env` do pm2.
- Cada pessoa pode apagar a sua conta no perfil.

## Estrutura

```
content/        texto do site (YAML)
server/         servidor da API + base de dados (Node, sem dependências)
src/            site (React + Tailwind)
  components/   Diagram (gráficos), Learn (exemplos, quiz, exercícios), Rich (texto com fórmulas)
  lib/          account (login + progresso), content (lê o YAML), expr (fórmulas dos gráficos)
  pages/        Início, Tema, Programa, Testes, Formulário, Perfil, Login
scripts/        dev.mjs, check-content.ts, verify.py
data/           base de dados (não vai para o git)
```
