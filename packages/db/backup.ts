import {createCipheriv,createDecipheriv,createHash,randomBytes} from 'node:crypto';
import {createReadStream,createWriteStream} from 'node:fs';
import {open,mkdtemp,rm,stat,link} from 'node:fs/promises';
import {dirname,join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn} from 'node:child_process';
import {pipeline} from 'node:stream/promises';
import {Client} from 'pg';

const magic=Buffer.from('ATLASDB1');
const headerLength=magic.length+12;
const tagLength=16;

export function backupKey(value=process.env.ATLAS_BACKUP_KEY??'') {
  if(!/^[0-9a-fA-F]{64}$/.test(value))throw new Error('ATLAS_BACKUP_KEY must contain 32 hexadecimal bytes');
  return Buffer.from(value,'hex');
}

function libpqEnvironment(connectionString:string) {
  const url=URL.parse(connectionString);
  if(!url || !['postgresql:','postgres:'].includes(url.protocol) || !url.hostname || !url.username || url.pathname.length<2 || url.hash)throw new Error('Use an explicit PostgreSQL URL for backup/restore');
  const env:NodeJS.ProcessEnv={...process.env};
  for(const field of Object.keys(env))if(field.startsWith('PG'))delete env[field];
  env.PGHOST=url.hostname.replace(/^\[|\]$/g,'');
  env.PGPORT=url.port||'5432';
  env.PGUSER=decodeURIComponent(url.username);
  env.PGPASSWORD=decodeURIComponent(url.password);
  env.PGDATABASE=decodeURIComponent(url.pathname.slice(1));
  if(!/^[a-zA-Z0-9_.-]{1,63}$/.test(env.PGDATABASE))throw new Error("Invalid database name for backup/restore");
  const allowed:Record<string,string>={sslmode:'PGSSLMODE',sslrootcert:'PGSSLROOTCERT',sslcert:'PGSSLCERT',sslkey:'PGSSLKEY',connect_timeout:'PGCONNECT_TIMEOUT'};
  for(const [name,value] of url.searchParams){
    if(!Object.hasOwn(allowed,name)||url.searchParams.getAll(name).length!==1)throw new Error('Unsupported PostgreSQL URL parameter');
    env[allowed[name]]=value;
  }
  return env;
}

function processCompletion(command:string,args:string[],env:NodeJS.ProcessEnv) {
  // Never expose connection URLs in subprocess arguments or forward client diagnostics.
  const child=spawn(command,args,{env,stdio:['ignore','pipe','ignore']});
  const completion=new Promise<void>((resolve,reject)=>{
    child.once('error',()=>reject(new Error(command+' could not be started')));
    child.once('close',code=>code===0?resolve():reject(new Error(command+' failed with exit code '+code)));
  });
  return {child,completion};
}

async function sha256(path:string) {
  const hash=createHash('sha256');for await(const chunk of createReadStream(path))hash.update(chunk);
  return hash.digest('hex');
}

export async function createBackup(connectionString:string,output:string,key:Buffer) {
  if(!connectionString||key.length!==32)throw new Error('Invalid backup configuration');
  const target=resolve(output);
  const temporary=await mkdtemp(join(dirname(target),'.atlas-backup-'));
  const encrypted=join(temporary,'archive');
  try {
    const iv=randomBytes(12),header=Buffer.concat([magic,iv]);
    const cipher=createCipheriv('aes-256-gcm',key,iv);cipher.setAAD(header);
    const handle=await open(encrypted,'wx',0o600);
    try{await handle.writeFile(header);}finally{await handle.close();}
    const {child,completion}=processCompletion('pg_dump',['--format=custom','--no-owner','--no-privileges'],libpqEnvironment(connectionString));
    try {
      await Promise.all([pipeline(child.stdout!,cipher,createWriteStream(encrypted,{flags:'a'})),completion]);
    } catch(error){child.kill();await completion.catch(()=>{});throw error;}
    const tag=await open(encrypted,'a');
    try{await tag.write(cipher.getAuthTag());await tag.sync();}finally{await tag.close();}
    // Atomic no-clobber publication on the destination filesystem.
    await link(encrypted,target);
    return {bytes:(await stat(target)).size,sha256:await sha256(target)};
  }finally{await rm(temporary,{recursive:true,force:true});}
}

async function authenticateArchive(source:string,key:Buffer,archive:string) {
  const handle=await open(source,'r');
  try{
    const size=(await handle.stat()).size;
    if(size<=headerLength+tagLength)throw new Error('Invalid backup envelope');
    const header=Buffer.alloc(headerLength),tag=Buffer.alloc(tagLength);
    await handle.read(header,0,header.length,0);await handle.read(tag,0,tag.length,size-tagLength);
    if(!header.subarray(0,magic.length).equals(magic))throw new Error('Unknown backup format');
    const decipher=createDecipheriv('aes-256-gcm',key,header.subarray(magic.length));
    decipher.setAAD(header);decipher.setAuthTag(tag);
    // Authentication must finish before pg_restore receives any bytes.
    await pipeline(handle.createReadStream({start:headerLength,end:size-tagLength-1,autoClose:false}),decipher,createWriteStream(archive,{flags:'wx',mode:0o600}));
  }finally{await handle.close();}
}

async function requireEmptyTarget(connectionString:string) {
  const client=new Client({connectionString});
  await client.connect();
  try{
    const {rows:[row]}=await client.query(`SELECT count(*)::int AS objects FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
      WHERE n.nspname NOT IN ('pg_catalog','information_schema') AND n.nspname NOT LIKE 'pg_toast%' AND n.nspname NOT LIKE 'pg_temp%' `);
    if(row.objects!==0)throw new Error('Restore target is not empty');
  }finally{await client.end();}
}

export async function restoreBackup(source:string,key:Buffer,target?:string,dryRun=false) {
  if(key.length!==32 || (!dryRun&&!target))throw new Error('Invalid restore configuration');
  const temporary=await mkdtemp(join(tmpdir(),'atlas-restore-'));
  const archive=join(temporary,'verified.dump');
  try{
    await authenticateArchive(source,key,archive);
    if(dryRun){
      const {child,completion}=processCompletion('pg_restore',['--list',archive],process.env);
      child.stdout!.resume();await completion;
      return {authenticated:true,restored:false};
    }
    await requireEmptyTarget(target!);
    const env=libpqEnvironment(target!);
    const {child,completion}=processCompletion('pg_restore',['--dbname='+env.PGDATABASE, '--single-transaction','--exit-on-error','--no-owner','--no-privileges',archive],
      env);
    child.stdout!.resume();await completion;
    return {authenticated:true,restored:true};
  }finally{await rm(temporary,{recursive:true,force:true});}
}
