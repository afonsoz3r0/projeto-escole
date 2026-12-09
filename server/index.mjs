// Servidor do site de AM: contas (com aprovação do administrador), progresso e testes de cada pessoa.
// Sem dependências externas: usa o SQLite e o scrypt que já vêm com o Node (>= 22.5).
//
//   Desenvolvimento:  node server/index.mjs            (API em http://127.0.0.1:5181, o Vite faz proxy de /api)
//   Produção:         NODE_ENV=production node server/index.mjs   (serve também a pasta dist/)
//   Primeiro admin:   npm run admin -- <utilizador>
//
// Variáveis de ambiente opcionais:
//   PORT=5181             porta do servidor
//   HOST=127.0.0.1        endereço onde escuta (atrás de um nginx/Caddy fica 127.0.0.1)
//   DB_PATH=data/am.db    ficheiro da base de dados
//   COOKIE_SECURE=1       marca o cookie como Secure (usar quando o site está em HTTPS)

import { createServer } from 'node:http'
import { randomBytes, createHash } from 'node:crypto'
import { readFile, stat } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'
import { db, DB_PATH, ROOT, hashPassword, checkPassword, getSetting, setSetting, USER_RE, validPassword } from './db.mjs'

const PROD = process.env.NODE_ENV === 'production'
const PORT = Number(process.env.PORT ?? 5181)
const HOST = process.env.HOST ?? '127.0.0.1'
const COOKIE_SECURE = process.env.COOKIE_SECURE === '1'
const SESSION_DAYS = 60
const DIST = join(ROOT, 'dist')

db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(Date.now())

/* ---------------- sessões ---------------- */
const sha = (t) => createHash('sha256').update(t).digest('hex')
// hash "falso" para gastar o mesmo tempo quando o utilizador não existe
const DUMMY = hashPassword(randomBytes(12).toString('hex'))

function newSession(userId) {
  const token = randomBytes(32).toString('base64url')
  db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)').run(sha(token), userId, Date.now() + SESSION_DAYS * 864e5)
  return token
}
function cookie(token, maxAge) {
  return `am_sess=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${COOKIE_SECURE ? '; Secure' : ''}`
}
function readCookie(req, name) {
  const m = new RegExp(`(?:^|;\\s*)${name}=([^;]+)`).exec(req.headers.cookie ?? '')
  return m ? m[1] : null
}
const publicUser = (r) => ({ id: r.id, username: r.username, nome: r.nome, role: r.role, desde: r.created_at })
function currentUser(req) {
  const t = readCookie(req, 'am_sess')
  if (!t) return null
  const row = db.prepare('SELECT u.*, s.expires_at FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?').get(sha(t))
  if (!row || row.expires_at < Date.now() || row.status !== 'ativo') return null
  db.prepare(`UPDATE users SET last_seen = datetime('now') WHERE id = ? AND (last_seen IS NULL OR last_seen < datetime('now', '-5 minutes'))`).run(row.id)
  return publicUser(row)
}

/* ---------------- limite de tentativas (contra adivinhar passwords) ---------------- */
// Desligado por agora. Para voltar a ligar: LOGIN_LIMIT=1 no env do pm2 (ecosystem.config.cjs).
const LIMITE_LIGADO = process.env.LOGIN_LIMIT === '1'
const tries = new Map()
function tooMany(ip) {
  if (!LIMITE_LIGADO) return false
  const now = Date.now()
  const arr = (tries.get(ip) ?? []).filter((t) => now - t < 15 * 60e3)
  tries.set(ip, arr)
  return arr.length >= 20
}
const fail = (ip) => tries.set(ip, [...(tries.get(ip) ?? []), Date.now()])

/* ---------------- utilitários HTTP ---------------- */
function send(res, status, body, headers = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers })
  res.end(JSON.stringify(body))
}
async function readJson(req, limit = 512 * 1024) {
  let size = 0
  const chunks = []
  for await (const c of req) {
    size += c.length
    if (size > limit) throw Object.assign(new Error('Pedido demasiado grande'), { status: 413 })
    chunks.push(c)
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}') } catch { throw Object.assign(new Error('JSON inválido'), { status: 400 }) }
}
// atrás do Caddy/nginx o IP verdadeiro é o ÚLTIMO do X-Forwarded-For (o primeiro pode ser inventado pelo cliente)
const ipOf = (req) => (req.headers['x-forwarded-for']?.split(',').at(-1)?.trim()) || req.socket.remoteAddress || '?'
const bad = (msg, status = 400) => Object.assign(new Error(msg), { status })

/* ---------------- API ---------------- */
async function api(req, res, path) {
  const method = req.method
  // proteção simples contra pedidos de outros sites (CSRF): só aceita JSON
  if (method !== 'GET' && !(req.headers['content-type'] ?? '').includes('application/json')) return send(res, 415, { erro: 'Use JSON.' })

  if (path === '/api/config' && method === 'GET') return send(res, 200, { pedidosAbertos: getSetting('pedidosAbertos', true) })

  // Pedido de acesso: a conta fica "pendente" até o administrador a aprovar.
  if (path === '/api/register' && method === 'POST') {
    const ip = ipOf(req)
    if (tooMany(ip)) return send(res, 429, { erro: 'Demasiadas tentativas. Espera uns minutos.' })
    if (!getSetting('pedidosAbertos', true)) return send(res, 403, { erro: 'Os pedidos de acesso estão fechados. Fala com o administrador.' })
    const { username, nome, password } = await readJson(req)
    const u = String(username ?? '').trim(), n = String(nome ?? '').trim(), p = String(password ?? '')
    if (!USER_RE.test(u)) return send(res, 400, { erro: 'O nome de utilizador tem de ter 3 a 30 letras, números, ponto, hífen ou _.' })
    if (n.length < 1 || n.length > 60) return send(res, 400, { erro: 'Escreve o teu nome (até 60 letras).' })
    if (!validPassword(p)) return send(res, 400, { erro: 'A palavra-passe tem de ter pelo menos 6 caracteres.' })
    fail(ip) // conta para o limite (evita encher a base de dados de pedidos)
    if (db.prepare('SELECT 1 FROM users WHERE username = ?').get(u)) return send(res, 409, { erro: 'Esse nome de utilizador já existe.' })
    db.prepare(`INSERT INTO users (username, nome, pass_hash, role, status) VALUES (?, ?, ?, 'aluno', 'pendente')`).run(u, n, hashPassword(p))
    return send(res, 201, { pendente: true })
  }

  if (path === '/api/login' && method === 'POST') {
    const ip = ipOf(req)
    if (tooMany(ip)) return send(res, 429, { erro: 'Demasiadas tentativas. Espera uns minutos.' })
    const { username, password } = await readJson(req)
    const row = db.prepare('SELECT * FROM users WHERE username = ?').get(String(username ?? '').trim())
    const ok = checkPassword(String(password ?? ''), row?.pass_hash ?? DUMMY) && !!row
    if (!ok) { fail(ip); return send(res, 401, { erro: 'Utilizador ou palavra-passe errados.' }) }
    if (row.status === 'pendente') return send(res, 403, { erro: 'O teu pedido de acesso ainda não foi aprovado. Tenta mais tarde.' })
    if (row.status !== 'ativo') return send(res, 403, { erro: 'Esta conta está bloqueada. Fala com o administrador.' })
    const token = newSession(row.id)
    db.prepare(`UPDATE users SET last_seen = datetime('now') WHERE id = ?`).run(row.id)
    return send(res, 200, { user: publicUser(row) }, { 'Set-Cookie': cookie(token, SESSION_DAYS * 86400) })
  }

  if (path === '/api/logout' && method === 'POST') {
    const t = readCookie(req, 'am_sess')
    if (t) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha(t))
    return send(res, 200, { ok: true }, { 'Set-Cookie': cookie('', 0) })
  }

  // a partir daqui é preciso ter sessão iniciada (e conta ativa)
  const user = currentUser(req)
  if (path === '/api/me' && method === 'GET') return send(res, 200, { user })
  if (!user) return send(res, 401, { erro: 'Sessão terminada. Entra outra vez.' })

  if (path === '/api/progress' && method === 'GET') {
    const row = db.prepare('SELECT data, updated_at FROM progress WHERE user_id = ?').get(user.id)
    return send(res, 200, { data: row ? JSON.parse(row.data) : null, updatedAt: row?.updated_at ?? null })
  }
  if (path === '/api/progress' && method === 'PUT') {
    const { data } = await readJson(req)
    if (typeof data !== 'object' || data === null || Array.isArray(data)) return send(res, 400, { erro: 'Progresso inválido.' })
    db.prepare(`INSERT INTO progress (user_id, data, updated_at) VALUES (?, ?, datetime('now'))
                ON CONFLICT(user_id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`).run(user.id, JSON.stringify(data))
    return send(res, 200, { ok: true })
  }

  if (path === '/api/attempts' && method === 'GET') {
    const rows = db.prepare('SELECT id, prova_id, nota, notas, duracao_s, created_at FROM attempts WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT 200').all(user.id)
    return send(res, 200, { attempts: rows.map((r) => ({ id: r.id, provaId: r.prova_id, nota: r.nota, notas: JSON.parse(r.notas), duracao: r.duracao_s, data: r.created_at })) })
  }
  if (path === '/api/attempts' && method === 'POST') {
    const { provaId, nota, notas, duracao, replaceId } = await readJson(req, 64 * 1024)
    if (typeof provaId !== 'string' || provaId.length > 60 || typeof nota !== 'number' || !Number.isFinite(nota) || nota < 0 || nota > 20) return send(res, 400, { erro: 'Tentativa inválida.' })
    const dur = Number.isFinite(duracao) ? Math.max(0, Math.round(duracao)) : null
    if (Number.isInteger(replaceId)) {
      const r = db.prepare('UPDATE attempts SET nota = ?, notas = ? WHERE id = ? AND user_id = ?').run(nota, JSON.stringify(notas ?? {}), replaceId, user.id)
      if (r.changes) return send(res, 200, { id: replaceId })
    }
    const r = db.prepare('INSERT INTO attempts (user_id, prova_id, nota, notas, duracao_s) VALUES (?, ?, ?, ?, ?)').run(user.id, provaId, nota, JSON.stringify(notas ?? {}), dur)
    return send(res, 201, { id: Number(r.lastInsertRowid) })
  }

  if (path === '/api/ranking' && method === 'GET') return send(res, 200, { ranking: ranking(user.id), regras: PONTOS })

  if (path === '/api/password' && method === 'PUT') {
    const { atual, nova } = await readJson(req)
    const row = db.prepare('SELECT pass_hash FROM users WHERE id = ?').get(user.id)
    if (!checkPassword(String(atual ?? ''), row.pass_hash)) return send(res, 401, { erro: 'A palavra-passe atual está errada.' })
    if (!validPassword(nova)) return send(res, 400, { erro: 'A nova palavra-passe tem de ter pelo menos 6 caracteres.' })
    db.prepare('UPDATE users SET pass_hash = ? WHERE id = ?').run(hashPassword(nova), user.id)
    // termina as outras sessões (fica só esta)
    db.prepare('DELETE FROM sessions WHERE user_id = ? AND token_hash != ?').run(user.id, sha(readCookie(req, 'am_sess')))
    return send(res, 200, { ok: true })
  }

  if (path === '/api/account' && method === 'DELETE') {
    const { password } = await readJson(req)
    const row = db.prepare('SELECT pass_hash, role FROM users WHERE id = ?').get(user.id)
    if (!checkPassword(String(password ?? ''), row.pass_hash)) return send(res, 401, { erro: 'Palavra-passe errada.' })
    if (row.role === 'admin' && db.prepare(`SELECT COUNT(*) n FROM users WHERE role = 'admin' AND status = 'ativo'`).get().n <= 1) return send(res, 400, { erro: 'És o único administrador: não podes apagar a tua conta.' })
    db.prepare('DELETE FROM users WHERE id = ?').run(user.id)
    return send(res, 200, { ok: true }, { 'Set-Cookie': cookie('', 0) })
  }

  /* ---------- administração ---------- */
  if (path.startsWith('/api/admin/')) {
    if (user.role !== 'admin') return send(res, 403, { erro: 'Só o administrador pode fazer isto.' })
    return admin(req, res, path, user)
  }

  return send(res, 404, { erro: 'Não encontrado.' })
}

/* ---------- ranking (competição) ---------- */
// Pontos: calculados aqui no servidor, iguais para toda a gente.
const PONTOS = { exercicio: 10, exemplo: 5, quiz: 20, bloco: 15, teste: 5 }
function ranking(meId) {
  const users = db.prepare(`SELECT u.id, u.nome, u.created_at, p.data FROM users u LEFT JOIN progress p ON p.user_id = u.id WHERE u.status = 'ativo'`).all()
  const best = db.prepare('SELECT user_id, prova_id, MAX(nota) AS melhor, COUNT(*) AS n FROM attempts GROUP BY user_id, prova_id').all()
  const rows = users.map((u) => {
    let prog = {}
    try { prog = u.data ? JSON.parse(u.data) : {} } catch { /* progresso inválido: conta como vazio */ }
    const topics = Object.values(prog.topics ?? {})
    const exercicios = topics.reduce((s, t) => s + Object.values(t?.exercises ?? {}).filter((x) => x === true).length, 0)
    const exemplos = topics.filter((t) => t?.exampleDone === true).length
    const quiz = topics.reduce((s, t) => s + Math.min(1, Math.max(0, Number(t?.quizBest) || 0)), 0)
    const blocos = Object.values(prog.plano ?? {}).filter((x) => x === true).length
    const provas = best.filter((b) => b.user_id === u.id)
    const somaTestes = provas.reduce((s, b) => s + Math.min(20, Math.max(0, b.melhor)), 0)
    const pontos = Math.round(exercicios * PONTOS.exercicio + exemplos * PONTOS.exemplo + quiz * PONTOS.quiz + blocos * PONTOS.bloco + somaTestes * PONTOS.teste)
    return {
      eu: u.id === meId,
      nome: u.nome,
      pontos,
      exercicios,
      blocos,
      testes: provas.reduce((s, b) => s + b.n, 0),
      melhor: provas.length ? Math.max(...provas.map((b) => b.melhor)) : null,
      media: provas.length ? Math.round((somaTestes / provas.length) * 100) / 100 : null,
      desde: u.created_at,
    }
  })
  rows.sort((a, b) => b.pontos - a.pontos || b.exercicios - a.exercicios || a.desde.localeCompare(b.desde))
  // posições com empates (1, 2, 2, 4…)
  return rows.map((r, i) => ({ ...r, pos: i && rows[i - 1].pontos === r.pontos ? null : i + 1 })).map((r, i, a) => ({ ...r, pos: r.pos ?? a.slice(0, i).reverse().find((x) => x.pos)?.pos ?? 1 }))
}

const admins = () => db.prepare(`SELECT COUNT(*) n FROM users WHERE role = 'admin' AND status = 'ativo'`).get().n

async function admin(req, res, path, me) {
  const method = req.method

  if (path === '/api/admin/users' && method === 'GET') {
    const rows = db.prepare(`
      SELECT u.id, u.username, u.nome, u.role, u.status, u.created_at, u.last_seen, p.data AS progress, p.updated_at AS progress_at,
             (SELECT COUNT(*) FROM attempts a WHERE a.user_id = u.id) AS testes,
             (SELECT MAX(nota) FROM attempts a WHERE a.user_id = u.id) AS melhor,
             (SELECT nota FROM attempts a WHERE a.user_id = u.id ORDER BY created_at DESC, id DESC LIMIT 1) AS ultima
      FROM users u LEFT JOIN progress p ON p.user_id = u.id
      ORDER BY CASE u.status WHEN 'pendente' THEN 0 ELSE 1 END, u.created_at DESC`).all()
    return send(res, 200, {
      users: rows.map((r) => ({ id: r.id, username: r.username, nome: r.nome, role: r.role, status: r.status, criado: r.created_at, visto: r.last_seen ?? r.progress_at, progress: r.progress ? JSON.parse(r.progress) : null, testes: r.testes, melhor: r.melhor, ultima: r.ultima })),
      pedidosAbertos: getSetting('pedidosAbertos', true),
    })
  }

  if (path === '/api/admin/users' && method === 'POST') {
    const { username, nome, password, role } = await readJson(req)
    const u = String(username ?? '').trim(), n = String(nome ?? '').trim()
    if (!USER_RE.test(u)) throw bad('O nome de utilizador tem de ter 3 a 30 letras, números, ponto, hífen ou _.')
    if (!n || n.length > 60) throw bad('Escreve o nome (até 60 letras).')
    if (!validPassword(password)) throw bad('A palavra-passe tem de ter pelo menos 6 caracteres.')
    if (db.prepare('SELECT 1 FROM users WHERE username = ?').get(u)) throw bad('Esse nome de utilizador já existe.', 409)
    const r = db.prepare(`INSERT INTO users (username, nome, pass_hash, role, status) VALUES (?, ?, ?, ?, 'ativo')`).run(u, n, hashPassword(password), role === 'admin' ? 'admin' : 'aluno')
    return send(res, 201, { id: Number(r.lastInsertRowid) })
  }

  if (path === '/api/admin/settings' && method === 'PUT') {
    const { pedidosAbertos } = await readJson(req)
    if (typeof pedidosAbertos === 'boolean') setSetting('pedidosAbertos', pedidosAbertos)
    return send(res, 200, { pedidosAbertos: getSetting('pedidosAbertos', true) })
  }

  const m = /^\/api\/admin\/users\/(\d+)(\/password)?$/.exec(path)
  if (m) {
    const id = Number(m[1])
    const target = db.prepare('SELECT id, role, status FROM users WHERE id = ?').get(id)
    if (!target) throw bad('Utilizador não encontrado.', 404)

    if (m[2] && method === 'PUT') {
      const { password } = await readJson(req)
      if (!validPassword(password)) throw bad('A palavra-passe tem de ter pelo menos 6 caracteres.')
      db.prepare('UPDATE users SET pass_hash = ? WHERE id = ?').run(hashPassword(password), id)
      db.prepare('DELETE FROM sessions WHERE user_id = ?').run(id)
      return send(res, 200, { ok: true })
    }
    if (!m[2] && method === 'PATCH') {
      const { status, role, nome } = await readJson(req)
      if (id === me.id && ((status && status !== 'ativo') || (role && role !== 'admin'))) throw bad('Não podes bloquear nem tirar o admin a ti próprio.')
      if (status && !['ativo', 'bloqueado', 'pendente'].includes(status)) throw bad('Estado inválido.')
      if (role && !['admin', 'aluno'].includes(role)) throw bad('Papel inválido.')
      if (target.role === 'admin' && target.status === 'ativo' && ((status && status !== 'ativo') || role === 'aluno') && admins() <= 1) throw bad('Tem de ficar pelo menos um administrador ativo.')
      if (status) db.prepare('UPDATE users SET status = ? WHERE id = ?').run(status, id)
      if (role) db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, id)
      if (typeof nome === 'string' && nome.trim() && nome.length <= 60) db.prepare('UPDATE users SET nome = ? WHERE id = ?').run(nome.trim(), id)
      if (status && status !== 'ativo') db.prepare('DELETE FROM sessions WHERE user_id = ?').run(id)
      return send(res, 200, { ok: true })
    }
    if (!m[2] && method === 'DELETE') {
      if (id === me.id) throw bad('Para apagares a tua conta usa o Perfil.')
      if (target.role === 'admin' && target.status === 'ativo' && admins() <= 1) throw bad('Tem de ficar pelo menos um administrador ativo.')
      db.prepare('DELETE FROM users WHERE id = ?').run(id)
      return send(res, 200, { ok: true })
    }
  }
  return send(res, 404, { erro: 'Não encontrado.' })
}

/* ---------------- ficheiros estáticos (produção) ---------------- */
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.json': 'application/json', '.ico': 'image/x-icon' }
async function serveStatic(req, res, path) {
  let file = normalize(join(DIST, decodeURIComponent(path)))
  if (!file.startsWith(DIST)) return send(res, 403, { erro: 'Proibido' })
  try { if ((await stat(file)).isDirectory()) file = join(file, 'index.html') } catch { file = join(DIST, 'index.html') }
  try {
    const body = await readFile(file)
    const hashed = file.startsWith(join(DIST, 'assets'))
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream', 'Cache-Control': hashed ? 'public, max-age=31536000, immutable' : 'no-cache', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin', 'X-Frame-Options': 'DENY' })
    res.end(body)
  } catch {
    send(res, 404, { erro: 'Falta a pasta dist/. Corre "npm run build" primeiro.' })
  }
}

createServer(async (req, res) => {
  const path = (req.url ?? '/').split('?')[0]
  try {
    if (path.startsWith('/api/')) return await api(req, res, path)
    if (PROD) return await serveStatic(req, res, path)
    send(res, 404, { erro: 'Em desenvolvimento o site é servido pelo Vite (npm run dev).' })
  } catch (e) {
    if (!res.headersSent) send(res, e.status ?? 500, { erro: e.status ? e.message : 'Erro no servidor.' })
    if (!e.status) console.error(e)
  }
}).listen(PORT, HOST, () => {
  const n = db.prepare(`SELECT COUNT(*) n FROM users WHERE role = 'admin'`).get().n
  console.log(`AM-Estudo: servidor em http://${HOST}:${PORT} (${PROD ? 'produção' : 'desenvolvimento'}) · base de dados ${DB_PATH}`)
  if (!n) console.log('Ainda não há administrador. Cria um com:  npm run admin -- <utilizador>')
})
