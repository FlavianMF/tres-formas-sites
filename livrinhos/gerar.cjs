// Monta publico/ a partir de desenhos.json: página, imagens e livrinhos com o QR code. Uso: node gerar.cjs [--rapido]
// --rapido refaz só o index.html (vídeo publicado, texto trocado). O resto lê os desenhos do repositório
// tres-formas, clonado ao lado deste (ou em TRES_FORMAS), e precisa do playwright, do pdftoppm e do python3 com segno.
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),{promisify}=require('util'),exec=promisify(require('child_process').execFile);
const R=process.env.TRES_FORMAS||path.join(__dirname,'../../tres-formas'),P=path.join(__dirname,'publico'),dados=JSON.parse(fs.readFileSync(path.join(__dirname,'desenhos.json'),'utf8')),L=dados.desenhos;
const NOMES=['Capa para pôr o nome','Passar o lápis no pontilhado','Desenhar em 6 etapas','Pintar o desenho','Uma cena para pintar'];
const tipo={'.html':'text/html','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2'};
async function imagem(b,d){                                     // o desenho pronto do primeiro quadro, sem legenda
 const raiz=path.join(R,'composicoes',d.composicao),s=http.createServer((q,r)=>fs.readFile(path.join(raiz,path.normalize(q.url.split('?')[0])),(e,x)=>{r.writeHead(e?404:200,{'content-type':tipo[path.extname(q.url)]||'text/plain'});r.end(x)}));await new Promise(k=>s.listen(0,k));
 const p=await b.newPage({viewport:{width:1080,height:1920},deviceScaleFactor:.5});await p.goto(`http://localhost:${s.address().port}/index.html`);await p.evaluate(()=>Promise.all([document.fonts.ready,window.__hf.buildReady.cena]));
 await p.evaluate(()=>{window.__timelines.main.time(0);document.getElementById('legenda').style.display='none'});await p.screenshot({path:path.join(P,'img',d.id+'.jpg'),type:'jpeg',quality:86,clip:{x:60,y:440,width:960,height:960}});await p.close();s.close();
}
(async()=>{
 if(!process.argv.includes('--rapido')){
  for(const d of ['img','livrinhos'])fs.mkdirSync(path.join(P,d),{recursive:true});
  const b=await chromium.launch();
  await Promise.all(L.flatMap(d=>[imagem(b,d),exec('node',[path.join(R,'skills/produzir-video/scripts/livrinho.cjs'),path.join(R,'composicoes',d.composicao),path.join(P,'livrinhos',d.id+'.pdf'),'--qr',`${dados.endereco}/v/${d.id}`])]));await b.close();
  await exec('pdftoppm',['-r','44','-png',path.join(P,'livrinhos/gato.pdf'),path.join(P,'img/pagina')]);
  await exec('ffmpeg',['-v','error','-y','-i',path.join(R,'marca/foto-de-perfil.png'),'-vf','scale=132:-1',path.join(P,'img/marca.jpg')]);
  fs.copyFileSync(path.join(R,'composicoes/gato-tres-circulos/assets/baloo2.woff2'),path.join(P,'baloo2.woff2'));
 }
 const grade=L.map((d,i)=>`    <article>
      <img src="img/${d.id}.jpg" alt="" width="480" height="480"${i>1?' loading="lazy"':''}>
      <h2 class="nome">${d.nome}</h2>
      <p>${d.formas}</p>
      <a class="baixar" href="livrinhos/${d.id}.pdf" data-livrinho="${d.id}" aria-label="Baixar o livrinho: ${d.nome}">Baixar</a>${d.video?`
      <a class="video" href="${d.video}" aria-label="Ver o vídeo: ${d.nome}">Ver o vídeo</a>`:''}
    </article>`).join('\n');
 const paginas=NOMES.map((n,i)=>`    <figure><img src="img/pagina-${i+1}.png" alt="" width="364" height="515" loading="lazy"><figcaption>${n}</figcaption></figure>`).join('\n');
 let h=fs.readFileSync(path.join(__dirname,'modelo.html'),'utf8');for(const [k,v] of Object.entries({GRADE:grade,PAGINAS:paginas,ENDERECO:dados.endereco,CONTATO:dados.contato}))h=h.replaceAll(`{{${k}}}`,v);
 fs.writeFileSync(path.join(P,'index.html'),h);console.log(`${L.length} livrinhos em ${dados.endereco}${dados.enderecoConfirmado?'':'  (endereço ainda não confirmado: não publicar)'}`);
})().catch(e=>{console.error(e.stderr||e);process.exit(1)});
