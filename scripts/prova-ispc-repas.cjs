// Recorregut complet amb un compte i preguntes fictícies.
const { createRequire } = require('node:module');
const assert = require('node:assert/strict');
const { chromium } = createRequire(process.argv[2])('playwright');
const { mkdirSync } = require('node:fs');
(async () => {
  const browser = await chromium.launch({ headless: true, channel: 'msedge' });
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    const user = { id: '00000000-0000-0000-0000-000000000001', email: 'prova@example.invalid', role: 'authenticated', aud: 'authenticated', app_metadata: {}, user_metadata: {} };
    const expires = Math.floor(Date.now()/1000)+3600;
    const token = ['eyJhbGciOiJIUzI1NiJ9', Buffer.from(JSON.stringify({ sub:user.id, exp:expires, role:'authenticated' })).toString('base64url'), 'prova'].join('.');
    let authorized = true;
    const remote = new Map();
    remote.set('ispc-prova-altre', { user_id:user.id, question_id:'ispc-prova-altre', topic_slug:'ispc-2-1', pending:true, answered_at:1 });
    await context.route(/https:\/\/[^/]+\.supabase\.co\//, async route => {
      const request = route.request(), url = new URL(request.url());
      let data = [];
      if (url.pathname.endsWith('/auth/v1/user')) data = user;
      else if (url.pathname.endsWith('/ispc_access')) data = authorized ? [{ user_id:user.id, active:true, email:user.email }] : [];
      else if (url.pathname.endsWith('/ispc_topics')) data = [{ slug:'ispc-1-6', title:'1.6 Història de prova', module:'Mòdul 1', question_count:2, source_count:1 }];
      else if (url.pathname.endsWith('/ispc_questions')) data = [
        { id:'ispc-prova-a', text:'Pregunta fictícia?', options:['Correcta','Incorrecta','Alternativa C','Alternativa D'], correct:0, explanation:'Explicació fictícia.' },
        { id:'ispc-prova-b', text:' PREGUNTA FICTÍCIA! ', options:['Correcta','Incorrecta','Alternativa C','Alternativa D'], correct:0, explanation:'Explicació fictícia.' },
      ];
      else if (url.pathname.endsWith('/rpc/ispc_save_review')) {
        for (const row of request.postDataJSON().entries) if (!remote.has(row.question_id) || row.answered_at > remote.get(row.question_id).answered_at) remote.set(row.question_id,row);
        data = null;
      } else if (url.pathname.endsWith('/ispc_review')) {
        const slug = url.searchParams.get('topic_slug')?.slice(3);
        data = [...remote.values()].filter(r => r.topic_slug === slug);
      }
      await route.fulfill({ status:200, contentType:'application/json', body:JSON.stringify(data) });
    });
    await context.addInitScript(({user,token,expires}) => {
      localStorage.setItem('infopol-auth', JSON.stringify({ access_token:token, refresh_token:'prova', expires_at:expires, expires_in:3600, token_type:'bearer', user }));
    }, {user,token,expires});
    const page = await context.newPage(), errors=[];
    page.on('pageerror', e => errors.push(e.message));
    const base = process.env.ISPC_TEST_URL || 'http://127.0.0.1:4191';
    const output = 'C:/Users/edugu/Codex/Revisio_duplicats_UF16_20261212';
    mkdirSync(output,{ recursive:true });
    await page.goto(base + '/ispc?modul=1');
    await page.getByRole('link',{ name:/Repassa les fallades/ }).waitFor();
    await page.screenshot({path:output+'/cataleg-mobil.png',fullPage:true});
    await page.goto(base + '/ispc/ispc-1-6?n=totes&mode=study');
    await page.getByText('Incorrecta',{exact:true}).click();
    await page.getByRole('button',{name:'Acabar',exact:true}).click();
    await page.waitForFunction(() => Object.keys(localStorage).some(k => k.startsWith('ip.ispc.review.v1.') && JSON.parse(localStorage[k])['ispc-prova-a']?.pending));
    await page.goto(base + '/ispc/ispc-1-6?vista=fallades');
    await page.getByRole('button',{name:'Comença el test',exact:true}).waitFor();
    await page.screenshot({path:output+'/repas-configuracio.png',fullPage:true});
    await page.getByRole('button',{name:'Comença el test',exact:true}).click();
    await page.getByText('Correcta',{exact:true}).click();
    await page.getByRole('button',{name:'Acabar',exact:true}).click();
    await page.goto(base + '/ispc/ispc-1-6?vista=fallades');
    await page.getByRole('heading',{name:'Cap fallada pendent en aquesta UF'}).waitFor();
    await page.screenshot({path:output+'/repas-complet.png',fullPage:true});
    assert.equal(remote.get('ispc-prova-a').pending,false);
    assert.equal(remote.get('ispc-prova-altre').pending,true);
    assert.equal(await page.evaluate(() => JSON.stringify(localStorage).includes('Pregunta fictícia')),false);
    authorized=false;
    await page.goto(base + '/ispc/ispc-1-6?vista=fallades');
    await page.getByText(/El teu compte no té autorització/).waitFor();
    assert.deepEqual(errors,[]);
    console.log('OK: vista mòbil, pregunta única, fallada desada, repàs, encert resolt, UF separades i accés revocat.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode=1; });
