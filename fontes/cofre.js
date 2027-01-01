// ===== Cofre: o único lugar que guarda e lê. Hoje usa o aparelho; para somar o Firebase, basta outro "lugar" com ler e por. =====
const Cofre = (() => {
  const VAGAS = 5, MORADORES = 40, CASA = 'evolucao.'; let memoria = {}, seguro = true;
  const lugar = { ler(k) { try { return localStorage.getItem(CASA + k); } catch { seguro = false; return memoria[k] ?? null; } }, por(k, v) { memoria[k] = v; try { v === null ? localStorage.removeItem(CASA + k) : localStorage.setItem(CASA + k, v); } catch { seguro = false; } } };
  const abre = k => { const s = lugar.ler(k); if (!s || s.length > 120000) return null; try { const d = JSON.parse(s); return d && typeof d === 'object' ? d : null; } catch { return null; } };
  try { const k = CASA + 'teste'; localStorage.setItem(k, '1'); localStorage.removeItem(k); } catch { seguro = false; }
  return {
    VAGAS, MORADORES, get seguro() { return seguro; },
    ler(i) { const d = abre('vaga' + i); return d && d.v === 2 ? d : null; },
    guarda(i, d) { lugar.por('vaga' + i, JSON.stringify(d)); lugar.por('ultima', String(i)); },
    apaga(i) { lugar.por('vaga' + i, null); },
    estragada(i) { return !!lugar.ler('vaga' + i) && !continua(this.ler(i), 1); },
    get ultima() { const i = +lugar.ler('ultima'); return Number.isInteger(i) && i >= 0 && i < VAGAS && continua(this.ler(i), 1) ? i : -1; },
    // quem chegou à superfície mora na lagoa: nome, corpo, jeito e história bastam para desenhar o bicho vivo e dar descendentes
    moradores() { const v = abre('moradores'); return Array.isArray(v) ? v.map(leMorador).filter(Boolean).slice(0, MORADORES) : []; },
    novoMorador(m) { const v = this.moradores(); if (v.length >= MORADORES) return false; v.push(m); lugar.por('moradores', JSON.stringify(v)); return true; },
    mudaMorador(id, f) { const v = this.moradores(), m = v.find(q => q.id === id); if (!m) return; f(m); lugar.por('moradores', JSON.stringify(v)); }
  };
})();
