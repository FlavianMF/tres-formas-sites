// Sobe a página localmente, com banco descartável, e confere contagem, downloads e QR codes. Uso: npm run teste
const {chromium,devices}=require('playwright'),{spawn,execFileSync}=require('child_process'),assert=require('assert'),fs=require('fs'),os=require('os'),path=require('path');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pagina-')),PORTA=8799,U=`http://localhost:${PORTA}`,amb={...process.env,WRANGLER_SEND_METRICS:'false',CI:'1'},wr=path.join(__dirname,'node_modules/.bin/wrangler');
const L=require('./desenhos.json').desenhos,espera=ms=>new Promise(r=>setTimeout(r,ms));
const linhas=()=>JSON.parse(execFileSync(wr,['d1','execute','contagem','--local','--persist-to',dir,'--json','--command','SELECT tipo, livrinho, rede, total FROM contagem ORDER BY 1,2,3'],{cwd:__dirname,env:amb,stdio:['ignore','pipe','ignore']}).toString())[0].results.map(r=>[r.tipo,r.livrinho,r.rede,r.total].join(' '));
(async()=>{
 execFileSync(wr,['d1','migrations','apply','contagem','--local','--persist-to',dir],{cwd:__dirname,env:amb,stdio:'ignore'});
 const s=spawn(wr,['dev','--port',PORTA,'--persist-to',dir],{cwd:__dirname,env:amb,detached:true}),log=[];s.stdout.on('data',d=>log.push(d));s.stderr.on('data',d=>log.push(d));let b;
 try{
  for(let i=0;;i++){try{if((await fetch(U)).ok)break}catch{}if(i>60)throw new Error('wrangler não subiu:\n'+log.join(''));await espera(500)}
  b=await chromium.launch();const c=await b.newContext(devices['iPhone 13']),p=await c.newPage(),erros=[],fora=[];p.on('console',m=>m.type()==='error'&&erros.push(m.text()));p.on('pageerror',e=>erros.push(e.message));p.on('request',r=>!r.url().startsWith(U)&&fora.push(r.url()));
  const abre=async q=>{const r=p.waitForResponse(x=>x.url()===U+'/conta');await p.goto(U+q);assert.equal((await r).status(),204)};
  const baixa=async id=>{const r=p.waitForResponse(x=>x.url()===U+'/conta'),d=p.waitForEvent('download');await p.click(`[data-livrinho=${id}]`);assert.equal((await r).status(),204);const f=await(await d).path();assert.equal(fs.readFileSync(f).subarray(0,5).toString(),'%PDF-')};
  await abre('/?de=instagram');await baixa('gato');await baixa('gato');await baixa('casa');
  if(process.env.FOTO)await p.screenshot({path:process.env.FOTO,fullPage:true});
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'página mais larga que a tela');
  await abre('/');await abre('/?de=qualquer');await abre('/?de=teste');
  assert.equal((await c.cookies()).length,0,'há cookie');assert.deepEqual(erros,[]);assert.deepEqual(fora,[],'pedido a outro site');
  const manda=(corpo,h={})=>fetch(U+'/conta',{method:'POST',body:corpo,headers:{origin:U,'user-agent':'Mozilla/5.0',...h}}).then(r=>r.status),ok='{"tipo":"visita"}';
  assert.equal(await manda(ok,{origin:'https://outro.test'}),403);assert.equal(await manda(ok,{'user-agent':'Googlebot/2.1'}),204);assert.equal(await manda('{"tipo":"download","livrinho":"x"}'),400);assert.equal(await manda('{"tipo":"outra"}'),400);assert.equal(await manda('null'),400);assert.equal(await manda('{'),400);assert.equal(await manda('x'.repeat(300)),400);assert.equal((await fetch(U+'/conta')).status,405);
  assert.deepEqual(linhas(),['download casa instagram 1','download gato instagram 2','visita  direto 2','visita  instagram 1','visita  teste 1']);
  for(const d of [...L,{id:'nao-existe'}]){const r=await fetch(`${U}/v/${d.id}`,{redirect:'manual'});assert.equal(r.status,302);assert.equal(r.headers.get('location'),d.video??'/')}
  // banco fora do ar: o livrinho baixa do mesmo jeito
  await p.route('**/conta',r=>r.abort());await p.goto(U);const d=p.waitForEvent('download');await p.click('[data-livrinho=peixe]');assert.ok(await(await d).path());
  // os QR codes impressos apontam para o endereço configurado
  const {endereco}=require('./desenhos.json');for(const {id} of L){execFileSync('pdftoppm',['-r','200','-f','1','-l','1','-singlefile','-png',path.join(__dirname,'publico/livrinhos',id+'.pdf'),path.join(dir,id)],{stdio:'ignore'});const lido=execFileSync('python3',['-c','import cv2,sys;print(cv2.QRCodeDetector().detectAndDecode(cv2.imread(sys.argv[1]))[0])',path.join(dir,id+'.png')]).toString().trim();assert.equal(lido,`${endereco}/v/${id}`)}
  console.log('tudo certo: página, downloads, contagem, recusas, QR codes');
 }finally{if(b)await b.close();try{process.kill(-s.pid)}catch{}fs.rmSync(dir,{recursive:true,force:true})}
})().catch(e=>{console.error('FALHOU',e.message);process.exitCode=1});
