import {Pool} from "pg";
import {draftCoverage} from "./draft-coverage.ts";
import {contentAudit} from "./content-audit.ts";
if(!process.env.DATABASE_URL)throw new Error("DATABASE_URL required");
const pool=new Pool({connectionString:process.env.DATABASE_URL});
try{
 const flags=process.argv.slice(2);
 if(flags.filter(flag=>["--drafts","--validate","--manifest"].includes(flag)).length!==flags.length||flags.length>1){
  throw new Error("Use only one of --drafts, --validate or --manifest");
 }
 if(process.argv.includes("--drafts")){console.log(JSON.stringify(await draftCoverage(pool),null,2));}
 else {
 const report=await contentAudit(pool,{includeManifest:flags.includes("--manifest")});
 const output=flags.includes("--manifest")?{
  policy:report.policy,snapshotSha256:report.snapshotSha256,releaseApproved:report.releaseApproved,
  blockers:report.blockers,metrics:report.metrics,matrices:report.matrices,manifest:report.manifest,
 }:report;
 console.log(JSON.stringify(output,null,2));
 if(process.argv.includes("--validate")&&!report.releaseApproved)process.exitCode=1;
 }
}finally{await pool.end();}
