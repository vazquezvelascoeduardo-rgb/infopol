# ISPC compartit amb l’app

La web i l’app consulten les mateixes taules de Supabase: `ispc_topics`, `ispc_questions` i `ispc_documents`. Les importacions de contingut s’han de fer en aquest banc únic: no cal duplicar preguntes ni publicar una nova versió per actualitzar el banc.

L’entrada és `Tests → ISPC → Mòdul → Assignatura`. Els set mòduls segueixen el catàleg de l’app. Els reculls del mòdul 1 inclouen cerca, originals i annexos. Es mantenen l’autorització ISPC i les polítiques privades del servidor; cal entrar amb el mateix compte autoritzat.

Les persones autoritzades també tenen una entrada directa `ISPC` al menú principal d’escriptori i de mòbil, tant al mode Campus com al mode Operativa. Acadèmia i les seves pantalles Estudiar/Practicar/Repassar ofereixen el mateix accés. La visibilitat consulta `ispc_access` amb la sessió actual, sense llistes de correus al navegador; es revalida en recuperar el focus i cada 30 segons. El banc continua validant l’autorització al servidor.

Les opcions ISPC mantenen l’ordre original, també amb dues o tres alternatives. Les preguntes es barregen i les correccions mostren l’explicació, com a l’app. Les consultes administratives no bloquegen la càrrega del banc d’estudi.

Validació: `node scripts/test-ispc.mjs` i `npm run build`. Comprovació del servidor amb rol autenticat autoritzat: 26 assignatures, 6 reculls i 65 preguntes a la UF 2.1 el 5 de desembre de 2026.
