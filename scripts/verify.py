"""Verificação independente (Python + sympy) das respostas com campo `value` nos temas,
e das contas das simulações novas.

Uso:  python3 scripts/verify.py        (precisa de: pip install sympy pyyaml)
"""
import glob, os, sys
import yaml
import sympy as sp

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'content', 'am')
x, y, z, u, v, t, s, lam = sp.symbols('x y z u v t s lambda', real=True)
NS = {'x': x, 'y': y, 'z': z, 'u': u, 'v': v, 't': t, 's': s, 'E': sp.E, 'pi': sp.pi, 'oo': sp.oo,
      'asin': sp.asin, 'acos': sp.acos, 'atan': sp.atan, 'acot': sp.acot, 'log': sp.log, 'exp': sp.exp, 'sqrt': sp.sqrt, 'cbrt': sp.cbrt}
S = lambda e: sp.sympify(e, locals=NS) if not isinstance(e, (int, float)) else sp.nsimplify(e)
ok = fail = 0


def check(name, cond, info=''):
    global ok, fail
    if cond:
        ok += 1
    else:
        fail += 1
        print(f'✗ {name} {info}')


def same(a, b, tol=1e-9):
    try:
        return abs(complex(sp.N(a - b, 30))) < tol
    except TypeError:
        return sp.simplify(a - b) == 0


def zero_fn(expr, pts):
    """expr ≡ 0 testado em vários pontos (mais robusto do que simplify)."""
    syms = sorted(expr.free_symbols, key=str)
    for p in pts:
        val = complex(sp.N(expr.subs(dict(zip(syms, p[:len(syms)])))))
        if abs(val) > 1e-8:
            return False
    return True


PTS = [(0.37, 0.61, 0.83), (1.3, 0.45, 0.7), (0.71, 1.9, 1.15), (2.2, 0.8, 0.33)]
VARS = (x, y, z)

for f in sorted(glob.glob(os.path.join(ROOT, 'temas', '*.yaml'))):
    T = yaml.safe_load(open(f, encoding='utf8'))
    for e in T['exercises']:
        val, eid = e.get('value'), e['id']
        if val is None:
            continue
        # derivadas: pares [f, f']
        if eid == 'ef-5':
            for a, b in val:
                check(eid, zero_fn(sp.diff(S(a), x) - S(b), [(0.3,), (0.7,), (-0.4,)]))
        # valores numéricos: pares [expressão, resultado]
        elif isinstance(val, list) and val and isinstance(val[0], list) and len(val[0]) == 2:
            for a, b in val:
                check(eid, same(S(a), S(b)), f'{a} ≠ {b}')
        # limites: [expressão, ponto, resultado]
        elif isinstance(val, list) and len(val) == 3 and isinstance(val[0], str):
            expr, pt, res = val
            d = '+' if pt.endswith('+') else '-' if pt.endswith('-') and pt != '-oo' else '+-'
            p = S(pt.rstrip('+')) if pt != '-oo' else -sp.oo
            L = sp.limit(S(expr), x, p, d) if d != '+-' or p in (sp.oo, -sp.oo) else sp.limit(S(expr), x, p)
            check(eid, sp.simplify(L - S(res)) == 0 if L.is_finite else L == S(res), f'limite {L} ≠ {res}')
        elif isinstance(val, dict):
            # função inversa / domínio / contradomínio
            if 'finv' in val:
                F, G = S(val['f']), S(val['finv'])
                lo, hi = (S(val['img'][0]), S(val['img'][1])) if 'img' in val else (None, None)
                samples = [lo + (hi - lo) * k / 7 for k in range(1, 7)] if lo is not None else [sp.Rational(-13, 10), sp.Rational(-11, 10), sp.Rational(-9, 10)]
                for w in samples:
                    check(eid + ' inversa', same(F.subs(x, G.subs(x, w)), w))
                if 'dom' in val and 'img' in val and val['dom'][1] != 'oo':
                    a, b = S(val['dom'][0]), S(val['dom'][1])
                    ends = sorted([sp.N(F.subs(x, a)), sp.N(F.subs(x, b))])
                    check(eid + ' contradomínio', same(ends[0], lo) and same(ends[1], hi), f'{ends} vs {lo},{hi}')
                if 'zero' in val:
                    check(eid + ' zero', same(F.subs(x, S(val['zero'])), 0))
                if 'diff' in val:
                    a, b, r = map(S, val['diff'])
                    check(eid + ' diferença', same(F.subs(x, a) - F.subs(x, b), r))
            # derivadas de 1.ª e 2.ª ordem
            elif 'd1' in val:
                F = S(val['f'])
                check(eid, zero_fn(sp.diff(F, x) - S(val['d1']), [(0.4,), (1.7,), (-0.6,)]))
                if 'd2' in val:
                    check(eid, zero_fn(sp.diff(F, x, 2) - S(val['d2']), [(0.4,), (1.7,), (-0.6,)]))
            # reta tangente y = m x + b
            elif 'x0' in val:
                F = S(val['f'])
                m = sp.diff(F, x).subs(x, val['x0'])
                check(eid, same(m, S(val['m'])) and same(F.subs(x, val['x0']) - m * val['x0'], S(val['b'])))
            # derivação implícita
            elif 'F' in val:
                F = S(val['F'])
                yp = -sp.diff(F, x) / sp.diff(F, y)
                if 'P' in val:
                    X0, Y0 = val['P']
                    check(eid + ' ponto', same(F.subs({x: X0, y: Y0}), 0))
                    check(eid + ' declive', same(yp.subs({x: X0, y: Y0}), S(val['m'])))
                else:
                    check(eid, zero_fn(yp - S(val['yp']), [(0.3, 0.5), (1.1, -0.4)]))
            # derivadas parciais
            elif 'fxy' in val:
                F = S(val['f'])
                check(eid, zero_fn(sp.diff(F, x) - S(val['fx']), PTS) and zero_fn(sp.diff(F, y) - S(val['fy']), PTS) and zero_fn(sp.diff(F, x, y) - S(val['fxy']), PTS))
            elif 'sum' in val:
                F = S(val['f'])
                check(eid, zero_fn(sum(sp.diff(F, w) for w in VARS) - S(val['sum']), PTS))
            elif 'grad' in val or ('fx' in val and 'at' in val):
                F = S(val['f'])
                pt = dict(zip(VARS, map(S, val['at'])))
                if 'grad' in val:
                    for w, g in zip(VARS, val['grad']):
                        check(eid + f' f_{w}', same(sp.diff(F, w).subs(pt), S(g)))
                else:
                    check(eid, same(sp.diff(F, x).subs(pt), S(val['fx'])))
            # derivada direcional
            elif 'dv' in val:
                F = S(val['f'])
                pt = dict(zip(VARS, map(S, val['at'])))
                g = sp.Matrix([sp.diff(F, w).subs(pt) for w in VARS[:len(val['at'])]])
                vv = sp.Matrix(val['v'])
                check(eid, same(g.dot(vv) / vv.norm(), S(val['dv'])))
            # regra da cadeia (substituição direta)
            elif 'vars' in val:
                F = S(val['f']).subs({sp.Symbol(k, real=True): S(ex) for k, ex in val['vars'].items()}, simultaneous=True)
                at = {sp.Symbol(k, real=True): S(q) for k, q in val['at'].items()}
                check(eid, same(sp.diff(F, sp.Symbol(val['wrt'], real=True)).subs(at), S(val['res'])))
            # pontos críticos e classificação
            elif 'crit' in val:
                F = S(val['f'])
                H = sp.hessian(F, (x, y))
                for pt, kind in val['crit']:
                    p = {x: S(pt[0]), y: S(pt[1])}
                    check(eid + ' crítico', same(sp.diff(F, x).subs(p), 0) and same(sp.diff(F, y).subs(p), 0), str(pt))
                    Hp = H.subs(p)
                    d1, d2 = Hp[0, 0], Hp.det()
                    got = 'sela' if d2 < 0 else 'min' if d1 > 0 and d2 > 0 else 'max' if d1 < 0 and d2 > 0 else '?'
                    check(eid + ' classificação', got == kind, f'{pt}: {got} ≠ {kind}')

# ---------------- simulações novas ----------------
fs = sp.pi / 3 - 2 * sp.acos(1 - 2 * x)
check('sim-a1 1a', same(fs.subs(x, 0), sp.pi / 3) and same(fs.subs(x, 1), -5 * sp.pi / 3))
check('sim-a1 1a inv', all(same(fs.subs(x, (1 - sp.cos(sp.pi / 6 - w / 2)) / 2), w) for w in [-1, 0, sp.Rational(1, 2)]))
check('sim-a1 1b', same(fs.subs(x, (2 - sp.sqrt(3)) / 4), 0))
Fi = sp.log(y) + x**2 * y - 4
check('sim-a1 2', same((-sp.diff(Fi, x) / sp.diff(Fi, y)).subs({x: 2, y: 1}), sp.Rational(-4, 5)))
check('sim-a1 3', sp.limit((1 + sp.sin(2 * x))**(1 / x), x, 0, '+') == sp.exp(2))
f7 = x**2 * y + sp.exp(y * z) - z
g7 = [sp.diff(f7, w).subs({x: 1, y: 0, z: 2}) for w in VARS]
check('sim-a1 7ab', g7 == [0, 3, -1] and same(sp.Matrix(g7).dot(sp.Matrix([2, -1, 2])) / 3, sp.Rational(-5, 3)))
check('sim-a1 7c', same(sp.diff(f7.subs({x: u + v**2, y: u * v, z: 2 * u + v}, simultaneous=True), v).subs({u: 1, v: 0}), 2))
f8 = x**3 - 3 * x + y**2 - 2 * y
check('sim-a1 8', same(f8.subs({x: 1, y: 1}), -3))
fa = 2 * sp.atan(3 * x - 1) + sp.pi / 2
check('sim-a2 1b', same(fa.subs(x, 0) - fa.subs(x, sp.Rational(1, 3)), -sp.pi / 2))
check('sim-a2 1a inv', all(same(fa.subs(x, (1 + sp.tan(w / 2 - sp.pi / 4)) / 3), w) for w in [-1, 0, 2]))
check('sim-a2 2', sp.limit((sp.exp(x) - 1 - x) / (x * sp.sin(x)), x, 0) == sp.Rational(1, 2))
Fj = y * sp.exp(x) + x**2 * y**3 - 2
check('sim-a2 4', same((-sp.diff(Fj, x) / sp.diff(Fj, y)).subs({x: 0, y: 2}), -2))
fb = x**2 * sp.log(y) + y * sp.exp(x - 1)
gb = [sp.diff(fb, w).subs({x: 1, y: 1}) for w in (x, y)]
check('sim-a2 7ab', gb == [1, 2] and same(sp.Matrix(gb).dot(sp.Matrix([3, 4])) / 5, sp.Rational(11, 5)))
check('sim-a2 7c', same(sp.diff(fb.subs({x: u * v, y: u**2 + v - 1}, simultaneous=True), u).subs({u: 1, v: 1}), 5))

print(f'{ok} verificações OK, {fail} falhadas.')
sys.exit(1 if fail else 0)
