import {Pool} from "pg";
import {contentAudit} from "./content-audit.ts";
if(!process.env.DATABASE_URL)throw new Error("DATABASE_URL required");
const pool=new Pool({connectionString:process.env.DATABASE_URL});
try{
 const report=await contentAudit(pool);
 console.log(JSON.stringify(report,null,2));
 if(process.argv.includes("--validate")&&(!report.metrics.every(m=>m.minimumReached)||report.excludedQuestions.length||report.exactDuplicates.length||report.manualReviewRequired))process.exitCode=1;
}finally{await pool.end();}
