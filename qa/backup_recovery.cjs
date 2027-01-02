/* Run node --test qa/backup_recovery.cjs. Synthetic logs in an isolated runtime. */
'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../src/app_full.js'),'utf8');
function block(a,b){
  const start=source.indexOf(a),end=source.indexOf(b,start+1);
  assert.ok(start>=0 && end>start,'Missing storage code '+a);
  return source.slice(start,end);
}
// Exercise the real validators, storage, backup and restore code without a browser or account.
const code=[
  block('let STORAGE_OK=', 'var _vaultChecked='),
  block('var BACKUP_KEYS=', 'function showDataBox('),
  block('function cleanBackupText(', '// The artifact viewer blocks confirm()'),
  block('function reloadDB(', 'function rerenderAll('),
  block('function saveFailMsg(', 'function dismissBad('),
  block('function rawGet(', 'function cloudPayload('),
  source.split('\n').find(line=>line.startsWith('function cloudPayload(')),
  'globalThis.log=DB'
].join('\n');
const k='cb2_sessions',steps='cb2_steps';
const lift=w=>[{dateISO:'2026-12-28',day:'A',loc:'gym',entries:{ga1:[{w,r:10}]}}];
const walk=n=>[{date:'2026-12-28',n}];
function app({initial,blocked=false}={}){
  const reject=new Set(),saved=new Map(),warning={classList:{add(){},remove(){}}};
  if(initial)saved.set(k,JSON.stringify(initial));
  const localStorage={
    setItem(k,v){if(blocked||reject.has(k))throw Error('Quota exceeded');saved.set(k,v);},
    getItem(k){return saved.get(k)??null;},
    removeItem(k){saved.delete(k);}
  };
  const a=vm.createContext({localStorage,toast(){},cloudQueue(){},refreshDataLives(){},
    document:{getElementById:()=>warning},DAY1_ISO:'2026-09-07',performance,
    _idbLast:null,cloudSaveNow(){},setTimeout(){}});
  vm.runInContext(code,a);
  function backup(){
    const txt=a.backupJSON();
    if(txt!=='{}')assert.equal(a.parseBackup(txt).ok,true);
    return JSON.parse(txt);
  }
  return {a,backup,warning,saved,reject};
}
test('an edit rejected at quota reaches manual backup only and later saves replace it',()=>{
  const {a,backup,reject,saved}=app();
  a.persist(k,lift(40));
  reject.add(k);
  assert.equal(a.persist(k,lift(50)),false);
  assert.deepEqual(backup()[k],lift(50));
  assert.deepEqual(JSON.parse(saved.get(k)),lift(40));
  assert.deepEqual(JSON.parse(a.cloudPayload()).data[k],lift(40));
  reject.clear();
  assert.equal(a.persist(k,lift(60)),true);
  assert.deepEqual(backup()[k],lift(60));
  a.persist(k,[]);
  assert.deepEqual(backup()[k],[]);
});
test('first failed save and pending deletion both survive an export',()=>{
  const {a,backup,reject}=app();
  reject.add(steps);
  a.persist(steps,walk(1000));
  assert.deepEqual(backup()[steps],walk(1000));
  assert.equal(JSON.parse(a.cloudPayload()).data[steps],undefined);
  reject.clear();
  a.persist(steps,walk(2000));
  reject.add(steps);
  a.persist(steps,[]);
  assert.deepEqual(backup()[steps],[]);
});
test('failed restore rolls back without replacing pending edits, successful restore clears them',()=>{
  const {a,backup,reject,saved}=app();
  a.persist(k,lift(40));
  reject.add(k);
  a.persist(k,lift(50));
  reject.clear();
  reject.add(steps);
  const file=JSON.stringify({[k]:lift(70),[steps]:walk(3000)});
  assert.equal(a.applyRestoreText(file),false);
  assert.deepEqual(JSON.parse(saved.get(k)),lift(40));
  assert.deepEqual(backup()[k],lift(50));
  assert.equal(backup()[steps],undefined);
  reject.clear();
  assert.equal(a.applyRestoreText(file),true);
  assert.deepEqual(backup()[k],lift(70));
  assert.deepEqual(backup()[steps],walk(3000));
});
test('a refused background import never appears in an export',()=>{
  const {a,backup,reject}=app();
  reject.add(k);
  assert.equal(a.keepData(k,lift(80)),false);
  assert.equal(backup()[k],undefined);
});
test('another copy replacing or removing the same entry wins over a stale failed save',()=>{
  const {a,backup,reject,saved}=app();
  a.persist(k,lift(40));
  reject.add(k);
  a.persist(k,lift(50));
  saved.set(k,JSON.stringify(lift(60)));
  assert.deepEqual(backup()[k],lift(60));
  a.persist(k,lift(70));
  saved.delete(k);
  assert.equal(backup()[k],undefined);
});
test('storage blocked from startup keeps session data through a rejected restore',()=>{
  const {a,backup}=app({blocked:true});
  a.persist(k,lift(40));
  assert.deepEqual(backup()[k],lift(40));
  assert.equal(a.applyRestoreText(JSON.stringify({[k]:lift(70)})),false);
  assert.deepEqual(backup()[k],lift(40));
});

for(const start of [undefined,lift(40)])test('protect a concurrent '+(start?'edit':'first save')+' and retain the pending set for export',()=>{
  const {a,backup,warning,saved}=app({initial:start});
  saved.set(k,JSON.stringify(lift(45)));
  a.log.sessions=lift(60);
  assert.equal(a.log.save('sessions'),false);
  assert.deepEqual(JSON.parse(saved.get(k)),lift(45));
  assert.deepEqual(JSON.parse(a.cloudPayload()).data[k],lift(45));
  assert.deepEqual(backup()[k],lift(60));
  assert.match(warning.innerHTML,/Another tab/);
  a.reloadDB();
  assert.deepEqual(JSON.parse(JSON.stringify(a.log.sessions)),lift(45));
  a.log.steps=walk(200);
  assert.equal(a.log.save(),true);
  assert.deepEqual(backup()[k],lift(60));
  assert.deepEqual(JSON.parse(saved.get(k)),lift(45));
  a.log.sessions=lift(65);
  assert.equal(a.log.save('sessions'),true);
  assert.deepEqual(backup()[k],lift(65));
});
test('an unrelated full save never resurrects a deleted session',()=>{
  const {a,backup,saved}=app({initial:lift(40)});
  saved.delete(k);
  a.log.steps=walk(300);
  assert.equal(a.log.save(),true);
  assert.equal(saved.has(k),false);
  assert.deepEqual(backup()[steps],walk(300));
});
test('an explicit restore wins and ordinary delete and Undo still save',()=>{
  const {a,backup,saved}=app({initial:lift(40)});
  saved.set(k,JSON.stringify(lift(50)));
  a.log.sessions=lift(60);
  assert.equal(a.log.save(),false);
  assert.equal(a.applyRestoreText(JSON.stringify({[k]:lift(70)})),true);
  assert.deepEqual(backup()[k],lift(70));
  const prev=a.log.sessions;
  a.log.sessions=[];
  assert.equal(a.log.save(),true);
  assert.deepEqual(backup()[k],[]);
  a.log.sessions=prev;
  assert.equal(a.log.save(),true);
  assert.deepEqual(backup()[k],lift(70));
});

test('a failed log retries with the next set and never reaches the account before recovery',()=>{
  const {a,backup,reject,saved}=app();
  reject.add(steps);
  a.log.steps=walk(3000);
  assert.equal(a.log.save(),false);
  assert.deepEqual(backup()[steps],walk(3000));
  assert.equal(JSON.parse(a.cloudPayload()).data[steps],undefined);
  a.log.sessions=lift(45);
  assert.equal(a.log.save('sessions'),false);
  reject.clear();
  a.log.sessions=lift(50);
  assert.equal(a.log.save('sessions'),true);
  assert.deepEqual(JSON.parse(saved.get(steps)),walk(3000));
  assert.deepEqual(backup()[k],lift(50));
});
test('an unreadable existing value cancels restore before writing any key',()=>{
  const {a,saved}=app({initial:lift(40)});
  const before=[...saved];
  a.localStorage.getItem=()=>{throw Error('Storage refused');};
  assert.equal(a.applyRestoreText(JSON.stringify({[k]:lift(50)})),false);
  assert.deepEqual([...saved],before);
});
