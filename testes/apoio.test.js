// Apoio: o código Pix segue o Manual do BR Code, o QR code se lê de volta, e só a chave aleatória é aceita
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { carrega } from './carrega.js';
import { leQR } from './qr.js';
const N = carrega(), a = N.APOIO;
// lê o código como um banco leria: identificador, tamanho e valor, sem usar nada do jogo
function campos(t) { const r = {}; for (let k = 0; k < t.length;) { const id = t.slice(k, k + 2), n = +t.slice(k + 2, k + 4); assert.match(t.slice(k, k + 4), /^\d{4}$/); assert.ok(k + 4 + n <= t.length); r[id] = t.slice(k + 4, k + 4 + n); k += 4 + n; } return r; }

test('o código sai igual ao exemplo do Banco Central, com o mesmo CRC', () => {
  assert.equal(N.codigoPix({ chave: '123e4567-e12b-12d1-a456-426655440000', nome: 'Fulano de Tal', cidade: 'BRASILIA' }), '00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400005204000053039865802BR5913Fulano de Tal6008BRASILIA62070503***63041D3D');
});
test('o código do jogo é, byte a byte, o mesmo que já está no ar no Elementos', () => {
  const t = N.codigoPix(a); assert.match(t, /^[ -~]+$/); assert.equal(createHash('sha256').update(t).digest('hex'), 'b1eb0ba9cb1ff533cfbc6c6d10c95ccfee21d8c9c670a2f5cf9d43c9cf96d9f0');
});
test('o QR code se lê de volta, com a chave certa, sem valor fixo e com o nome sem acento', () => {
  const t = N.codigoPix(a), q = N.qrcode(t, ''), lido = leQR(q.m, q.n); assert.equal(lido.texto, t); assert.equal(lido.erros, 0);
  const c = campos(lido.texto), conta = campos(c['26']); assert.equal(conta['01'], a.chave); assert.equal(conta['00'], 'br.gov.bcb.pix'); assert.equal(c['54'], undefined); assert.equal(c['59'], 'Vitor Silverio Rodrigues'); assert.equal(c['63'], N.crc16(t.slice(0, -4)));
});
test('CPF, telefone, e-mail e chave com erro de digitação não são aceitos', () => {
  for (const c of ['', '12345678909', '123.456.789-09', '12345678000195', '+5511999998888', 'alguem@exemplo.com', '123e4567-e12b-12d1-a456-42665544000', ' 123e4567-e12b-12d1-a456-426655440000']) assert.equal(a.chaveBoa(c), false, c);
  assert.ok(a.chaveBoa(a.chave));
});
test('o botão do jogo e o do repositório levam à mesma conta', () => {
  assert.match(readFileSync(new URL('../.github/FUNDING.yml', import.meta.url), 'utf8'), new RegExp(`^github: ${a.sponsors.split('/').at(-1)}$`, 'm'));
});
