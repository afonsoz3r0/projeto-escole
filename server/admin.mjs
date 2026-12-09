// Cria (ou promove) um administrador a partir do terminal. Útil para o primeiro admin, e se te esqueceres da palavra-passe.
//
//   npm run admin -- <utilizador>                 → pede a palavra-passe (se a conta não existir) e torna-a admin
//   npm run admin -- <utilizador> --nova-pass     → muda também a palavra-passe
//
import { createInterface } from 'node:readline'
import { db, hashPassword, USER_RE, validPassword, DB_PATH } from './db.mjs'

const [username, flag] = process.argv.slice(2)
if (!username || !USER_RE.test(username)) {
  console.error('Uso: npm run admin -- <utilizador> [--nova-pass]\n(3 a 30 letras, números, ponto, hífen ou _)')
  process.exit(1)
}

function ask(q, hidden = true) {
  const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true })
  if (hidden) rl._writeToOutput = (s) => { if (s.includes(q)) rl.output.write(s) }
  return new Promise((res) => rl.question(q, (a) => { rl.close(); if (hidden) process.stdout.write('\n'); res(a) }))
}

const row = db.prepare('SELECT id, nome FROM users WHERE username = ?').get(username)
if (!row || flag === '--nova-pass') {
  const p1 = await ask('Palavra-passe: ')
  const p2 = await ask('Repete a palavra-passe: ')
  if (p1 !== p2) { console.error('As palavras-passe não são iguais.'); process.exit(1) }
  if (!validPassword(p1)) { console.error('A palavra-passe tem de ter pelo menos 6 caracteres.'); process.exit(1) }
  if (row) db.prepare('UPDATE users SET pass_hash = ? WHERE id = ?').run(hashPassword(p1), row.id)
  else {
    const nome = (await ask('O teu nome: ', false)).trim() || username
    db.prepare(`INSERT INTO users (username, nome, pass_hash, role, status) VALUES (?, ?, ?, 'admin', 'ativo')`).run(username, nome.slice(0, 60), hashPassword(p1))
  }
}
db.prepare(`UPDATE users SET role = 'admin', status = 'ativo' WHERE username = ?`).run(username)
console.log(`✓ ${username} é administrador (base de dados: ${DB_PATH}).`)
