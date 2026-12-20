import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes,randomUUID,createHash} from 'node:crypto';
import {mkdtemp,readFile,writeFile,rm,stat} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {Client} from 'pg';
import {createBackup,restoreBackup} from './backup.ts';
const exec=promisify(execFile);
const connectionString=process.env.ATLAS_BACKUP_TEST_DATABASE_URL;
test('authenticated PostgreSQL archive restores fixture identity, artifacts and migration ledger; rejects tampering and nonempty targets',{skip:!connectionString},async()=>{
  const admin=new Client({connectionString});
  const suffix=randomUUID().replaceAll('-','');
  const sourceName='atlas_backup_src_'+suffix,targetName='atlas_backup_dst_'+suffix;
  const url=(name:string)=>{const result=new URL(connectionString!);result.pathname='/'+name;return result.href;};
  const dir=await mkdtemp(join(tmpdir(),'atlas-backup-test-'));
  let source:Client|undefined,target:Client|undefined;
  const started=Date.now();
  try{
    await admin.connect();
    await admin.query('CREATE DATABASE '+sourceName);
    await admin.query('CREATE DATABASE '+targetName);
    await exec(process.execPath,[new URL('./migrate.ts',import.meta.url).pathname],{env:{...process.env,DATABASE_URL:url(sourceName)}});
    source=new Client({connectionString:url(sourceName)});await source.connect();
    target=new Client({connectionString:url(targetName)});await target.connect();
    const email='backup-fixture-'+suffix+'@example.test';
    const {rows:[user]}=await source.query('INSERT INTO atlas_user(email,password_hash,verified_at) VALUES($1,$2,now()) RETURNING id',[email,'test-only']);
    const bytes=Buffer.from('fixture artifact payload');
    const sha=createHash('sha256').update(bytes).digest('hex');
    await source.query("INSERT INTO private_answer_artifact(owner_id,sha256,mime,payload) VALUES($1,$2,'image/png',$3)",[user.id,sha,bytes]);
    const archive=join(dir,'atlas.enc'),key=randomBytes(32);
    const metadata=await createBackup(url(sourceName),archive,key);
    assert.equal(metadata.bytes,(await stat(archive)).size);
    assert.equal((await stat(archive)).mode&0o077,0);
    assert.equal(metadata.sha256,createHash('sha256').update(await readFile(archive)).digest('hex'));
    await assert.rejects(createBackup(url(sourceName),archive,key),{code:'EEXIST'});
    assert.equal((await restoreBackup(archive,key,undefined,true)).restored,false);
    const tampered=await readFile(archive);tampered[tampered.length-20]^=1;
    const corrupted=join(dir,'tampered.enc');await writeFile(corrupted,tampered,{mode:0o600});
    await assert.rejects(restoreBackup(corrupted,key,url(targetName)));
    await assert.rejects(restoreBackup(archive,randomBytes(32),url(targetName)));
    assert.equal((await target.query("SELECT to_regclass('public.atlas_user') AS value")).rows[0].value,null);
    const result=await restoreBackup(archive,key,url(targetName));assert.equal(result.restored,true);
    const projection='SELECT u.id,u.email,a.sha256,encode(a.payload,\'hex\') AS payload FROM atlas_user u JOIN private_answer_artifact a ON a.owner_id=u.id ORDER BY u.id';
    assert.deepEqual((await target.query(projection)).rows,(await source.query(projection)).rows);
    assert.deepEqual((await target.query('SELECT name,sha256 FROM atlas_schema_migration ORDER BY name')).rows,(await source.query('SELECT name,sha256 FROM atlas_schema_migration ORDER BY name')).rows);
    await assert.rejects(restoreBackup(archive,key,url(targetName)),/not empty/);
    const replay=await exec(process.execPath,[new URL('./migrate.ts',import.meta.url).pathname],{env:{...process.env,DATABASE_URL:url(targetName)}});
    assert.match(replay.stdout,/0 migration\(s\) applied/);
    console.log(JSON.stringify({event:'backup_restore_fixture',encrypted_bytes:metadata.bytes,sha256:metadata.sha256, elapsed_ms:Date.now()-started,artifact_reconciled:true,migrations_reconciled:true}));
  }finally{
    try{
      await source?.end();await target?.end();
      await admin.query('DROP DATABASE IF EXISTS '+sourceName);
      await admin.query('DROP DATABASE IF EXISTS '+targetName);
    }finally{await admin.end();await rm(dir,{recursive:true,force:true});}
  }
});
