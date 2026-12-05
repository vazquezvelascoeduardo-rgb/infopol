# ISPC compartit amb l’app

La web i l’app consulten les mateixes taules de Supabase: `ispc_topics`, `ispc_questions` i `ispc_documents`. Les importacions de contingut s’han de fer en aquest banc únic: no cal duplicar preguntes ni publicar una nova versió per actualitzar el banc.

L’entrada és `Tests → ISPC → Mòdul → Assignatura`. Els set mòduls segueixen el catàleg de l’app. Els reculls del mòdul 1 inclouen cerca, originals i annexos. Es mantenen l’autorització ISPC i les polítiques privades del servidor; cal entrar amb el mateix compte autoritzat.

Les opcions ISPC mantenen l’ordre original, també amb dues o tres alternatives. Les preguntes es barregen i les correccions mostren l’explicació, com a l’app. Les consultes administratives no bloquegen la càrrega del banc d’estudi.

Validació: `node scripts/test-ispc.mjs` i `npm run build`. Comprovació del servidor amb rol autenticat autoritzat: 26 assignatures, 6 reculls i 65 preguntes a la UF 2.1 el 5 de desembre de 2026.
