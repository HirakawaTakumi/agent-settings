const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {spawn}=require('node:child_process')
const {createInterface}=require('node:readline')
async function main(){
 const [level='medium',mode,...extra]=process.argv.slice(2)
 if(!['low','medium','high','xhigh'].includes(level)|| (mode!==undefined&&mode!=='--write')||extra.length)throw Error('usage: node muse.cjs [low|medium|high|xhigh] [--write]')
 if(process.env.MUSE_DELEGATED)throw Error('Museへの再委任は禁止です')
 const task=fs.readFileSync(0,'utf8').trim()
 if(!task)throw Error('依頼文が空です')
 const user=os.homedir(),app=path.join(user,'AppData/Local/Programs/DeepSeek Harness')
 const exe=path.join(app,'DeepSeek Harness.exe')
 if(!fs.existsSync(exe))throw Error('DSHが見つかりません')
 let key
 try{key=JSON.parse(fs.readFileSync(path.join(user,'Documents/Codex/2026-12-19/muse-glimmer-1-5-30b/work/exl/.work/tabby/api_tokens.yml'),'utf8').replace(/^\uFEFF/, '')).api_key}catch{}
 if(!key)throw Error('Museのローカル鍵を読み込めません')
 const endpoint='http://127.0.0.1:18099/v1'
 const check=await fetch(endpoint+'/models',{headers:{Authorization:'Bearer '+key},redirect:'error',signal:AbortSignal.timeout(5000)}).catch(()=>null)
 if(!check?.ok||!(await check.json()).data?.some(m=>m.id==='stock'))throw Error('Muse stockに接続できません '+(check?.status||''))
 const read=n=>fs.readFileSync(path.join(__dirname,n),'utf8')
 const provider=read('muse.yml')
 if(!provider.includes('baseURL: '+endpoint+'\n')&&!provider.includes('baseURL: '+endpoint+'\r\n'))throw Error('接続設定を確認してください')
 const home=fs.mkdtempSync(path.join(os.tmpdir(),'codex-muse-'))
 const config=path.join(home,'local.yml')
 fs.writeFileSync(config,provider.trimEnd()+'\n'+read('local-only.yml').replace('model: stock','model: stock\n    reasoningEffort: '+level))
 const rules=path.join(user,'.dsh/AGENTS.md')
 if(fs.existsSync(rules))fs.copyFileSync(rules,path.join(home,'AGENTS.md'))
 const child=spawn(exe,['--expose-internals',path.join(app,'resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-desktop-host/lib/cli.js'),'headless','--patch',config,'--permission-mode',mode?'workspace-write':'read-only','--approval-policy','never','--json','-'],{windowsHide:true,env:{...process.env,DSH_HOME:home,ELECTRON_RUN_AS_NODE:'1',MUSE_DELEGATED:'1',MUSE_LOCAL_API_KEY:key,PYTHONUTF8:'1'}})
 const exit=new Promise((resolve,reject)=>{child.once('error',reject);child.once('close',resolve)})
 child.stderr.resume()
 child.stdin.on('error',()=>{})
 child.stdin.end('日本語で回答。再委任、外部通信、秘密情報の表示、サーバーやDSHの起動停止は禁止。'+(mode?'指定範囲だけ編集しテストする。':'読み取り専用。変更禁止。')+'\n'+task)
 let final
 for await(const l of createInterface({input:child.stdout})){
  try{const o=JSON.parse(l);if(o.type==='final')final=o}catch{}
 }
 const code=await exit
 if(code!==0||final?.reason?.kind!=='completed'||!final.text)throw Error('DSH未完了 '+(final?.reason?.kind||code)+' / '+home)
 console.log(final.text.replaceAll(key,'[hidden]'))
}
main().catch(e=>{console.error(e.message);process.exitCode=1})
