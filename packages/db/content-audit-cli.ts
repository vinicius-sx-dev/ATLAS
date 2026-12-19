import {Pool} from "pg";
import {draftCoverage} from "./draft-coverage.ts";
import {contentAudit} from "./content-audit.ts";
if(!process.env.DATABASE_URL)throw new Error("DATABASE_URL required");
const pool=new Pool({connectionString:process.env.DATABASE_URL});
try{
 if(process.argv.includes("--drafts")&&process.argv.includes("--validate"))throw new Error("Draft coverage cannot validate a release");
 if(process.argv.includes("--drafts")){console.log(JSON.stringify(await draftCoverage(pool),null,2));}
 else {
 const report=await contentAudit(pool);
 console.log(JSON.stringify(report,null,2));
 if(process.argv.includes("--validate")&&!report.releaseApproved)process.exitCode=1;
 }
}finally{await pool.end();}
