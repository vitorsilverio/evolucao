// ===== Apoio: Pix e GitHub Sponsors, com o mesmo código do Elementos. Sem tela. =====
// Tudo o que identifica quem recebe mora aqui, e só aqui. Vazio, o botão some do jogo.
// A chave Pix tem de ser a aleatória: CPF, telefone e e-mail são dados pessoais, e chaveBoa() recusa os três.
// O código segue o Manual do BR Code, do Banco Central: campo = identificador, tamanho e valor, e no fim um CRC de tudo.
const APOIO={chave:'c005862d-c1e5-41f3-b484-2fcf5d35c4ec',nome:'Vítor Silvério Rodrigues',cidade:'BRASIL',sponsors:'https://github.com/sponsors/vitorsilverio',
  chaveBoa:c=>/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(c),
  get temPix(){return this.chaveBoa(this.chave)},get temSponsors(){return/^https:\/\/github\.com\/sponsors\/[\w-]+$/.test(this.sponsors)},get vale(){return this.temPix||this.temSponsors}};
function crc16(t){let c=65535;for(const l of t){c^=l.charCodeAt(0)<<8;for(let k=0;k<8;k++)c=(c&32768?c<<1^4129:c<<1)&65535}return c.toString(16).toUpperCase().padStart(4,'0')}
function codigoPix({chave,nome,cidade}){  // sem valor: quem paga escolhe
  const f=(id,v)=>id+String(v.length).padStart(2,'0')+v,liso=(v,n)=>v.normalize('NFD').replace(/[^ -~]/g,'').slice(0,n);
  const t=f('00','01')+f('26',f('00','br.gov.bcb.pix')+f('01',chave))+f('52','0000')+f('53','986')+f('58','BR')+f('59',liso(nome,25))+f('60',liso(cidade,15))+f('62',f('05','***'))+'6304';
  return t+crc16(t);
}

/* ───────── QR code (ISO 18004), do Elementos: um trecho em bytes e, se houver, um de algarismos ─────────
   Dois níveis de correção. O M aguenta mais estrago; o L leva quase o dobro no mesmo tamanho, e só entra quando o M não basta. */
const QR_EC=[0,10,16,26,18,24,16,18,22,22,26,30,22,22,24,24,28,28,26,26,26,26,28,28,28,28],QR_BL=[0,1,1,1,2,2,4,4,4,5,5,5,8,9,9,10,10,11,13,14,16,17,17,18,20,21];
const QR_ECL=[0,7,10,15,20,26,18,20,24,30,18,20,24,26,30,22,24,28,30,28,28,28,28,30,30,26,28,30,30],QR_BLL=[0,1,1,1,1,1,2,2,2,2,4,4,4,4,4,6,6,6,6,7,8,8,9,9,10,12,12,12,13];
const qrAlg=v=>v>26?14:v>9?12:10;            // bits que dizem quantos algarismos vêm
const EXP=new Uint8Array(512),LOG=new Uint8Array(256);for(let k=0,v=1;k<255;k++){EXP[k]=EXP[k+255]=v;LOG[v]=k;v=v<<1^(v>>7)*285}
const qrTotal=v=>{const a=v>1?(v/7|0)+2:0,l=v*4+17;return(l*l-192-31-2*(l-16)-(a?(a*a-3)*25-(a-2)*10:0)-(v>6?36:0))/8|0};
const qrDados=(v,L)=>qrTotal(v)-(L?QR_ECL[v]*QR_BLL[v]:QR_EC[v]*QR_BL[v]),qrCabe=(v,letras,alg,L)=>12+(v>9?16:8)+letras*8+qrAlg(v)+Math.ceil(alg*10/3)<=8*qrDados(v,L);
function qrcode(ini,alg,max=25,L=false){   // devolve {n, m} com m[y*n+x]=1 no escuro, ou null se não couber. L: correção menor
  let v=1;while(v<=max&&!qrCabe(v,ini.length,alg.length,L))v++;if(v>max)return null;
  const n=v*4+17,dados=qrDados(v,L),bits=[],p=(x,q)=>{for(let k=q-1;k>=0;k--)bits.push(x>>k&1)};
  p(4,4);p(ini.length,v>9?16:8);for(const c of ini)p(c.charCodeAt(0),8);
  if(alg){p(1,4);p(alg.length,qrAlg(v))}for(let k=0;k<alg.length;k+=3){const t=alg.slice(k,k+3);p(+t,[0,4,7,10][t.length])}
  for(let k=0;k<4&&bits.length<dados*8;k++)bits.push(0);while(bits.length%8)bits.push(0);
  const cw=[];for(let k=0;k<bits.length;k+=8)cw.push(parseInt(bits.slice(k,k+8).join(''),2));for(let k=0;cw.length<dados;k++)cw.push(k&1?17:236);
  // correção de erros: Reed-Solomon em cada bloco, e os blocos intercalados
  const ec=(L?QR_ECL:QR_EC)[v],nb=(L?QR_BLL:QR_BL)[v],curto=dados/nb|0,longos=dados%nb,g=[1];
  for(let k=0;k<ec;k++){g.push(0);for(let q=k+1;q>0;q--)g[q]^=g[q-1]&&EXP[LOG[g[q-1]]+k]}
  const D=[],E=[];for(let b=0,o=0;b<nb;b++){const t=curto+(b>=nb-longos),d=cw.slice(o,o+t),r=new Uint8Array(ec);o+=t;for(const x of d){const f=x^r[0];r.copyWithin(0,1);r[ec-1]=0;if(f)for(let q=0;q<ec;q++)r[q]^=EXP[LOG[g[q+1]]+LOG[f]]}D.push(d);E.push(r)}
  const fim=[];for(let k=0;k<=curto;k++)for(const d of D)if(k<d.length)fim.push(d[k]);for(let k=0;k<ec;k++)for(const e of E)fim.push(e[k]);
  // desenhos fixos; f marca o que a máscara não alcança
  const m=new Uint8Array(n*n),f=new Uint8Array(n*n),bota=(x,y,c)=>{if(x>=0&&x<n&&y>=0&&y<n){m[y*n+x]=c?1:0;f[y*n+x]=1}};
  for(let k=0;k<n;k++){bota(k,6,k%2===0);bota(6,k,k%2===0)}
  for(const[X,Z]of[[3,3],[n-4,3],[3,n-4]])for(let b=-4;b<=4;b++)for(let a=-4;a<=4;a++){const d=Math.max(Math.abs(a),Math.abs(b));bota(X+a,Z+b,d!==2&&d!==4)}
  if(v>1){const q=(v/7|0)+2,passo=v===32?26:Math.ceil((n-13)/(q*2-2))*2,l=[6];for(let k=0;k<q-1;k++)l.splice(1,0,n-7-k*passo);
    for(const X of l)for(const Z of l)if(!(X===6&&Z===6||X===6&&Z===n-7||X===n-7&&Z===6))for(let b=-2;b<=2;b++)for(let a=-2;a<=2;a++)bota(X+a,Z+b,Math.max(Math.abs(a),Math.abs(b))!==1)}
  if(v>6){let r=v;for(let k=0;k<12;k++)r=r<<1^(r>>11)*0x1f25;r|=v<<12;for(let k=0;k<18;k++){const a=n-11+k%3,b=k/3|0;bota(a,b,r>>k&1);bota(b,a,r>>k&1)}}
  const formato=(M,q)=>{if(L)q|=8;let r=q;for(let k=0;k<10;k++)r=r<<1^(r>>9)*0x537;r=(q<<10|r)^0x5412;const B=(x,y,k)=>{M[y*n+x]=r>>k&1;f[y*n+x]=1};
    for(let k=0;k<6;k++)B(8,k,k);B(8,7,6);B(8,8,7);B(7,8,8);for(let k=9;k<15;k++)B(14-k,8,k);
    for(let k=0;k<8;k++)B(n-1-k,8,k);for(let k=8;k<15;k++)B(8,n-15+k,k);M[(n-8)*n+8]=1;f[(n-8)*n+8]=1};
  formato(m,0);
  let i=0;for(let d=n-1;d>0;d-=2){if(d===6)d=5;for(let k=0;k<n;k++)for(let q=0;q<2;q++){const x=d-q,y=(d+1&2)===0?n-1-k:k;if(!f[y*n+x]){m[y*n+x]=i<fim.length*8?fim[i>>3]>>7-(i&7)&1:0;i++}}}
  const MASC=[(x,y)=>(x+y)%2,(x,y)=>y%2,x=>x%3,(x,y)=>(x+y)%3,(x,y)=>((x/3|0)+(y/2|0))%2,(x,y)=>x*y%2+x*y%3,(x,y)=>(x*y%2+x*y%3)%2,(x,y)=>((x+y)%2+x*y%3)%2];
  let melhor=null,nota=1e9;
  for(let q=0;q<8;q++){const M=m.slice();for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(!f[y*n+x]&&!MASC[q](x,y))M[y*n+x]^=1;formato(M,q);const s=feiura(M,n);if(s<nota){nota=s;melhor=M}}
  return{n,m:melhor,v,L};
}
function feiura(m,n){                     // a máscara boa é a que não cria manchas nem imita os cantos
  let s=0,e=0;for(const v of m)e+=v;
  for(let d=0;d<2;d++)for(let a=0;a<n;a++){let k=0,u=-1,h=0;for(let b=0;b<n;b++){const v=d?m[b*n+a]:m[a*n+b];if(v===u){k++;if(k===5)s+=3;else if(k>5)s++}else{u=v;k=1}h=(h<<1|v)&2047;if(b>9&&(h===0x5d0||h===0x05d))s+=40}}
  for(let y=1;y<n;y++)for(let x=1;x<n;x++){const v=m[y*n+x];if(v===m[y*n+x-1]&&v===m[y*n-n+x]&&v===m[y*n-n+x-1])s+=3}
  return s+10*Math.floor(Math.abs(e*20/n/n-10));
}
