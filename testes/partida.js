// Joga uma partida por programa. hab: habilidade do piloto; estilo: 'herb', 'oni' ou 'carn'.
import { carrega } from './carrega.js';
export const N = carrega();
export const CORPOS = [{ asp: 24, olhos: 0, base: 0 }, { asp: 88, olhos: 1, base: 1 }, { asp: 200, olhos: 2, base: 2 }];
export function joga(semente, { hab = .6, estilo = 'oni', ate = 2400, tipo = 'piloto', monta = 'gosto', cada, ...op } = {}) {
  const J = N.novoJogo(semente, { corpo: CORPOS[semente % 3], ...op }), r = N.sorteio(semente + 99); let cmd = { ang: 0, forca: 0 }, u = 0, giro = 0;
  const m = J.med = { nivelEm: [], novo: 0, maiorNovo: 0, partes: 0, raras: 0, clima: 0, familias: [0, 0, 0, 0] }, novidade = () => { m.maiorNovo = Math.max(m.maiorNovo, J.t - m.novo); m.novo = J.t; if (monta !== 'nada') N.montaSozinho(J, monta === 'acaso'); };
  while (J.t < ate && J.estado !== 'subiu') {
    u -= 1 / 60; if (u <= 0) { u = .05 + .25 * (1 - hab); if (tipo === 'parado') cmd = { ang: 0, forca: 0 }; else if (tipo === 'tonto') { if (r() < .15) giro = r() * 6.28; cmd = { ang: giro, forca: 1 }; } else cmd = N.piloto(J, hab, estilo); }
    N.passo(J, 1 / 60, cmd); cmd.correr = cmd.atacar = cmd.defender = false;
    for (const e of J.ev) {
      if (e.k === 'peca') { m.partes++; m.familias[N.PECAS[e.tipo].d]++; if (e.rara) m.raras++; novidade(); }
      if (e.k === 'cresceu' || e.k === 'pronto') { m.nivelEm[J.nivel] = J.t; novidade(); }
      if (e.k === 'clima') m.clima++;
    }
    J.ev.length = 0; const e = J.eu;
    if (!Number.isFinite(e.x + e.y + e.ang + e.hp + J.S + J.prog) || J.bichos.length > 60 || J.comida.length > 500) throw new Error(`estado ruim na semente ${semente}, aos ${J.t.toFixed(1)} s`);
    if (cada) cada(J);
  }
  return J;
}
