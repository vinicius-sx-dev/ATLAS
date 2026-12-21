import assert from 'node:assert/strict';
import { randomBytes,randomUUID } from 'node:crypto';
import {test} from 'node:test';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {Client,Pool} from 'pg';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {chromium,devices} from 'playwright-core';
import {createAuthServer} from '../../apps/api/http.ts';
import {hashPassword} from '../../apps/api/identity-secrets.ts';
import {diagnosticOperation} from '../../apps/api/diagnostics.ts';
const connectionString=process.env.ATLAS_TEST_DATABASE_URL;
if(!connectionString)throw new Error('ATLAS_TEST_DATABASE_URL required');
test('diagnostic editorial review, scope, mobile/desktop response divergence, missing evidence and expiry',async()=>{
 const database="atlas_diagnostic_"+randomUUID().replaceAll("-","");
 const admin=new Client({connectionString});
 const target=new URL(connectionString);
 target.pathname="/"+database;
 const pool=new Pool({connectionString:target.href});
 const publicUrl=new URL('http://127.0.0.1');
 const server=createAuthServer(pool,randomBytes(32),publicUrl);
 const key=randomUUID(), source=randomUUID(),matrix=randomUUID(),skill=randomUUID(),unknown=randomUUID(),other=randomUUID();
 const ids=[randomUUID(),randomUUID(),randomUUID(),randomUUID()];
 const roles=['editor','reviewer','student','student'];
 const password='diagnostic fixture password';
 await admin.connect();
 try{
  await admin.query("CREATE DATABASE "+database);
  await promisify(execFile)(process.execPath,[new URL("../../packages/db/migrate.ts",import.meta.url).pathname],{
   env:{...process.env,DATABASE_URL:target.href},
  });
  await pool.query(`INSERT INTO atlas_user(id,email,password_hash,verified_at,role) SELECT id,id::text||'@example.test',$1,now(),role FROM unnest($2::uuid[],$3::text[]) AS t(id,role)`,[await hashPassword(password),ids,roles]);
  await pool.query(`INSERT INTO curriculum_source(id,url,title,publisher,consulted_on,edition_label,rights_note) VALUES($1,'https://example.test','Fixture','Fixture',current_date,$2,'Test only')`,[source,key]);
  await pool.query(`INSERT INTO curriculum_matrix(id,objective,edition,phase,version,source_id,published_at) VALUES($1,'Diagnóstico teste',$2,'test',1,$3,now())`,[matrix,key,source]);
  await pool.query(`INSERT INTO curriculum_skill(id,code,subject,title) SELECT id,id::text,'Teste',title FROM unnest($1::uuid[],$2::text[]) AS t(id,title)`,[[skill,unknown,other],['Álgebra teste','Sem itens','Fora da matriz']]);
  await pool.query(`INSERT INTO curriculum_matrix_skill(matrix_id,skill_id,source_locator) VALUES($1,$2,'fixture'),($1,$3,'fixture')`,[matrix,skill,unknown]);
  await new Promise<void>((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
  const address=server.address();assert.ok(address&&typeof address!=='string'); publicUrl.port=String(address.port);
  const browser=await chromium.launch({executablePath:process.env.ATLAS_BROWSER_EXECUTABLE});
  try{
   const pages=await Promise.all(ids.map(async(id,i)=>{
    const context=await browser.newContext(i===3?devices['Pixel 7']:{viewport:{width:1440,height:900}});
    const login=await context.request.post(new URL('/api/v1/login',publicUrl).href,{headers:{origin:publicUrl.origin},form:{email:id+'@example.test',password}});
    assert.equal(login.status(),204); return context.newPage();
   }));
   const [editor,reviewer,first,second]=pages;
   const pageErrors:string[]=[];
   for(const page of pages){page.setDefaultTimeout(8000);page.on('pageerror',error=>pageErrors.push(error.message));}
   await editor.goto(new URL('/editorial/diagnostico',publicUrl).href);
   await editor.locator('select[name=skill]').selectOption(skill);
   await editor.getByLabel('Família').fill('anchor-'+key);
   await editor.getByLabel('Enunciado').fill('Âncora teste');
   await editor.getByLabel('Solução explicada e erro dos distratores').fill('Fixture: alternativa A é esperada neste teste.');
   await editor.getByLabel("Dificuldade editorial").selectOption("2");
   const options=['A','B','C','D'];
   for(let i=0;i<4;i++)await editor.locator('input[name=option]').nth(i).fill(options[i]);
   await editor.getByLabel('Fonte URL').fill('https://example.test');
   await editor.getByLabel('Direitos e autoria').fill('Fixture automatizada');
   await editor.getByRole('button',{name:'Enviar para revisão independente'}).click();
   await editor.getByText('Item enviado.').waitFor();
   const row=(await pool.query('SELECT id FROM diagnostic_item WHERE skill_id=$1',[skill])).rows[0];
   const denied=await editor.context().request.post(new URL('/api/v1/editorial/diagnostic',publicUrl).href,{headers:{origin:publicUrl.origin},form:{operation:'publish',id:row.id}});
   assert.equal(denied.status(),403);
   await reviewer.goto(new URL('/editorial/diagnostico?skillCode='+skill,publicUrl).href);
   assert.equal(await reviewer.getByLabel('Estado editorial').inputValue(),'pending');
   assert.equal(await reviewer.getByLabel('Código exato da habilidade').inputValue(),skill);
   await reviewer.getByLabel('Buscar itens').fill('anchor-'+key);
   await reviewer.getByRole('button',{name:'Buscar',exact:true}).click();
   await reviewer.getByText('Âncora teste',{exact:true}).waitFor();
   await editor.getByRole('button',{name:'Editar questão',exact:true}).click();
   await editor.getByLabel('Solução explicada e erro dos distratores').fill('Fixture revisada: A é a resposta esperada e B, C e D são distratores.');
   await editor.getByRole('button',{name:'Salvar e enviar revisão',exact:true}).click();
   await editor.getByText('Revisão enviada.',{exact:true}).waitFor();
   await reviewer.getByRole('button',{name:'Publicar após revisão'}).click();
   await reviewer.getByText('HTTP 409',{exact:true}).waitFor();
   assert.equal((await pool.query('SELECT published_at FROM diagnostic_item WHERE id=$1',[row.id])).rows[0].published_at,null);
   await reviewer.getByRole('button',{name:'Buscar',exact:true}).click();
   await reviewer.getByText('Fixture revisada: A é a resposta esperada e B, C e D são distratores.',{exact:true}).waitFor();
   const reason='Explicar como a alternativa correta resulta dos dados do enunciado.';
   await reviewer.getByLabel(/Motivo da devolução/).fill(reason);
   await reviewer.getByRole('button',{name:'Devolver para correção',exact:true}).click();
   await reviewer.getByText('Devolução registrada.',{exact:true}).waitFor();
   await reviewer.getByText('Nenhum item',{exact:true}).waitFor();
   const blocked=await reviewer.context().request.post(new URL('/api/v1/editorial/diagnostic',publicUrl).href,{
    headers:{origin:publicUrl.origin},form:{operation:'publish',id:row.id,revision:'3'},
   });
   assert.equal(blocked.status(),409);
   await editor.getByLabel('Estado editorial').selectOption('returned');
   await editor.getByRole('button',{name:'Buscar',exact:true}).click();
   await editor.getByText('Devolvida · '+reason,{exact:true}).waitFor();
   await editor.getByRole('button',{name:'Editar questão',exact:true}).click();
   await editor.getByLabel('Solução explicada e erro dos distratores').fill('Fixture final: os dados do enunciado produzem A; as outras alternativas usam bases diferentes.');
   await editor.getByRole('button',{name:'Salvar e enviar revisão',exact:true}).click();
   await editor.getByText('Revisão enviada.',{exact:true}).waitFor();
   await reviewer.getByRole('button',{name:'Buscar',exact:true}).click();
   await reviewer.getByText('Em revisão · v4',{exact:true}).waitFor();
   const returned=await pool.query('SELECT reason,revision FROM objective_review_return WHERE item_id=$1',[row.id]);
   assert.deepEqual(returned.rows,[{reason,revision:2}]);
   await assert.rejects(pool.query('DELETE FROM objective_review_return WHERE item_id=$1',[row.id]),/append-only/);
   await reviewer.locator('#items article').filter({hasText:'anchor-'+key}).getByRole('button',{name:'Publicar após revisão'}).click();
   await reviewer.getByText('Nenhum item',{exact:true}).waitFor();
   await reviewer.getByLabel('Estado editorial').selectOption('published');
   await reviewer.getByRole('button',{name:'Buscar',exact:true}).click();
   await reviewer.getByText('Publicado',{exact:true}).waitFor();
   // Reviewing a large filtered queue must not send the reviewer back to page one.
   await pool.query(`INSERT INTO diagnostic_item(skill_id,family,prompt,options,correct_index,difficulty,expected_seconds,source_url,rights,author_id,solution)
    SELECT $1,'pagination-fixture-'||n,'Fila de paginação '||n,$2,0,1,60,'https://example.test','Fixture',$3,'Solução verificada apenas para este teste.'
    FROM generate_series(1,52) n`,[other,options,ids[0]]);
   await reviewer.goto(new URL('/editorial/diagnostico?skillCode='+other+'&state=pending',publicUrl).href);
   await reviewer.getByText('Itens 1–50',{exact:true}).waitFor();
   await reviewer.getByRole('button',{name:'Próxima',exact:true}).click();
   await reviewer.getByText('Itens 51–52',{exact:true}).waitFor();
   await reviewer.locator('#items article').first().getByRole('button',{name:'Publicar após revisão'}).click();
   await reviewer.getByText('Itens 51–51',{exact:true}).waitFor();
   await reviewer.locator('#items article').first().getByLabel(/Motivo da devolução/).fill('A questão precisa de uma explicação editorial mais clara.');
   await reviewer.locator('#items article').first().getByRole('button',{name:'Devolver para correção'}).click();
   await reviewer.getByText('Itens 1–50',{exact:true}).waitFor();
   await pool.query("DELETE FROM diagnostic_item WHERE family LIKE 'pagination-fixture-%' AND return_reason IS NULL");
   // Other reviewed test questions: equal duration, different difficulty, and outside scope.
   for(const [target,difficulty,prompt] of [[skill,1,'Fundamento teste'],[skill,3,'Transferência teste'],[other,2,'Fora teste']] as const){
    await pool.query(`INSERT INTO diagnostic_item(skill_id,family,prompt,options,correct_index,difficulty,expected_seconds,source_url,rights,author_id,reviewer_id,published_at) VALUES($1,$2,$3,$4,0,$5,60,'https://example.test','Test only',$6,$7,now())`,[target,randomUUID(),prompt,options,difficulty,ids[0],ids[1]]);
   }
   const paged=new URL('/api/v1/editorial/diagnostic?query=teste&limit=1',publicUrl);
   const firstPage=await (await reviewer.context().request.get(paged.href)).json();
   assert.equal(firstPage.items.length,1);assert.equal(firstPage.hasMore,true);
   paged.searchParams.set('offset','1');
   const nextPage=await (await reviewer.context().request.get(paged.href)).json();
   assert.equal(nextPage.items.length,1);assert.notEqual(firstPage.items[0].id,nextPage.items[0].id);
   paged.searchParams.set('limit','201');assert.equal((await reviewer.context().request.get(paged.href)).status(),400);
   const filters=new URL('/api/v1/editorial/diagnostic',publicUrl);
   filters.searchParams.set('skillCode',skill);filters.searchParams.set('state','published');filters.searchParams.set('purpose','diagnostic');
   const selected=await (await reviewer.context().request.get(filters.href)).json();
   assert.equal(selected.items.length,3);assert.ok(selected.items.every((item:{skill_code:string;purpose:string})=>item.skill_code===skill&&item.purpose==='diagnostic'));
   assert.equal((await first.context().request.get(filters.href)).status(),403);
   filters.searchParams.set('purpose','practice');assert.equal((await (await reviewer.context().request.get(filters.href)).json()).items.length,0);
   filters.searchParams.set('state','invalid');assert.equal((await reviewer.context().request.get(filters.href)).status(),400);
   await reviewer.getByLabel('Estado editorial').selectOption('all');
   await reviewer.getByLabel('Código exato da habilidade').fill('');
   await reviewer.getByLabel('Buscar itens').fill('Transferência teste');
   await reviewer.getByRole('button',{name:'Buscar',exact:true}).click();
   await reviewer.getByText('Transferência teste',{exact:true}).waitFor();
   assert.equal(await reviewer.locator('#items article').count(),1);
   const goals:string[]=[];
   for(const [page,answer,next] of [[first,'A','Transferência teste'],[second,'B','Fundamento teste']] as const){
    await page.goto(new URL('/diagnostico',publicUrl).href);
    await page.getByLabel('Matriz').selectOption(matrix);
    // Repeated selections while requests are in flight must never duplicate options.
    await page.locator('#matrix').evaluate(select=>{for(let i=0;i<4;i++)select.dispatchEvent(new Event('change'));});
    await page.waitForFunction(()=>!document.getElementById('skills')?.hasAttribute('aria-busy')&&!document.querySelector<HTMLButtonElement>('#goal-form button')?.disabled);
    assert.equal(await page.getByLabel(/Sem itens/).count(),1);
    await page.getByLabel(/Álgebra teste/).check();
    await page.getByLabel(/Sem itens/).check();
    await page.getByLabel('Data-alvo').fill('2030-01-01');
    // A slow connection and repeated submit events must create exactly one objective.
    let goalPosts=0;
    await page.route('**/api/v1/goals',async route=>{
     if(route.request().method()==='POST'){goalPosts++;await new Promise(resolve=>setTimeout(resolve,250));}
     await route.continue();
    });
    await page.locator('#goal-form').evaluate((form:HTMLFormElement)=>{form.requestSubmit();form.requestSubmit();});
    await page.getByText('Objetivo criado.',{exact:true}).waitFor();
    assert.equal(goalPosts,1);
    await page.unroute('**/api/v1/goals');
    await page.route('**/api/v1/diagnostic',async route=>{await new Promise(resolve=>setTimeout(resolve,250));await route.continue();});
    await page.getByRole('button',{name:'Iniciar diagnóstico'}).click();
    assert.equal(await page.locator('#goal').isDisabled(),true);
    assert.equal(await page.getByRole('button',{name:'Criar objetivo'}).isDisabled(),true);
    await page.getByRole('heading',{name:'Âncora teste'}).waitFor().catch(async e=>{console.error(await page.locator('main').innerText());throw e;});
    assert.equal(await page.locator('#prompt').evaluate(n=>document.activeElement===n),true);
    await page.unroute('**/api/v1/diagnostic');
    goals.push(await page.locator('#goal').inputValue());
    await page.reload();
    await page.getByRole('heading',{name:'Âncora teste'}).waitFor().catch(async e=>{console.error(await page.locator('main').innerText());throw e;});
    await page.getByRole('radio',{name:answer,exact:true}).check();
    await page.getByRole('button',{name:'Confirmar resposta'}).click();
    await page.getByRole('heading',{name:next}).waitFor();
    await page.getByRole('button',{name:'Pausar'}).click();
    await page.getByRole('button',{name:'Retomar'}).click();
    await page.getByRole('button',{name:'Encerrar e emitir relatório'}).click();
    await page.getByText(/Sem itens: Não avaliado/).waitFor();
    assert.ok(await page.getByText(/Álgebra teste: .*1 observação/).isVisible());
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    if(process.env.ATLAS_BROWSER_EVIDENCE){await mkdir(process.env.ATLAS_BROWSER_EVIDENCE,{recursive:true});await page.screenshot({path:join(process.env.ATLAS_BROWSER_EVIDENCE,'diagnostico-'+(page===first?'desktop':'mobile')+'.png')});}
   }
   const deniedOther=await second.context().request.get(new URL('/api/v1/diagnostic?goal='+goals[0],publicUrl).href);
   assert.equal(deniedOther.status(),403);
   const grades=(await pool.query(`SELECT r.correct FROM diagnostic_response r JOIN diagnostic_session s ON s.id=r.session_id WHERE s.goal_id=ANY($1::uuid[]) AND r.status='answered'`,[goals])).rows;
   assert.equal(grades.length,2);assert.ok(grades.some(x=>x.correct));assert.ok(grades.some(x=>!x.correct));
   // Retification reaches the real HTTP endpoint; learner cannot alter scores.
   const profile=await (await second.context().request.get(new URL('/api/v1/evidence?goal='+goals[1],publicUrl).href)).json();
   const event=profile.skills.find((s:any)=>s.id===skill).objectiveEvents[0].event;
   const correctionUrl=new URL('/api/v1/editorial/evidence-correction',publicUrl).href;
   const correction={event,request:randomUUID(),score:'void',reason:'Independent engineering review invalidated this observation.'};
   assert.equal((await second.context().request.post(correctionUrl,{headers:{origin:publicUrl.origin},form:correction})).status(),403);
   await second.goto(new URL('/perfil',publicUrl).href);
   await second.getByText('Observações objetivas e identificadores para revisão').click();
   await second.getByText(new RegExp('Evidência '+event+' · versão 1')).waitFor();
   await reviewer.getByLabel('Identificador da evidência').fill(event);
   await reviewer.getByLabel('Resultado verificado').selectOption('void');
   await reviewer.getByLabel('Justificativa da retificação').fill(correction.reason);
   await reviewer.getByRole('button',{name:'Registrar retificação'}).click();
   await reviewer.getByText(/Retificação registrada · evidência .* versão 2/).waitFor();
   const applied=await pool.query("SELECT a.request_id FROM objective_evidence_correction a JOIN learning_evidence_event e ON e.id=a.prior_event_id WHERE e.review_token=$1",[event]);
   correction.request=applied.rows[0].request_id;
   const changed=await reviewer.context().request.post(correctionUrl,{headers:{origin:publicUrl.origin},form:correction});
   assert.equal(changed.status(),200);assert.equal((await changed.json()).version,2);
   assert.equal((await reviewer.context().request.post(correctionUrl,{headers:{origin:publicUrl.origin},form:correction})).status(),200);
   await second.goto(new URL("/diagnostico",publicUrl).href);
   await second.getByText(/Álgebra teste: Não avaliado/).waitFor();
   // Simulate budget expiry with injected clock and a distinct goal/learner with fresh families.
   const extraGoal=(await pool.query(`INSERT INTO student_goal(user_id,matrix_id,target_date) VALUES($1,$2,'2030-01-01') RETURNING id`,[ids[1],matrix])).rows[0].id;
   await pool.query('INSERT INTO student_goal_skill(goal_id,matrix_id,skill_id) VALUES($1,$2,$3)',[extraGoal,matrix,skill]);
   const now=new Date('2030-01-01T00:00:00Z');
   const started=await diagnosticOperation(pool,ids[1],{goal:extraGoal,operation:'start'},now);
   assert.equal(started.session?.remainingSeconds,1200);
   const expired=await diagnosticOperation(pool,ids[1],{goal:extraGoal,operation:'read'},new Date(now.getTime()+1200000));
   assert.equal(expired.session?.status,'finished');assert.equal(expired.report?.[0].estimatedMastery,null);
   assert.deepEqual(pageErrors,[]);
  }finally{await browser.close();}
 }finally{
  if(server.listening)await new Promise<void>(resolve=>{server.close(()=>resolve());server.closeAllConnections();});
  await pool.end();
  try{await admin.query("DROP DATABASE IF EXISTS "+database);}finally{await admin.end();}
 }
});
