const {test} = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
test('usa o mesmo ícone colorido do favicon na extensão',()=>{
 const m=JSON.parse(fs.readFileSync('manifest.json','utf8'));
 assert.deepEqual(m.icons,m.action.default_icon);
 for(const [size,path] of Object.entries(m.icons)){
  assert.ok(fs.existsSync(path),`ícone ${size} ausente`);
  const png=fs.readFileSync(path); assert.equal(png.subarray(1,4).toString(),'PNG');
  assert.equal(png.readUInt32BE(16),Number(size)); assert.equal(png.readUInt32BE(20),Number(size));
 }
});
function harness(fetch) {
  const nodes = {};
  const node = () => ({value:'', textContent:'', hidden:false, disabled:false, children:[], handlers:{}, addEventListener(k,f){this.handlers[k]=f}, replaceChildren(){this.children=[]}, append(n){this.children.push(n)}});
  const document = {getElementById(id){return nodes[id] ||= node()}, createElement(){return node()}};
  const chrome = {storage:{local:{set(){},get(_keys,cb){cb({})}}},tabs:{query(_q,cb){cb([{url:'https://www.youtube.com/watch?v=1',title:'Song - YouTube'}])}}};
  const ctx = vm.createContext({document,chrome,fetch,URLSearchParams,encodeURIComponent});
  vm.runInContext(fs.readFileSync('popup.js','utf8'),ctx);
  for (const id of ['lyrics','translated','status','results']) document.getElementById(id);
  nodes.source.value='en'; nodes.target.value='pt'; nodes.provider.value='mymemory';
  return {nodes,ctx};
}
test('busca e seleciona letra sem interpretar HTML', async()=>{
  const {nodes}=harness(async()=>({ok:true,json:async()=>[{trackName:'<b>Song</b>',artistName:'Artist',plainLyrics:'Verse'}]}));
  assert.equal(nodes.query.value,'Song'); await nodes.search.handlers.click(); assert.equal(nodes.results.children.length,1); assert.equal(nodes.results.children[0].textContent,'<b>Song</b> — Artist'); nodes.results.children[0].handlers.click(); assert.equal(nodes.lyrics.value,'Verse');
});
test('traduz em blocos respeitando limite e informa falhas',async()=>{
  const requests=[]; const {nodes,ctx}=harness(async url=>{requests.push(new URL(url)); return {ok:true,json:async()=>({responseStatus:200,responseData:{translatedText:'ok'}})}});
  const input='Olá mundo '.repeat(100); const pieces=vm.runInContext('chunks',ctx)(input); assert.equal(pieces.join(''),input); assert.ok(pieces.every(p=>Buffer.byteLength(p)<=450)); nodes.lyrics.value=input; await nodes.translate.handlers.click(); assert.ok(requests.length>1); assert.match(nodes.status.textContent,/concluída/);
  const fail=harness(async()=>{throw new Error('rede')}); fail.nodes.lyrics.value='Hello'; await fail.nodes.translate.handlers.click(); assert.match(fail.nodes.status.textContent,/rede/); assert.equal(fail.nodes.translate.disabled,false);
});
