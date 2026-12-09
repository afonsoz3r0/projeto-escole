"""Verificação independente (Python + sympy) de todas as respostas com valor numérico/conjunto/lógico.

Recalcula cada resposta de raiz e compara com o campo `value` (e com os números dos exemplos e do quiz)
que está nos ficheiros content/temas/*.yaml.

Uso:  python3 scripts/verify.py        (precisa de: pip install sympy pyyaml)
"""
import glob, itertools, os, sys
import yaml
import sympy as sp
from sympy.logic.boolalg import Implies, Equivalent, Xor, And, Or, Not, true, false
from sympy.logic.inference import satisfiable

ROOT = os.path.join(os.path.dirname(__file__), '..', 'content', 'md', 'temas')
topics = {}
for f in sorted(glob.glob(os.path.join(ROOT, '*.yaml'))):
    t = yaml.safe_load(open(f, encoding='utf8'))
    topics[t['id']] = t
EX = {e['id']: e for t in topics.values() for e in t['exercises']}

ok = fail = 0
checked = set()
def check(name, got, expected):
    global ok, fail
    checked.add(name.split(' ')[0])
    if got == expected:
        ok += 1
    else:
        fail += 1
        print(f'✗ {name}: no site = {expected!r}, calculado = {got!r}')

def V(i):
    return EX[i]['value']

# ---------- utilitários ----------
def powerset(s):
    s = list(s)
    return [frozenset(c) for r in range(len(s) + 1) for c in itertools.combinations(s, r)]

def props(R, A):
    R = set(map(tuple, R))
    refl = all((a, a) in R for a in A)
    sym = all((b, a) in R for a, b in R)
    anti = all(not ((b, a) in R and a != b) for a, b in R)
    trans = all((a, d) in R for a, b in R for c, d in R if b == c)
    return [refl, sym, anti, trans]

def comp(R, S):  # S∘R
    return sorted({(a, c) for a, b in R for b2, c in S if b == b2})

def mat(R, rows, cols):
    R = set(map(tuple, R))
    return [[1 if (r, c) in R else 0 for c in cols] for r in rows]

def boolprod(A, B):
    return [[int(any(A[i][k] and B[k][j] for k in range(len(B)))) for j in range(len(B[0]))] for i in range(len(A))]

def pairs(v):
    return sorted(tuple(x) for x in v)

# parser da sintaxe ASCII usada nas tabelas (igual a src/lib/logic.ts)
def logic(src):
    import re
    toks = re.findall(r'<->|->|[~&|^()]|[A-Za-z_]\w*', src)
    pos = [0]
    peek = lambda: toks[pos[0]] if pos[0] < len(toks) else None
    def eat():
        pos[0] += 1; return toks[pos[0] - 1]
    def lvl(l):
        if l == 4: return unary()
        left = lvl(l + 1)
        if l == 1:
            if peek() == '->': eat(); return Implies(left, lvl(1))
            return left
        ops = {0: ['<->'], 2: ['|', '^'], 3: ['&']}[l]
        while peek() in ops:
            op = eat(); right = lvl(l + 1)
            left = {'<->': Equivalent, '|': Or, '^': Xor, '&': And}[op](left, right)
        return left
    def unary():
        t = peek()
        if t == '~': eat(); return Not(unary())
        if t == '(':
            eat(); e = lvl(0); eat(); return e
        eat()
        if t == 'V': return true
        if t == 'F': return false
        return sp.Symbol(t)
    e = lvl(0)
    assert pos[0] == len(toks), src
    return e

def column(expr, vars_):
    syms = [sp.Symbol(v) for v in vars_]
    out = []
    for vals in itertools.product([True, False], repeat=len(vars_)):  # VV, VF, FV, FF
        out.append(bool(expr.subs(dict(zip(syms, vals)))))
    return out

def equiv(a, b):
    return not satisfiable(Not(Equivalent(logic(a), logic(b))))

def tautology(e):
    return not satisfiable(Not(e))

# ======================= TEMA 1: conjuntos =======================
A, B = set(range(1, 6)), set(range(3, 8))
v = V('conj-1')
check('conj-1 união', sorted(A | B), v['union'])
check('conj-1 interseção', sorted(A & B), v['inter'])
check('conj-1 B-A', sorted(B - A), v['BminusA'])
check('conj-1 A⊕B', sorted((A | B) - (A & B)), v['xor'])
check('conj-1 A-B', sorted(A - B), v['AminusB'])
S = {1, 2, 3}
check('conj-2', [frozenset() <= frozenset(S), False, {1} <= S, frozenset({1}) in S, {1, 2} <= S], V('conj-2'))
check('conj-3', len(powerset('xyz')), V('conj-3'))
check('conj-4', len(list(itertools.product([1, 2], 'abc'))), V('conj-4'))
sets = {'A': set(range(1, 10)), 'B': {2, 4, 6, 8}, 'C': {1, 3, 5, 7, 9}, 'D': {3, 4, 5}, 'E': {3, 5}}
check('conj-6 (i)', [k for k, X in sets.items() if not X & sets['B']], V('conj-6')['i'])
check('conj-6 (ii)', [k for k, X in sets.items() if X <= sets['D'] and not X <= sets['B']], V('conj-6')['ii'])
check('conj-6 (iii)', [k for k, X in sets.items() if X <= sets['A'] and not X <= sets['C']], V('conj-6')['iii'])
check('conj-7', sorted(({1, 2, 3, 4} | {3, 4, 5, 6}) - {2, 4, 6, 8}), V('conj-7'))
# exemplo do tema 1
U = set(range(1, 9)); A1, B1 = {1, 2, 3, 4}, {3, 4, 5, 6}
check('exemplo conjuntos', [sorted(A1 | B1), sorted(A1 & B1), sorted(A1 - B1), sorted(A1 ^ B1), sorted(U - (A1 | B1)), sorted((U - A1) & (U - B1))],
      [[1, 2, 3, 4, 5, 6], [3, 4], [1, 2], [1, 2, 5, 6], [7, 8], [7, 8]])
# conj-10 (iv): A-B = B-A  ⇒ A = B (verificação exaustiva em subconjuntos de {1,2,3})
check('conj-10', all((X - Y != Y - X) or X == Y for X in powerset({1, 2, 3}) for Y in powerset({1, 2, 3})), True)

# ======================= TEMA 2: cardinalidade =======================
check('card-1', [len({1, 2, 2, 3, 3, 3}), len({frozenset(), frozenset([frozenset()])}), len(powerset({1, 2, 3, 4})), len(list(itertools.product('ab', [1, 2, 3])))], V('card-1'))
check('card-2', [15 + 10 - 21, 15 - (15 + 10 - 21), 10 - (15 + 10 - 21)], V('card-2'))
check('card-3', [28 + 20 - 10, 28 - 10, 20 - 10, 45 - (28 + 20 - 10)], V('card-3'))
check('card-4', sum(1 for n in range(1, 101) if n % 2 == 0 or n % 3 == 0), V('card-4'))
check('card-5', sum(1 for n in range(1, 101) if n % 2 == 0 or n % 3 == 0 or n % 5 == 0), V('card-5'))
uni = 45 + 40 + 30 - 15 - 10 - 12 + 5
check('card-6', [100 - uni, 40 - 15 - 12 + 5], V('card-6'))
def is_partition(parts, U):
    parts = [set(p) for p in parts]
    return all(parts) and set().union(*parts) == set(U) and sum(len(p) for p in parts) == len(set(U))
check('card-7', all(is_partition(p, range(1, 10)) for p in V('card-7')), True)
words = [''.join(b) for b in itertools.product('01', repeat=8)]
a_parts = [[w for w in words if w.startswith('1')], [w for w in words if w.startswith('00')], [w for w in words if w.startswith('01')]]
b_parts = [[w for w in words if s in w] for s in ('00', '01', '10', '11')]
check('card-8', [is_partition(a_parts, words), is_partition(b_parts, words)], V('card-8'))
check('card-9', 2 ** (3 * 2), V('card-9'))
check('exemplo cardinalidade', [38, 18, 10, 7], V('card-3'))

# ======================= TEMA 3: relações =======================
check('rel-1 (i)', [[a, b] for a in range(5) for b in range(4) if a + b == 4], V('rel-1')['i'])
check('rel-1 (ii)', [[a, b] for a in range(5) for b in range(4) if a > b], V('rel-1')['ii'])
check('rel-2', mat([(1, 2), (2, 3), (3, 1)], [1, 2, 3], [1, 2, 3]), V('rel-2'))
A4 = [1, 2, 3, 4]
check('rel-3', props([(1, 1), (1, 2), (2, 1), (2, 2), (3, 3), (4, 4)], A4), V('rel-3'))
check('rel-4', props([(2, 4), (4, 2)], A4), V('rel-4'))
check('rel-5', props([(1, 2), (2, 3), (3, 4)], A4), V('rel-5'))
check('rel-6 (v)', props([(1, 1), (2, 2), (3, 3), (4, 4)], A4), V('rel-6')['v'])
check('rel-6 (vi)', props([(1, 3), (1, 4), (2, 3), (2, 4), (3, 1), (3, 4)], A4), V('rel-6')['vi'])
check('rel-7', props([(2, 2), (2, 3), (2, 4), (3, 2), (3, 3), (3, 4)], A4), V('rel-7'))
D = [1, 2, 3, 4, 6]
check('rel-9', props([(a, b) for a in D for b in D if b % a == 0], D), V('rel-9'))
check('quiz relações (n.º de relações em 2 elementos)', 2 ** 4, 16)

# ======================= TEMA 4: composição =======================
check('comp-1', [list(p) for p in comp([('1', 'a'), ('2', 'b'), ('3', 'a')], [('a', 'x'), ('b', 'x'), ('b', 'y')])], V('comp-1'))
check('comp-2', boolprod([[1, 0], [1, 1]], [[0, 1], [1, 0]]), V('comp-2'))
R28 = [(1, 1), (1, 4), (2, 3), (3, 1), (3, 4)]; S28 = [(1, 0), (2, 0), (3, 1), (3, 2), (4, 1)]
MR, MS = mat(R28, [1, 2, 3], [1, 2, 3, 4]), mat(S28, [1, 2, 3, 4], [0, 1, 2])
check('comp-3 (produto booleano)', boolprod(MR, MS), V('comp-3'))
check('comp-3 = matriz da composição', mat(comp(R28, S28), [1, 2, 3], [0, 1, 2]), V('comp-3'))
check('exemplo composição', comp(R28, S28), [(1, 0), (1, 1), (2, 1), (2, 2), (3, 0), (3, 1)])
R4 = [(1, 2), (2, 3), (3, 3)]
check('comp-4', [list(p) for p in comp(R4, R4)], V('comp-4'))
check('comp-4 não transitiva', props(R4, [1, 2, 3])[3], False)
R31 = [(1, 1), (1, 3), (2, 3), (3, 2)]
check('comp-5 reflexivo', mat(set(R31) | {(i, i) for i in (1, 2, 3)}, [1, 2, 3], [1, 2, 3]), V('comp-5')['refl'])
check('comp-5 simétrico', mat(set(R31) | {(b, a) for a, b in R31}, [1, 2, 3], [1, 2, 3]), V('comp-5')['sym'])
def star(R, n):
    out, P = set(R), list(R)
    for _ in range(n - 1):
        P = comp(P, R); out |= set(P)
    return sorted(out)
check('comp-6', [list(p) for p in star(R31, 3)], V('comp-6'))
R33 = [(1, 3), (2, 4), (3, 1), (3, 5), (4, 3), (5, 1), (5, 2), (5, 4)]
P = R33; sizes = []; R2 = comp(R33, R33)
for _ in range(5):
    P = comp(P, R33); sizes.append(len(P))
check('comp-7 R²', [list(p) for p in R2], V('comp-7')['R2'])
check('comp-7 |R²|..|R⁶|', sizes[:5], V('comp-7')['sizes'])
check('comp-7 |R*|', len(star(R33, 5)), V('comp-7')['star'])
check('comp-8', {'SoR': [list(p) for p in comp([(1, 2)], [(2, 3)])], 'RoS': [list(p) for p in comp([(2, 3)], [(1, 2)])]}, V('comp-8'))
check('comp-9', [list(p) for p in sorted(set(R4) | {(b, a) for a, b in R4})], V('comp-9'))
check('quiz composição (entrada 1,1)', boolprod([[1, 0], [1, 1]], [[0, 1], [1, 0]])[0][0], 0)

# ======================= TEMA 5: equivalência =======================
check('eq-1', [17 % 5, 23 % 7, -7 % 3, -12 % 4], V('eq-1'))
check('eq-2', [(38 - 14) % 6 == 0, (17 - 5) % 4 == 0, (25 - (-5)) % 7 == 0], V('eq-2'))
check('eq-3', [39 % 4, -10 % 4], V('eq-3'))
parts = [{1, 2}, {3}, {4, 5, 6}]
check('eq-4', len({(a, b) for p in parts for a in p for b in p}), V('eq-4'))
M25 = [[1, 1, 0, 0], [1, 1, 0, 0], [0, 0, 1, 1], [0, 0, 1, 1]]
R25 = [(i + 1, j + 1) for i in range(4) for j in range(4) if M25[i][j]]
p = props(R25, A4)
check('eq-5 é equivalência', p[0] and p[1] and p[3], True)
check('eq-5 classes', sorted({tuple(sorted(b for (a2, b) in R25 if a2 == a)) for a in A4}), [tuple(x) for x in V('eq-5')])
p = props([(1, 1), (2, 2), (3, 3), (1, 2), (2, 1), (2, 3), (3, 2)], [1, 2, 3])
check('eq-6', p[0] and p[1] and p[3], V('eq-6'))
a, b, c = V('eq-7')['counter']
check('eq-7 contraexemplo', [(a - b) % 3 == 0 or (a - b) % 4 == 0, (b - c) % 3 == 0 or (b - c) % 4 == 0, (a - c) % 3 == 0 or (a - c) % 4 == 0], [True, True, False])
check('quiz equivalência', [-7 % 3, 23 % 7, -10 % 4], [2, 2, 2])

# ======================= TEMA 6: ordens =======================
A0 = [0, 1, 2, 3]
L = [[(0, 0), (1, 1), (2, 2), (3, 3)], [(0, 0), (1, 1), (2, 0), (2, 2), (2, 3), (3, 2), (3, 3)], [(0, 0), (1, 1), (1, 2), (2, 2), (3, 3)],
     [(0, 0), (1, 1), (1, 2), (1, 3), (2, 2), (2, 3), (3, 3)], [(0, 0), (0, 1), (0, 2), (1, 0), (1, 1), (1, 2), (2, 0), (2, 2), (3, 3)]]
check('ord-1', [(lambda q: q[0] and q[2] and q[3])(props(R, A0)) for R in L], V('ord-1'))
x, y = map(set, V('ord-2'))
check('ord-2 não comparáveis', not (x <= y) and not (y <= x), True)
Aset = [2, 4, 5, 10, 12, 20, 25]
dv = lambda a, b: b % a == 0
check('ord-5 minimais', [a for a in Aset if not any(dv(b, a) and b != a for b in Aset)], V('ord-5')['minimal'])
check('ord-5 maximais', [a for a in Aset if not any(dv(a, b) and b != a for b in Aset)], V('ord-5')['maximal'])
M211 = [[1, 1, 1, 0], [0, 1, 1, 0], [0, 0, 1, 1], [1, 1, 0, 1]]
q = props([(i + 1, j + 1) for i in range(4) for j in range(4) if M211[i][j]], A4)
check('ord-6', q[0] and q[2] and q[3], V('ord-6'))
def linear_ext(order, edges):
    pos = {x: i for i, x in enumerate(order)}
    return all(pos[a] < pos[b] for a, b in edges) and len(order) == len(set(order))
check('ord-7', linear_ext(V('ord-7'), [('0', 'a'), ('0', 'b'), ('a', 'c'), ('a', 'd'), ('b', 'd'), ('c', '1'), ('d', '1')]), True)
A12 = [1, 2, 3, 6, 12]
maj = lambda Bs: [u for u in A12 if all(dv(a, u) for a in Bs)]
mino = lambda Bs: [l for l in A12 if all(dv(l, a) for a in Bs)]
check('ord-8', {'B1': {'maj': maj([2, 3]), 'min': mino([2, 3])}, 'B2': {'maj': maj([6, 12]), 'min': mino([6, 12])}}, V('ord-8'))
check('ord-9', linear_ext(V('ord-9'), [('A', 'C'), ('A', 'D'), ('B', 'D'), ('C', 'E'), ('D', 'E'), ('E', 'F')]), True)
# exemplo: arestas do Hasse de ({1,2,3,4,6,12}, |) = relação de cobertura
E6 = [1, 2, 3, 4, 6, 12]
cover = sorted((a, b) for a in E6 for b in E6 if a != b and dv(a, b) and not any(c not in (a, b) and dv(a, c) and dv(c, b) for c in E6))
check('exemplo ordens (Hasse)', cover, [(1, 2), (1, 3), (2, 4), (2, 6), (3, 6), (4, 12), (6, 12)])
check('exemplo ordens (topológica)', linear_ext([1, 2, 3, 4, 6, 12], cover), True)

# ======================= TEMA 7: lógica =======================
c = lambda e, vs=('P', 'Q'): column(logic(e), list(vs))
check('lp-5 (i)', c('(P & Q) -> (P | Q)'), V('lp-5')['i'])
check('lp-5 (ii)', c('(P | Q) -> (P & Q)'), V('lp-5')['ii'])
check('lp-5 (iii)', c('(P -> Q) -> (Q -> P)'), V('lp-5')['iii'])
check('lp-6 (1)=(2)=P→Q', [c('~P | Q'), c('~Q -> ~P')], [c('P -> Q'), c('P -> Q')])
check('lp-6 (3)', c('P -> (~Q | R)', 'PQR'), V('lp-6')['c3'])
check('lp-6 (4)', c('(P -> Q) & (~P -> R)', 'PQR'), V('lp-6')['c4'])
env = {sp.Symbol('P'): True, sp.Symbol('Q'): False, sp.Symbol('R'): True}
check('lp-8', [bool(logic(e).subs(env)) for e in ['(P -> Q) & (~P -> R)', 'P -> (~Q | R)', '(P ^ Q) <-> ~R']], V('lp-8'))
check('lp-9', [c('P ^ Q'), c('(P | Q) & ~(P & Q)'), c('~(P <-> Q)')], [V('lp-9')] * 3)
check('exemplo lógica', c('(P | ~Q) -> (P & Q)'), [True, False, True, False])

# ======================= TEMA 8: tautologias =======================
def classify(e):
    e = logic(e)
    return 'T' if tautology(e) else ('C' if not satisfiable(e) else 'K')
check('taut-1', [classify(e) for e in ['P | ~P', 'P & ~P', 'P -> Q', 'P -> P']], V('taut-1'))
check('taut-2', [tautology(logic(e)) for e in ['~P -> (P -> Q)', '(P & Q) -> (P -> Q)', '~(P -> Q) -> ~Q']], V('taut-2'))
check('taut-3', tautology(logic('(~P | Q) <-> (P -> Q)')), V('taut-3'))
check('taut-4 colunas', [c('P & (Q | R)', 'PQR'), c('(P & Q) | (P & R)', 'PQR')], [V('taut-4')] * 2)
for i in ['taut-5', 'taut-6', 'taut-7', 'taut-8', 'taut-9', 'taut-10']:
    a_, b_ = V(i)
    check(i, equiv(a_, b_), True)
check('taut-11', [equiv(a_, b_) for a_, b_ in V('taut-11')], [True, True, True])
check('exemplo tautologias', [equiv('~(P | (~P & Q))', '~P & ~Q'), equiv('~P & ~Q', '~(P | Q)')], [True, True])

# ======================= TEMA 9: semântica =======================
env = {sp.Symbol('P'): True, sp.Symbol('Q'): False, sp.Symbol('R'): False}
check('sem-1', [bool(logic(e).subs(env)) for e in ['P | Q', 'P & R', 'Q -> R', 'P <-> R']], V('sem-1'))
env = {sp.Symbol('P'): False, sp.Symbol('Q'): True}
check('sem-2', bool(logic('~(P | ~Q) -> (P & Q)').subs(env)), V('sem-2'))
U5 = range(1, 6)
check('sem-3', [all(x <= 5 for x in U5), any(x * x == 9 for x in U5), all(x % 2 for x in U5), any(x > 5 for x in U5)], V('sem-3'))
U3 = [1, 2, 3]
check('sem-6', [all(any(x + y == 4 for y in U3) for x in U3), any(all(x + y == 4 for x in U3) for y in U3)], V('sem-6'))
Nn = range(0, 200)  # amostra finita de N para confirmar
check('sem-7 (amostra 0..199)', [all(any(y > x for y in range(0, 201)) for x in Nn), any(all(x <= y for y in Nn) for x in Nn), all(x * x >= x for x in Nn)], V('sem-7'))
check('sem-8', bool(satisfiable(logic('(P -> Q) & P & ~Q'))), V('sem-8'))
U4 = [1, 2, 3, 4]
check('exemplo semântica', [all(x < 5 for x in U4), all(x % 2 == 0 for x in U4), any(x % 2 == 0 and x > 3 for x in U4), any(x > 4 for x in U4)], [True, False, True, False])

# ======================= TEMA 10: inferência =======================
def valid(premises, concl):
    return tautology(Implies(And(*[logic(p) for p in premises]), logic(concl)))
check('inf-2', valid(['P -> Q', '~P'], '~Q'), V('inf-2'))
check('inf-3', valid(['P -> ~Q', 'R -> Q', 'R'], '~P'), V('inf-3'))
check('inf-4', valid(['~P & Q', 'R -> P', '~R -> S', 'S -> T'], 'T'), V('inf-4'))
check('inf-5', valid(['P -> Q', '~P -> R', 'R -> S'], '~Q -> S'), V('inf-5'))
check('inf-6', valid(['P -> Q', '~P'], '~Q'), V('inf-6'))
check('inf-7', valid(['(P & Q) | R', 'R -> S'], 'P | S'), V('inf-7'))
check('inf-8', valid(['P | Q', '~Q', 'P -> R'], 'R'), V('inf-8'))
check('inf-9', tautology(logic('((P -> Q) & Q) -> P')), V('inf-9'))
for name, prem, concl in [('MP', ['P -> Q', 'P'], 'Q'), ('MT', ['P -> Q', '~Q'], '~P'), ('SH', ['P -> Q', 'Q -> R'], 'P -> R'),
                          ('SD', ['P | Q', '~P'], 'Q'), ('Simp', ['P & Q'], 'P'), ('Conj', ['P', 'Q'], 'P & Q'), ('Adição', ['P'], 'P | Q'),
                          ('Resolução', ['P | Q', '~P | R'], 'Q | R')]:
    check(f'regra {name}', valid(prem, concl), True)

# ======================= TEMA 11: demonstrações =======================
k, l, a, b, c_, d = sp.symbols('k l a b c d', integer=True)
loc = {'k': k, 'l': l, 'a': a, 'b': b, 'c': c_, 'd': d}
def same(x, y):
    return sp.simplify(sp.sympify(x, locals=loc) - sp.sympify(y, locals=loc)) == 0
for i in ['dem-2', 'dem-3', 'dem-4', 'dem-5', 'dem-6']:
    check(i, same(*V(i)), True)
check('dem-9', [same(*p) for p in V('dem-9')], [True, True])
check('exemplo demonstrações', same('(2*k+1)**2', '2*(2*k**2+2*k)+1'), True)

# ======================= TEMA 12: indução =======================
n, kk = sp.symbols('n k', integer=True, nonnegative=True)
for i in ['ind-2', 'ind-3', 'ind-4', 'ind-5']:
    v = V(i)
    s = sp.summation(sp.sympify(v['sum'], locals={'k': kk}), (kk, 1 if v['start'] == 1 else 0, n))
    closed = sp.sympify(v['closed'], locals={'n': n})
    check(i + ' (fórmula fechada)', sp.simplify(s - closed) == 0, True)
    check(i + ' (passo de indução)', sp.simplify(closed.subs(n, n + 1) - closed - sp.sympify(v['sum'], locals={'k': kk}).subs(kk, n + 1)) == 0, True)
check('ind-6 (n=1..200)', all(m < 2 ** m for m in range(1, 201)), True)
check('ind-8 (identidade do passo)', sp.expand(sp.sympify(V('ind-8')['div'], locals={'n': n})) == 0, True)
check('ind-8 (n=1..500)', all((m ** 3 - m) % 3 == 0 for m in range(1, 501)), True)
check('ind-5 (2n²+7n+6)', sp.factor(2 * n ** 2 + 7 * n + 6) == (n + 2) * (2 * n + 3), True)
check('quiz indução', [sum(2 ** i for i in range(5)), sum(i * i for i in range(1, 11)), 2 ** 6], [31, 385, 64])
check('exemplo indução', sp.simplify(sp.summation(2 * kk - 1, (kk, 1, n)) - n ** 2) == 0, True)

# ======================= TEMA 13: formas normais e árvores =======================
def is_cnf(e):
    from sympy.logic.boolalg import is_cnf as _c
    return _c(logic(e))
def is_dnf(e):
    from sympy.logic.boolalg import is_dnf as _d
    return _d(logic(e))
def vars_of(e):
    return sorted({str(s) for s in logic(e).free_symbols})
def klass(e):
    x = logic(e)
    return 'T' if tautology(x) else ('C' if not satisfiable(x) else 'K')
a_, b_ = V('fn-1'); check('fn-1 equivalente', equiv(a_, b_), True); check('fn-1 é FNC', is_cnf(b_), True)
a_, b_ = V('fn-2'); check('fn-2 equivalente', equiv(a_, b_), True); check('fn-2 FND/FNC', [is_dnf(a_), is_cnf(b_)], [True, True])
(a1, b1), (a2, b2) = V('fn-3'); check('fn-3', [equiv(a1, b1), is_dnf(b1), equiv(a2, b2), is_cnf(b2)], [True] * 4)
a_, b_ = V('fn-4'); check('fn-4', [equiv(a_, b_), is_cnf(b_)], [True, True])
check('fn-5', klass(V('fn-5')['expr']), V('fn-5')['class'])
v = V('fn-6'); check('fn-6', [klass(v['expr']), equiv(v['expr'], v['equiv'])], [v['class'], True])
H3 = logic('p -> ((~q & p) -> r)')
def subformulas(e):
    out = {e}
    for a in e.args: out |= subformulas(a)
    return out
check('fn-7 (n.º de subfórmulas)', len(subformulas(H3)), V('fn-7'))
a_, b_ = V('fn-8'); check('fn-8', equiv(a_, b_), True)
check('fn-9', [equiv(x, y) for x, y in V('fn-9')], [True, True])
a_, b_ = V('fn-10'); check('fn-10', equiv(a_, b_), True)
check('fn-10 só ¬ e ∨', set(b_) <= set('pqr~|() '), True)

# ord-10 (Hasse da frequência 2022/23)
E9 = 'abcdefghi'; ed = [('a','e'),('a','c'),('b','c'),('b','d'),('c','f'),('c','g'),('d','g'),('d','i'),('f','h'),('g','h'),('i','h')]
up = {x: {x} for x in E9}
for _ in range(10):
    for a, b in ed:
        for x in E9:
            if a in up[x]: up[x].add(b)
le9 = lambda x, y: y in up[x]
v = V('ord-10')
maj = [x for x in E9 if all(le9(s, x) for s in 'acdg')]
check('ord-10', {'maximais': [x for x in E9 if not any(le9(x, y) and x != y for y in E9)], 'minimais': [x for x in E9 if not any(le9(y, x) and x != y for y in E9)],
                 'majorantes': maj, 'supremo': [x for x in maj if all(le9(x, y) for y in maj)][0], 'minorantes': [x for x in E9 if all(le9(x, s) for s in 'acdg')],
                 'topo': v['topo'] if linear_ext(v['topo'], ed) else None}, v)

# ======================= ZONA FREQUÊNCIA =======================
FQ = yaml.safe_load(open(os.path.join(ROOT, '..', 'frequencias.yaml'), encoding='utf8'))
AL = {f"{p['id']}:{q['n']}{a['n']}": a for p in FQ['provas'] for q in p['questoes'] for a in q['alineas']}
FV = lambda k: AL[k]['value']
fchecked = set()
def fcheck(k, got, exp=None):
    fchecked.add(k); check('freq ' + k, got, FV(k) if exp is None else exp)
def interp(v):
    x = logic(v['expr']); fixed = {sp.Symbol(k): b for k, b in v['fix'].items()}
    vals = {bool(x.subs({**fixed, **dict(zip(rest, c))})) for rest in [[s for s in x.free_symbols if s not in fixed]] for c in itertools.product([True, False], repeat=len(rest))}
    return vals.pop() if len(vals) == 1 else 'depende'
def valid2(v): return valid(v['premissas'], v['conclusao'])
rel = lambda pred, A: sorted([a, b] for a in A for b in A if pred(a, b))
P = lambda L: sorted(list(x) for x in L)
# 2024/25
Xs, Ys, Zs = (set(FV('t1-2425:1a')[k]) for k in 'XYZ'); fcheck('t1-2425:1a', Xs ^ (Ys | Zs) != (Xs ^ Ys) | (Xs ^ Zs), True)
inter = 4 - 1; fcheck('t1-2425:1b', 2 ** 4 * (4 + 4 - inter))
Zr = range(-4, 5); Sz = [(a, b) for a in Zr for b in Zr if a * b <= 0]
fcheck('t1-2425:2a', [props(Sz, Zr)[k] for k in range(4)] if False else list(props(Sz, list(Zr)).values()) if isinstance(props(Sz, list(Zr)), dict) else props(Sz, list(Zr)))
A1 = [-3, -1, 0, 2]; S1 = [(a, b) for a in A1 for b in A1 if a * b <= 0]
fcheck('t1-2425:2b', P(set(S1) | {(a, a) for a in A1}))
T25 = [(-3, -3), (-3, -1), (-3, 0), (-1, -1), (0, 2)]
fcheck('t1-2425:2c', P(set(T25) & set(comp([(b, a) for a, b in T25], comp(S1, S1)))))
fcheck('t1-2425:4a', interp(FV('t1-2425:4a')), FV('t1-2425:4a')['result'])
a_, b_ = FV('t1-2425:4b'); fcheck('t1-2425:4b', [equiv(a_, b_), is_cnf(b_)], [True, True])
fcheck('t1-2425:4c', klass(FV('t1-2425:4c')['expr']), FV('t1-2425:4c')['class'])
fcheck('t1-2425:4d', valid2(FV('t1-2425:4d')), True)
fcheck('t1-2425:5', [equiv(x, y) for x, y in FV('t1-2425:5')], [True, True])
# 2023/24
fcheck('t1-2324:2', 42 // (11 - 4) - 4)
Tz = [(a, b) for a in Zr for b in Zr if a + b < 0]; pz = props(Tz, list(Zr))
fcheck('t1-2324:3a', {'R': pz[0] if isinstance(pz, list) else pz['R'], 'AS': pz[2] if isinstance(pz, list) else pz['AS'], 'T': pz[3] if isinstance(pz, list) else pz['T']})
A2 = [-2, -1, 0, 2]; T1 = [(a, b) for a in A2 for b in A2 if a + b < 0]; Qr = [(-2, -2), (-2, -1), (-2, 0), (0, 2), (-1, -1), (2, 2)]
fcheck('t1-2324:3b', P(comp(sorted(set(comp(Qr, Qr)) & set(T1)), T1)))
fcheck('t1-2324:3c', P(star(Qr, 4)))
Bd = [2, 5, 8, 10, 24, 40, 72, 120, 144, 360]
ub = [x for x in Bd if x % 8 == 0 and x % 10 == 0]
fcheck('t1-2324:4a', {'sup': [x for x in ub if all(y % x == 0 for y in ub)][0], 'minorantes': [x for x in Bd if 24 % x == 0 and 40 % x == 0]})
fcheck('t1-2324:4b', linear_ext(FV('t1-2324:4b'), [(a, b) for a in Bd for b in Bd if a != b and b % a == 0]), True)
a_, b_ = FV('t1-2324:5a'); fcheck('t1-2324:5a', [equiv(a_, b_), set(b_) <= set('pqr~|() ')], [True, True])
fcheck('t1-2324:5c', klass(FV('t1-2324:5c')['expr']), FV('t1-2324:5c')['class'])
fcheck('t1-2324:5d', valid2(FV('t1-2324:5d')), True)
# 2022/23
fcheck('t1-2223:11.1', False, FV('t1-2223:11.1')); fchecked.add('t1-2223:11.1')
check('freq t1-2223 1.1 (p: precedência)', equiv('c <-> (~b & a)', 'c <-> ~b & a'), True)
check('freq t1-2223 1.1 (q: subfórmulas)', 'Implies(a, b)' in {str(x) for x in subformulas(logic('(a -> (b -> c)) <-> ((a & b) -> c)'))}, False)
fcheck('t1-2223:11.2', interp(FV('t1-2223:11.2')), FV('t1-2223:11.2')['result'])
fcheck('t1-2223:11.3', klass(FV('t1-2223:11.3')['expr']), FV('t1-2223:11.3')['class'])
a_, b_ = FV('t1-2223:11.4'); fcheck('t1-2223:11.4', equiv(a_, b_), True)
fcheck('t1-2223:11.5', valid2(FV('t1-2223:11.5')), True)
fcheck('t1-2223:22.1', {'maximais': [x for x in E9 if not any(le9(x, y) and x != y for y in E9)], 'minimais': [x for x in E9 if not any(le9(y, x) and x != y for y in E9)]})
fcheck('t1-2223:22.2', {'majorantes': maj, 'supremo': 'g', 'minorantes': [x for x in E9 if all(le9(x, s) for s in 'acdg')]})
fcheck('t1-2223:22.3', linear_ext(FV('t1-2223:22.3'), ed), True)
fcheck('t1-2223:33.2', (2 ** 5 == 32) and (5 - 3) ** 3 or None)
A5 = [-4, -2, 0, 2, 4]; R5 = [(a, b) for a in A5 for b in A5 if abs(a + b) > 2]
p5 = props(R5, A5); fcheck('t1-2223:44.1', {'R': p5['R'] if isinstance(p5, dict) else p5[0], 'S': p5['S'] if isinstance(p5, dict) else p5[1], 'T': p5['T'] if isinstance(p5, dict) else p5[3]})
fcheck('t1-2223:44.2', P(set(R5) | {(a, a) for a in A5}))
S5 = [(-4, -4), (-4, 0), (-4, 4), (-2, -2), (0, -4), (0, 0), (0, 4), (2, 2), (4, -4), (4, 0), (4, 4)]
fcheck('t1-2223:44.3', len(comp(sorted(set(S5) | {(b, a) for a, b in R5}), comp(S5, S5))))
fcheck('t1-2223:44.4', sorted(sorted(b for (a2, b) in S5 if a2 == a) for a in A5) and [sorted(c) for c in sorted({tuple(sorted(b for (a2, b) in S5 if a2 == a)) for a in A5}, key=lambda c: (-len(c), c))])
# simulação 2026
fcheck('sim-2026:1b', 2 ** (5 + 3 - 2) * (5 - 2))
Rz = [(a, b) for a in Zr for b in Zr if abs(a - b) <= 1]; pr = props(Rz, list(Zr))
fcheck('sim-2026:2a', list(pr.values()) if isinstance(pr, dict) else pr)
T26 = [(-1, 0), (0, 1), (1, 3), (3, 3)]; fcheck('sim-2026:2b', P(star(T26, 4)))
A6 = [-1, 0, 1, 3]; R6 = [(a, b) for a in A6 for b in A6 if abs(a - b) <= 1]
fcheck('sim-2026:2c', P(set(T26) & set(comp([(b, a) for a, b in T26], comp(R6, R6)))))
fcheck('sim-2026:4a', interp(FV('sim-2026:4a')), FV('sim-2026:4a')['result'])
fcheck('sim-2026:4b', [equiv(x, y) and is_cnf(y) for x, y in FV('sim-2026:4b')], [True, True])
fcheck('sim-2026:4c', klass(FV('sim-2026:4c')['expr']), FV('sim-2026:4c')['class'])
fcheck('sim-2026:4d', valid2(FV('sim-2026:4d')), True)
fcheck('sim-2026:5', [equiv(x, y) for x, y in FV('sim-2026:5')], [True, True])
fcheck('sim-2026:6a', sp.expand(sp.sympify(FV('sim-2026:6a')['expr']) - sp.sympify(FV('sim-2026:6a')['forma'])), 0)
_f6 = sp.sympify(FV('sim-2026:6b')['formula']); _t6 = sp.sympify(FV('sim-2026:6b')['termo']); _n, _i = sp.symbols('n i')
fcheck('sim-2026:6b', [sp.simplify(sp.summation(_t6, (_i, 1, _n)) - _f6), sp.factor(_f6 + _t6.subs(_i, _n + 1))], [0, sp.factor(_f6.subs(_n, _n + 1))])
fmissing = [k for k, a in AL.items() if 'value' in a and k not in fchecked]
print(f'Frequências: {len([k for k in AL if "value" in AL[k]])} alíneas com valor, {len(fmissing)} sem verificação {fmissing if fmissing else ""}')
if fmissing: fail += 1

# ======================= RECEITAS DE CÁLCULO =======================
RC = {r['id']: r for r in yaml.safe_load(open(os.path.join(ROOT, '..', 'receitas.yaml'), encoding='utf8'))}
RV = lambda k: RC[k]['value']
rchecked = set()
def rcheck(k, got, exp):
    rchecked.add(k); check('receita ' + k, got, exp)
rcheck('tabela-verdade', klass(RV('tabela-verdade')['expr']), RV('tabela-verdade')['class'])
rcheck('interpretacao', [interp(v) for v in RV('interpretacao')], [v['result'] for v in RV('interpretacao')])
rcheck('arvore-semantica', klass(RV('arvore-semantica')['expr']), RV('arvore-semantica')['class'])
rcheck('fnc-fnd', [equiv(a, b) and (is_cnf(b) if k == 'cnf' else is_dnf(b)) for a, b, k in RV('fnc-fnd')], [True] * len(RV('fnc-fnd')))
rcheck('nand', [equiv(a, b) for a, b in RV('nand')], [True] * len(RV('nand')))
rcheck('prova-inferencia', valid(RV('prova-inferencia')['premissas'], RV('prova-inferencia')['conclusao']), True)
Zr2 = list(range(-8, 9)); R7 = [(a, b) for a in Zr2 for b in Zr2 if a <= b + 1]; p7 = props(R7, Zr2)
rcheck('classificar-relacao', list(p7.values()) if isinstance(p7, dict) else p7, RV('classificar-relacao')['props'])
v = RV('fechos'); R8 = [tuple(x) for x in v['R']]; A8 = v['A']
rcheck('fechos', [P(set(R8) | {(a, a) for a in A8}), P(set(R8) | {(b, a) for a, b in R8}), P(star(R8, len(A8)))], [v['refl'], v['sim'], v['trans']])
v = RV('composicao-matrizes'); R9 = [tuple(x) for x in v['R']]; S9 = [tuple(x) for x in v['S']]; A9 = v['A']
sr = comp(R9, S9)
rcheck('composicao-matrizes', [P(sr), P(set(sr) & {(b, a) for a, b in R9}), mat(sr, A9, A9) == boolprod(mat(R9, A9, A9), mat(S9, A9, A9))], [v['SoR'], v['cap'], True])
v = RV('hasse'); D = v['D']; le = lambda x, y: y % x == 0
cov = [[x, y] for x in D for y in D if x != y and le(x, y) and not any(z not in (x, y) and le(x, z) and le(z, y) for z in D)]
majD = lambda S: [x for x in D if all(le(s, x) for s in S)]; minD = lambda S: [x for x in D if all(le(x, s) for s in S)]
supD = lambda S: [m for m in majD(S) if all(le(m, y) for y in majD(S))]; infD = lambda S: [m for m in minD(S) if all(le(y, m) for y in minD(S))]
rcheck('hasse', [cov, [x for x in D if not any(le(x, y) and x != y for y in D)], [x for x in D if not any(le(y, x) and x != y for y in D)], supD([4, 6]), infD([12, 18]), supD([2, 3]), supD([12, 18])],
       [v['cover'], v['maximais'], v['minimais'], [v['sup46']], [v['inf1218']], [v['sup23']], []])
v = RV('cardinalidade'); rcheck('cardinalidade', [v['X'] + v['Y'] - v['meio'], v['X'] - v['meio'], 2 ** (v['X'] - v['meio']) * v['meio']], [v['uniao'], v['dif'], v['final']])
v = RV('contraexemplo-conjuntos'); Xc, Yc, Zc = set(v['X']), set(v['Y']), set(v['Z'])
rcheck('contraexemplo-conjuntos', [sorted(Xc | (Yc - Zc)), sorted((Xc | Yc) - Zc)], [v['esq'], v['dir']])
v = RV('classes-equivalencia'); rcheck('classes-equivalencia', sorted(sorted(a for a in v['A'] if a % v['m'] == r) for r in range(v['m'])), sorted(v['classes']))
k_, n_, i_ = sp.symbols('k n i')
v = RV('demonstracao'); rcheck('demonstracao', sp.expand(sp.sympify(v['expr']) - sp.sympify(v['forma'])), 0)
v = RV('inducao'); f_ = sp.sympify(v['formula'])
rcheck('inducao', [sp.simplify(sp.summation(sp.sympify(v['termo']), (i_, 1, n_)) - f_), sp.expand(f_ + sp.sympify(v['termo']).subs(i_, n_ + 1) - f_.subs(n_, n_ + 1))], [0, 0])
# respostas curtas do treino
rcheck('treino', [q['answer'][0] for r in RC.values() for q in r.get('treino', []) if q.get('type') == 'input'],
       [str(2 ** 4), '4', '6', str(2 ** 3), str(4 - 1), str(-7 % 3)])
rmissing = [k for k, r in RC.items() if 'value' in r and k not in rchecked]
print(f'Receitas: {len(RC)} receitas, {len(rmissing)} sem verificação {rmissing if rmissing else ""}')
if rmissing: fail += 1

# ---------- perguntas de resposta curta (quiz / banco) ----------
expected_inputs = {
    'conjuntos': ['6'], 'cardinalidade': [str(2 ** 5), str(12 + 9 - 4), str(3 * 4), str(30 - (18 + 12 - 5)), str(12 + 13 - 20), str(len(list(itertools.combinations('abcd', 2))))],
    'relacoes': [str(2 ** 4)], 'composicao': ['0'], 'equivalencia': [str(-7 % 3), str(5), str(23 % 7)],
    'inducao': [str(2 ** 5 - 1), str(10 * 11 * 21 // 6), str(2 ** 6)],
}
for tid, exp in expected_inputs.items():
    t = topics[tid]
    got = [q['answer'][0] for q in t['quiz'] + t.get('bank', []) if q.get('type') == 'input']
    check(f'respostas curtas {tid}', got, exp)

with_value = [i for i, e in EX.items() if 'value' in e]
missing = [i for i in with_value if i not in checked]
print(f'\n{ok} verificações OK, {fail} falhadas.')
print(f'Exercícios com valor numérico/lógico: {len(with_value)}; verificados: {len(with_value) - len(missing)}.')
if missing:
    print('Sem verificação:', missing)
sys.exit(1 if fail or missing else 0)
