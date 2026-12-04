// Confere se algum código que roda no carregamento de um script usa um nome declarado num script carregado depois.
// Uso: node tools/check-order.js dist   (lê a ordem dos <script src> no dist/index.html; precisa de: npm i acorn)
const fs=require('fs'),path=require('path'),acorn=require('acorn'),walk=require('acorn-walk');
const dist=process.argv[2]||'dist';
const files=process.argv.length>3?process.argv.slice(3):[...fs.readFileSync(path.join(dist,'index.html'),'utf8').matchAll(/<script src="([^"]+)"/g)].map(m=>m[1]);
const mods=files.map(f=>({f,ast:acorn.parse(fs.readFileSync(path.join(dist,f),'utf8'),{ecmaVersion:'latest',sourceType:'script'})}));
const declaredIn=new Map(),funcs=new Map();
function names(p,out){if(!p)return;if(p.type==='Identifier')out.push(p.name);else if(p.type==='ObjectPattern')p.properties.forEach(q=>names(q.value||q.argument,out));else if(p.type==='ArrayPattern')p.elements.forEach(e=>names(e,out));else if(p.type==='AssignmentPattern')names(p.left,out);else if(p.type==='RestElement')names(p.argument,out)}
mods.forEach((m,i)=>{for(const s of m.ast.body){let ns=[];if(s.type==='FunctionDeclaration'){ns=[s.id.name];funcs.set(s.id.name,s)}else if(s.type==='VariableDeclaration')s.declarations.forEach(d=>{names(d.id,ns);if(d.init&&/Function|Arrow/.test(d.init.type))funcs.set(d.id.name,d.init)});else if(s.type==='ClassDeclaration')ns=[s.id.name];for(const n of ns){if(declaredIn.has(n)&&declaredIn.get(n)!==i)console.log('DUPLICADO',n,files[declaredIn.get(n)],files[i]);declaredIn.set(n,i)}}});
function refs(node,deep,out){
  // deep=false: não entra em funções, a menos que sejam argumento de chamada ou IIFE
  const visit=(n,parent)=>{if(!n||typeof n.type!=='string')return;
    if(/FunctionExpression|ArrowFunctionExpression|FunctionDeclaration/.test(n.type)&&!deep){
      const callArg=parent&&(parent.type==='CallExpression'||parent.type==='NewExpression');if(!callArg)return}
    if(n.type==='Identifier')out.add(n.name);
    for(const k in n){if(k==='type'||k==='start'||k==='end')continue;const v=n[k];
      if(n.type==='MemberExpression'&&k==='property'&&!n.computed)continue;
      if(n.type==='Property'&&k==='key'&&!n.computed)continue;
      if(Array.isArray(v))v.forEach(c=>visit(c,n));else if(v&&typeof v.type==='string')visit(v,n)}};
  visit(node,null);return out}
let problems=0;
mods.forEach((m,i)=>{
  const start=new Set();for(const s of m.ast.body){if(s.type==='FunctionDeclaration')continue;if(s.type==='VariableDeclaration'){for(const d of s.declarations)if(d.init)refs(d.init,false,start)}else refs(s,false,start)}
  // fecho transitivo pelas funções chamadas no carregamento
  const seen=new Set(),queue=[...start].map(n=>[n,[]]);
  while(queue.length){const [n,via]=queue.shift();if(seen.has(n))continue;seen.add(n);
    const j=declaredIn.get(n);if(j!==undefined&&j>i){problems++;console.log(`PROBLEMA: ${files[i]} usa '${n}' (de ${files[j]}) no carregamento`+(via.length?' via '+via.join(' > '):''))}
    const fn=funcs.get(n);if(fn&&(j===undefined||j<=i)){for(const r of refs(fn.body||fn,true,new Set()))if(!seen.has(r))queue.push([r,[...via,n]])}}
});
console.log(problems?problems+' problema(s)':'ok: nada roda antes de ser declarado');
