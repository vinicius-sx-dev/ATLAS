import {Pool} from "pg";
import {authorizeResearch} from "./research-authorize.ts";
const {DATABASE_URL,ATLAS_RESEARCH_STUDENT_ID,ATLAS_RESEARCH_AUTHORIZATION,ATLAS_RESEARCH_VALID_UNTIL}=process.env;
if(!DATABASE_URL||!ATLAS_RESEARCH_STUDENT_ID||!ATLAS_RESEARCH_AUTHORIZATION||!ATLAS_RESEARCH_VALID_UNTIL)throw new Error("Configure verified research authorization");
const pool=new Pool({connectionString:DATABASE_URL});
try{await authorizeResearch(pool,ATLAS_RESEARCH_STUDENT_ID,ATLAS_RESEARCH_AUTHORIZATION,new Date(ATLAS_RESEARCH_VALID_UNTIL));console.log("Verified authorization recorded.");}
finally{await pool.end();}
