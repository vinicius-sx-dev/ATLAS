import {backupKey,createBackup,restoreBackup} from './backup.ts';
const [operation,file,flag]=process.argv.slice(2);
try {
  if(!file || !['backup','restore'].includes(operation) || (flag && flag!=='--dry-run') || (operation==='backup'&&flag))throw new Error('Usage: backup-cli.ts backup FILE | restore FILE [--dry-run]');
  if(operation==='backup'){
    if(!process.env.DATABASE_URL)throw new Error('DATABASE_URL required');
    console.log(JSON.stringify(await createBackup(process.env.DATABASE_URL,file,backupKey())));
  }else{
    console.log(JSON.stringify(await restoreBackup(file,backupKey(),process.env.ATLAS_RESTORE_DATABASE_URL,flag==='--dry-run')));
  }
}catch(error){console.error(error instanceof Error?error.message:'Backup operation failed');process.exitCode=1;}
