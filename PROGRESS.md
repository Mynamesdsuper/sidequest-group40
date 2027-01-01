# SideQuest – Registro di avanzamento

Come usare questo file: vedi "Progress log rules" in `CLAUDE.md` (§9b). Le voci si scrivono **in italiano**.
Le voci più recenti vanno IN CIMA alla propria sezione. Non modificare mai le sezioni degli altri membri.
Ogni titolo di voce ha data **e ora** (`AAAA-MM-GG HH:MM`): il PDF della storia del progetto ordina le voci in base a quelle.

## Setup (sessione sul laptop)

### 2026-11-17 18:32 · SETUP · feat(scripts): direttive del coordinatore (`npm run directive`)
- **Cosa:** aggiunto `scripts/directive.mjs`: il coordinatore (P3) crea issue GitHub con label `type:directive` per P1, P2, P3 o tutti (titolo, testo, scadenza, task collegato, priorità; opzioni `--dry-run` e `--list`). `deps --mine Px` ora termina con l'elenco delle direttive aperte. Create le label `type:directive` e `priority:high`. `CLAUDE.md` (nuova sezione 3b) fa sì che la sessione Claude Code di ogni membro le elenchi e le rispetti; contano solo le issue scritte dal coordinatore, perché il repository è pubblico. Aggiornati guide, pagina Start-here, CONTRIBUTING e un template di issue; PDF rigenerati.
- **Perché:** Domenico vuole assegnare istruzioni a tutti dalla propria sessione. Le issue danno notifica, assegnazione, storico e un posto dove confermare, senza strumenti nuovi; il controllo sull'autore impedisce a estranei di iniettare istruzioni. Le direttive non possono scavalcare le regole di ownership, di gating o di sicurezza.
- **File:** `scripts/directive.mjs`, `scripts/deps.mjs`, `scripts/create-issues.mjs`, `package.json`, `CLAUDE.md`, `CONTRIBUTING.md`, `.github/ISSUE_TEMPLATE/directive.md`, `docs/guides/*`, `docs/plan/START-HERE.md`.
- **Come verificare:** `npm run directive -- --to P3 --title test --dry-run`; create e chiuse due issue di prova (#49, #50); `npm run directive -- --list P3` ha elencato la #50 (l'indice di ricerca di GitHub ha qualche secondo di ritardo).
- **Prossimi passi:** funziona per tutti solo dopo il merge della PR #47 (gli script e `CLAUDE.md` sono su quel branch).
- **Commit/PR:** PR #47.

### 2026-11-17 18:12 · SETUP · docs(plan): pagina Start-here (cosa fa ogni membro adesso) + PDF
- **Cosa:** aggiunti `docs/plan/START-HERE.md` e il suo PDF: le azioni di questa settimana per tutti (invito, strumenti, Starter prompt 1, review della PR #47, kickoff), i primi task e le date di P1, P2 e P3, l'agenda del kickoff (lunedì 23 novembre), le date chiave, le regole e i comandi. Collegata dal README.
- **Perché:** Domenico ha chiesto un breve documento di passaggio di consegne da dare a Vincenzo e Matteo, così che tutti e tre partano nell'ordine giusto.
- **File:** `docs/plan/START-HERE.md`, `docs/plan/SideQuest_Group40_Start_Here.pdf`, `README.md`.
- **Come verificare:** aprire il PDF (5 pagine); le date coincidono con `npm run deps -- --all`.
- **Prossimi passi:** merge della PR #47 dopo l'approvazione di un code owner.
- **Commit/PR:** PR #47.

### 2026-11-17 18:06 · CLEANUP · chore(plan): aggiunto il task CLEANUP prima di REL-RC
- **Cosa:** aggiunto il task `CLEANUP` (P3, 2027-02-28, milestone M7, bloccato da STABILIZE, DOC-TRACE, DOC-GIT) e reso `REL-RC` dipendente da esso. Rimuove dal repository finale le tracce di Claude Code: i file (`CLAUDE.md`, i riferimenti in README, CONTRIBUTING, piano, guide, template) e la storia (i trailer dei commit). Aggiornati `tasks.json`, `task-details.json`, `PLAN.md` (checklist di rilascio, rischi, grafo, Gantt, piano di P3), la guida P3 e i PDF.
- **Perché:** Domenico vuole consegnare un prodotto senza quelle tracce, ma il team ha bisogno di `CLAUDE.md` e degli starter prompt fino alla fine; inoltre riscrivere la storia richiede un force-push (togliendo temporaneamente la branch protection) e un nuovo clone da parte di tutti: quindi si fa una volta sola, tardi, dopo DOC-GIT (decisione: opzione A).
- **File:** `docs/plan/tasks.json`, `docs/plan/task-details.json`, `docs/plan/PLAN.md`, `docs/plan/*.pdf`, `docs/guides/P3-domenico-panaro.*`.
- **Come verificare:** `node scripts/validate-plan.mjs` → "Plan OK: 47 tasks, no cycles, 0 warning(s)"; `npm run deps -- REL-RC` elenca CLEANUP tra i blocchi.
- **Prossimi passi:** creare la issue su GitHub (`npm run issues:sync -- --refresh-bodies`) e ottenere l'approvazione di Vincenzo o Matteo per fare il merge di questa PR (branch protection).
- **Commit/PR:** PR #47.

### 2026-11-17 17:59 · SETUP · chore(repo): verifica finale e passaggio di consegne (sessione di setup CONCLUSA)
- **Cosa:** eseguiti i controlli del §13 del prompt di setup. Evidenze:
  1. Perimetro: clone pulito di `develop` in una cartella temporanea → `ls backend frontend e2e docker` = "No such file or directory" per tutte e quattro; `git ls-files | grep -E "\.ts$|ci\.yml|sonar\.yml|Dockerfile|docker-compose|\.env"` = vuoto; `.github/workflows` = `deps-labeler.yml`, `plan.yml`. Nello stesso clone `npm ci` → "found 0 vulnerabilities" e `npm run deps -- --mine P1` funziona (prossimo task S0-ASSUMPTIONS).
  2. `node scripts/validate-plan.mjs` → "Plan OK: 46 tasks, no cycles, 0 warning(s)".
  3. `node scripts/deps.mjs --all` → 1 DONE (SETUP), 5 READY (SCAFFOLD, S0-ASSUMPTIONS, S0-DATAMODEL, S0-API, S0-EVENTS), 40 BLOCKED con i loro blocchi (es. R01 ← SCAFFOLD); `deps R01` esce con codice 1.
  4. Workflow `plan`: completato con successo su `develop`; `deps-labeler` eseguito alla chiusura della issue SETUP: successo.
  5. `docs/design/scaffold-spec.md` generato copiando alla lettera il prompt: §4 + §4.1, §6.1–§6.3, §6.5, §7, estratto ci/sonar del §9 passo 7, checklist di SCAFFOLD.
  6. GitHub: 9 milestone, 77 label, 46 issue ciascuna con i link "Blocked by" e una label di stato, 2 inviti da collaboratore in attesa, `develop` branch di default, board https://github.com/users/Mynamesdsuper/projects/1. La branch protection è applicata DOPO questo commit (dopo nessuno può più fare push diretti, nemmeno l'admin), quindi la sua rilettura non è in questo registro: vedi il messaggio di consegna ed esegui `gh api repos/Mynamesdsuper/sidequest-group40/branches/develop/protection`.
  7. PDF rasterizzati e controllati: il PDF del piano contiene il grafo delle dipendenze (pagina orizzontale) e il diagramma di Gantt, entrambi renderizzati.
  8. `git log -p | grep -i -E "secret|password|token"` → solo testo di documentazione (regole, esempi); nessun segreto reale.
- **Perché:** §13 del prompt di setup: dimostrare che il setup è completo e nel perimetro prima di passare le consegne.
- **File:** solo `PROGRESS.md`.
- **Come verificare:** ripetere i comandi sopra su un clone pulito.
- **Prossimi passi:** (a) Matteo (`reverinn`) e Vincenzo (`vincenzolubrano05`) devono accettare gli inviti da collaboratore; (b) mandare loro i PDF delle guide; (c) call di kickoff dello Sprint 0 lunedì 23 novembre; (d) P3 inizia SCAFFOLD con lo Starter prompt 1 e poi il 2; (e) SonarCloud più avanti (SONAR-SETUP). Scostamenti: aggiunti `task-details.json` e `scripts/lib.mjs`; PLAN e guide generati da uno script usa-e-getta non versionato; `git push` ha richiesto un credential helper locale perché in cache c'era un secondo account GitHub; l'elemento della board per la issue #24 è collegato ma non compare in `gh project item-list` (un difetto di elencazione, non bloccante).
- **Commit/PR:** #120.

### 2026-11-17 17:59 · SETUP · chore(github): label, milestone, issue, collaboratori, board
- **Cosa:** push di `main`, creato `develop` (branch di default), impostazioni del repo (wiki disattivata, squash e merge commit attivi, rebase disattivato, cancellazione automatica dei branch, suggerimento di aggiornare i branch). `create-issues.mjs` ha creato 77 label, 9 milestone e 46 issue (idempotente: una seconda esecuzione non ha creato nulla), invitato i 2 collaboratori, creato la board pubblica del progetto con i campi Owner e Window end, chiuso la issue SETUP e sincronizzato le label di stato.
- **Perché:** il piano deve vivere su GitHub perché `deps.mjs` possa regolare l'avvio dei lavori (gating); le issue di Domenico sono già assegnate a lui, gli altri se le auto-assegnano con lo Starter prompt 1.
- **File:** nessuno nel repo (configurazione GitHub); `docs/plan/task-details.json` alimenta il testo delle issue.
- **Come verificare:** `npm run deps -- --all`; `gh issue list --label task:R01`.
- **Prossimi passi:** verifica finale e branch protection.
- **Commit/PR:** il commit di verifica sopra.

### 2026-11-17 17:42 · SETUP · ci: CODEOWNERS, template di PR e issue, workflow plan e deps-labeler
- **Cosa:** aggiunti `CODEOWNERS` (ogni percorso ha un owner più un revisore di riferimento; le eccezioni sui singoli file in fondo), il template delle PR, tre template di issue e solo due workflow: `plan.yml` (il job `plan` esegue `validate-plan.mjs`) e `deps-labeler.yml` (ricalcola `status:blocked`/`status:ready` quando una issue viene chiusa o riaperta).
- **Perché:** il controllo dell'ownership e la regola di gating devono funzionare dal primo giorno. `ci.yml` e `sonar.yml` NON sono stati creati: appartengono al task SCAFFOLD (regola di perimetro §0.1).
- **File:** `.github/CODEOWNERS`, `.github/pull_request_template.md`, `.github/ISSUE_TEMPLATE/*`, `.github/workflows/plan.yml`, `.github/workflows/deps-labeler.yml`.
- **Come verificare:** `ls .github/workflows` mostra esattamente due file; dopo il push, l'esecuzione di `plan` è verde su GitHub.
- **Prossimi passi:** push di `main`, creazione di `develop`, impostazioni del repo, label, milestone, issue, collaboratori, board, protezione.
- **Commit/PR:** questo commit.

### 2026-11-17 17:42 · SETUP · docs(plan): piano generale, tre guide personali e i loro PDF
- **Cosa:** scritti `PLAN.md` (15 sezioni, compresi il grafo delle dipendenze e il diagramma di Gantt in Mermaid generati da `tasks.json`), le guide P1/P2/P3 (perimetro, preparazione del computer, piano passo per passo, consegne reciproche, flusso di lavoro, Definition of Done, tecnologie da saper spiegare, preparazione all'esame, i quattro starter prompt alla lettera) e prodotti 4 PDF con `render-pdf.mjs`.
- **Perché:** ogni membro ha bisogno di una guida personale autosufficiente; il PDF del piano è la visione d'insieme condivisa. Le parti derivate dai task (grafo, Gantt, piani per persona, consegne) sono state generate da uno script usa-e-getta tenuto fuori dal repo: se `tasks.json` cambia vanno modificate a mano (lo script non è versionato di proposito, perché il setup ammetteva solo quattro script).
- **File:** `docs/plan/PLAN.md`, `docs/plan/SideQuest_Group40_Master_Plan.pdf`, `docs/guides/P*-*.md`, `docs/guides/P*-*.pdf`.
- **Come verificare:** PDF controllati a vista rasterizzando le pagine: grafo su pagina orizzontale, Gantt leggibile, tabelle delle guide non tagliate. `npm run pdf:plan` e `npm run pdf:guides` rigenerano i PDF.
- **Prossimi passi:** configurazione GitHub (`.github/`), label, milestone, issue.
- **Commit/PR:** questo commit.

### 2026-11-17 17:42 · SETUP · chore(plan): tasks.json, team.json, milestone e script di pianificazione
- **Cosa:** aggiunti `docs/plan/tasks.json` (46 task, esattamente come nel prompt di setup §8.3), `team.json` (i login GitHub reali), `milestones.json`, `task-details.json` (checklist di accettazione, file e ID E2E per ogni task) e gli script `validate-plan.mjs`, `deps.mjs`, `create-issues.mjs`, `render-pdf.mjs` (+ `lib.mjs`), più il `package.json` della root (+ lockfile; solo dipendenze di sviluppo `marked`, `playwright`, `mermaid` per i PDF).
- **Perché:** la regola di gating ("si inizia un task solo quando i suoi blocchi sono mergiati") ha bisogno di dati leggibili da una macchina e di un controllore; gli script sono `.mjs` per Node e funzionano su Windows, macOS e Linux. `task-details.json` è un'aggiunta rispetto al prompt: tiene le lunghe checklist delle issue fuori dallo script.
- **File:** `docs/plan/*.json`, `scripts/*.mjs`, `package.json`, `package-lock.json`.
- **Come verificare:** `node scripts/validate-plan.mjs` stampa "Plan OK: 46 tasks, no cycles, 0 warning(s)"; una dipendenza temporanea SETUP→SCAFFOLD lo ha fatto fallire con "dependency cycle" e codice di uscita 1.
- **Prossimi passi:** PLAN.md, guide e PDF; poi label, milestone e issue su GitHub.
- **Commit/PR:** questo commit.

### 2026-11-17 17:42 · SETUP · docs(repo): CLAUDE.md, CONTRIBUTING, README, struttura INGSW, catalogo E2E
- **Cosa:** aggiunte le regole per Claude Code (`CLAUDE.md`, comprese le regole del registro di avanzamento), la guida a git, review e Definition of Done (`CONTRIBUTING.md`), un breve `README.md` (stato: solo setup, scaffold in attesa: task SCAFFOLD), `docs/ingsw/README.md` (i capitoli previsti con owner e scadenze, senza i file dei capitoli), il catalogo dei 12 test E2E e un template per le note delle riunioni.
- **Perché:** dicono a ogni membro (e a ogni sessione di Claude Code) cosa può toccare e come lavorare, senza alcun codice applicativo (regola di perimetro §0.1).
- **File:** `CLAUDE.md`, `CONTRIBUTING.md`, `README.md`, `docs/ingsw/README.md`, `docs/tecweb/e2e-catalogue.md`, `docs/meetings/TEMPLATE.md`.
- **Come verificare:** aprire i file; `grep -c "E2E-" docs/tecweb/e2e-catalogue.md`.
- **Prossimi passi:** dati del piano (`tasks.json`) e script di pianificazione.
- **Commit/PR:** questo commit.

### 2026-11-17 17:32 · SETUP · docs(design): modello dei dati, contratti dei moduli, eventi realtime, specifica dello scaffold
- **Cosa:** scritte le bozze PROPOSED `data-model.md` (tabelle + diagramma ER in Mermaid), `module-contracts.md` (port, API pubbliche, eventi di dominio, superficie REST prevista) e `realtime-events.md`. Generato `scaffold-spec.md` come copia alla lettera di §4/§4.1, §6.1–§6.3, §6.5, §7, della parte ci/sonar del §9 passo 7 e della checklist di SCAFFOLD del prompt di setup (con uno script usa-e-getta, perché la copia fosse esatta).
- **Perché:** i contratti si congelano nello Sprint 0; la specifica dello scaffold permette di fare il task SCAFFOLD più tardi senza che questa sessione sul laptop scriva codice (regola di perimetro §0.1). Le firme sono solo in Markdown: nessun file `.ts`.
- **File:** `docs/design/data-model.md`, `docs/design/module-contracts.md`, `docs/design/scaffold-spec.md`, `docs/api/realtime-events.md`.
- **Come verificare:** `grep -n "^### 6\.\|^### 7\." docs/design/scaffold-spec.md`; `find . -name "*.ts"` non restituisce nulla.
- **Prossimi passi:** documenti della root (CLAUDE.md, CONTRIBUTING, README), poi i file del piano.
- **Commit/PR:** questo commit.

### 2026-11-17 17:31 · SETUP · docs(reference): requisiti, assunzioni A-01..A-26, ADR 0001-0006
- **Cosa:** scritte la parafrasi dei requisiti (R01–R12 con owner e ID dei task), le 26 assunzioni di dominio (tutte PROPOSED) e sei ADR brevi.
- **Perché:** sono l'unica fonte di verità su cui i tre membri costruiranno; lo Sprint 0 le ratifica (task S0-ASSUMPTIONS). L'ADR 0006 registra la regola di allineamento al corso (di default gli strumenti visti a lezione, altrimenti una motivazione scritta).
- **File:** `docs/reference/requirements.md`, `docs/decisions/assumptions.md`, `docs/decisions/adr/0001..0006-*.md`.
- **Come verificare:** `ls docs/decisions/adr` mostra sei file; `grep -c "^| A-" docs/decisions/assumptions.md` stampa 26.
- **Prossimi passi:** bozze di design (modello dei dati, contratti dei moduli, eventi realtime) e specifica dello scaffold.
- **Commit/PR:** questo commit.

### 2026-11-17 17:29 · SETUP · chore(repo): creazione del repository e file di configurazione di base
- **Cosa:** creato il repository pubblico `Mynamesdsuper/sidequest-group40`, clonato in locale, rinominato il branch iniziale in `main`, aggiunti `.gitignore`, `.gitattributes`, `.editorconfig`, questo registro e una copia del prompt di setup in `docs/plan/setup-prompt.md`.
- **Perché:** passo 1 del setup (vedi `docs/plan/setup-prompt.md` §0.1 e §9). La sessione è solo documentazione e pianificazione: nessun codice applicativo (regola di perimetro §0.1). I fine riga LF sono forzati per lavorare su sistemi diversi.
- **File:** `.gitignore`, `.gitattributes`, `.editorconfig`, `PROGRESS.md`, `docs/plan/setup-prompt.md`.
- **Come verificare:** `git log --oneline` mostra il commit; `gh repo view Mynamesdsuper/sidequest-group40`.
- **Prossimi passi:** documenti di riferimento (requisiti, assunzioni, ADR), poi documenti di design.
- **Commit/PR:** primo commit su `main`.

## P1 – Vincenzo Pio Lubrano

### 2027-01-01 19:57 · R02, R07 · fix(missions): correzioni della review di Matteo sulla #116
- **Cosa:**
  - **Bug da 500 di R07:** cancellare una bozza RESTRICTED con qualcuno nella lista di accesso dava 500, perché la chiave esterna `MissionAccesses → Missions` è RESTRICT. Ora `remove` cancella prima le righe di accesso, nella stessa transazione. C'è un test di integrazione che prima falliva con 500.
  - **`PROGRESS.md`:** rimesse le tre voci di P3 (29/12 20:40, 20:41, 20:42) che un mio merge precedente aveva perso. Nel nuovo merge di `develop` ho tenuto tutte le voci di entrambe le parti, controllando titolo per titolo.
  - **Gli 8 punti minori:**
    1. i campi del team si disattivano quando il tipo non è TEAM;
    2. le categorie mostrano un errore con Retry;
    3. un nome del luogo senza punto chiede il punto;
    4. il pannello degli accessi ha uno stato di errore e non aggiunge finché la lista non c'è;
    5. il messaggio dopo "Remove" tiene conto dell'invito (MA1) e la lista si ricarica dal server;
    6. "Le mie missioni" ha "Show more";
    7. la mappa normalizza la longitudine con `wrap()`;
    8. il dettaglio annulla la richiesta precedente.
- **Perché:**
  - **Il 500:** il bug l'avevo introdotto in R07 non pensando alle bozze RESTRICTED.
  - **Le voci di P3:** nel merge del 30/12 avevo tenuto "la mia versione" di `PROGRESS.md` perché il file sembrava uguale. Non lo era: il controllo andava fatto voce per voce.
- **File:** `backend/src/modules/missions/services/`, `backend/tests/integration/mission-access.test.ts`, `frontend/src/app/features/missions/`, `frontend/src/app/shared/map/map-picker.ts`, `PROGRESS.md`.
- **Come verificare:** backend `npm test` (329 verdi); frontend `npm run lint`, `npm test` (69 verdi, 4 nuovi) e `npm run build`; e2e `npx playwright test` (18 verdi).
- **Prossimi passi:** nuova review di Matteo; il merge solo dopo il sì di Domenico sulla #115.
- **Commit/PR:** #116

### 2026-12-30 13:28 · R01 · fix(users): sospensione con un solo UPDATE, evento pubblicato una volta
- **Cosa:** `UserRepository.setStatus` sospende con un solo `UPDATE … SET status = 'SUSPENDED', tokenVersion = tokenVersion + 1 WHERE id = ? AND status <> 'SUSPENDED'`. Solo la richiesta che cambia davvero la riga pubblica `user.sessions.revoked`.
- **Perché:** l'aveva segnalato Domenico nella review della #101, e l'avevo promesso nella #105. Il codice di prima leggeva lo stato, controllava e poi scriveva: con due sospensioni nello stesso istante entrambe leggevano ACTIVE, quindi `tokenVersion` saliva di 2 e l'evento partiva due volte. Ora decide il database, perché l'`UPDATE` condizionato cambia la riga una volta sola.
- **File:** `backend/src/modules/users/services/user.repository.ts`, `backend/tests/integration/session-revocation.test.ts`.
- **Come verificare:** `npm test`: 309 verdi. Il test nuovo lancia 5 sospensioni in parallelo e si aspetta 1 evento e `tokenVersion + 1`. Con il codice vecchio fallisce 3 volte su 3.
- **Prossimi passi:** nessuno.
- **Commit/PR:** 68bba7f · #118

### 2026-12-30 13:24 · R07 · feat(missions): visibilità ristretta, lista di accesso ed E2E-04
- **Cosa:**
  - **Backend:** `MissionAccessService`, collegato come `MissionAccessPort` in `register()`, e i tre endpoint dell'autore: `GET`, `POST` e `DELETE /missions/{id}/access`. Codici `MISSION_NOT_RESTRICTED` e `ALREADY_GRANTED`; eventi `mission.access.granted` e `revoked`.
  - **Frontend:**
    - il pannello "Who can see it" nel dettaglio, solo per l'autore di una missione RESTRICTED;
    - la pagina "Mission not found" per il 404;
    - la correzione di un bug di R02: dopo "Duplicate" la pagina mostrava ancora la missione vecchia.
  - **Test e documenti:** E2E-04 ed E2E-02b; la tracciabilità `docs/ingsw/05-traceability/P1.md` (R01, R02, R07); la tabella del README (R01, R02 e R07 "done").
- **Perché:**
  - **A-16:** chi non è nella lista riceve **404** da ogni endpoint, con lo stesso corpo di una missione che non esiste, così non capisce che esiste.
  - **Il modello dei dati** vuole che le righe di accesso si scrivano solo con `grant` e `revoke` della porta. Per questo anche gli endpoint dell'autore passano da lì, e gli eventi partono da un solo punto, solo quando una riga cambia davvero.
  - **MA1:** togliere l'accesso MANUAL lascia quello di un invito (INVITE).
  - **La porta** serve a Domenico per R08 (`getPort('missionAccess')`).
  - **Il bug di "Duplicate":** Angular riusa lo stesso componente quando cambia solo l'id, quindi `ngOnInit` non ripartiva. Ora il caricamento segue l'id con un `effect`.
- **File:** `backend/src/modules/missions/` (`services/mission-access.service.ts`, repository, dto, controller, routes, `index.ts`, OpenAPI, README), `backend/tests/integration/mission-access.test.ts`, `frontend/src/app/features/missions/` (`mission-access-panel.ts`, dettaglio), `e2e/tests/p1-e2e-04-restricted-mission.spec.ts`, `docs/ingsw/05-traceability/P1.md`, `README.md`.
- **Come verificare:**
  - backend `npm test`: 327 verdi (17 nuovi);
  - frontend `npm run lint`, `npm test` (65) e `npm run build`;
  - e2e `npx playwright test`: 18 verdi.
  - Il test di "Duplicate" fallisce senza la correzione e passa con la correzione.
- **Prossimi passi:**
  - **Ricerca e mappa (R03):** devono applicare la stessa regola. L'E2E-04 verrà esteso lì.
  - **Merge:** dopo la #116.
- **Commit/PR:** 5e838fc · #117

### 2026-12-30 13:09 · R02 · fix(missions): marker della mappa visibile, E2E-02 più severo, screenshot
- **Cosa:** il marker di Leaflet era un'immagine rotta, si vedeva solo il testo "Marker". Ora `fixDefaultIcon` imposta `L.Icon.Default.imagePath` a `/assets/leaflet/`. L'E2E-02 controlla che l'immagine del marker sia caricata davvero (`naturalWidth > 0`). Aggiunti gli screenshot delle tre pagine a 1280 e 360 px in `docs/tecweb/img/`, per la PR.
- **Perché:** quando `imagePath` non è impostato, Leaflet lo ricava dal suo CSS, che la build sposta: il percorso indovinato è sbagliato. Il test di prima contava solo l'elemento `<img>`, che esiste anche quando l'immagine è rotta, quindi non poteva accorgersene. L'errore si è visto negli screenshot. Prima della correzione l'E2E nuovo fallisce, dopo passa.
- **File:** `frontend/src/app/shared/map/leaflet-setup.ts`, `e2e/tests/p1-e2e-02-create-publish-mission.spec.ts`, `docs/tecweb/img/r02-*.png`.
- **Come verificare:** `cd e2e && npx playwright test`: 14 verdi. Aprire `/missions/new` e cliccare sulla mappa: compare il segnaposto blu.
- **Prossimi passi:** nessuno.
- **Commit/PR:** 2fba882 · #116

### 2026-12-30 13:00 · R02 · feat(missions): pagine delle missioni, mappa ed E2E-02
- **Cosa:** il frontend di R02.
  - "Le mie missioni" (`/missions`).
  - Il modulo per creare e modificare una missione (`/missions/new` e `/missions/:id/edit`): obiettivi aggiungibili, riordinabili e rimovibili; tempo limite in minuti; dimensioni del team; la mappa per scegliere il luogo.
  - La pagina di dettaglio (`/missions/:id`), con i pulsanti del ciclo di vita che dipendono dallo stato (A-05) e la mappa con il marker.
  - Due componenti condivisi in `shared/map` (Leaflet + OpenStreetMap): `MapPicker` e `MapView`.
  - Nel backend, `GET /missions?mine=true`: le missioni dell'utente in ogni stato (contract-change #115).
  - Il test E2E-02.
- **Perché:**
  - **La lista:** l'autore deve ritrovare le sue bozze. La ricerca pubblica (R03) non le mostra mai, per questo serve `mine=true`. La PR va mergiata solo dopo l'accordo sulla #115.
  - **La mappa (A-22):** si sceglie il punto con un clic. Niente geocoding e niente GPS. Chi usa la tastiera scrive le coordinate nei campi accanto.
  - **Le risposte:** non tornano mai dal server, quindi in modifica un obiettivo ANSWER si rimanda con il suo id e senza risposta, e mantiene quella salvata.
  - **I controlli nel browser:** il modulo ripete le regole M1–M3 per dare subito il messaggio, ma l'autorità resta il backend. Gli errori del server (anche `MISSION_LOCKED` e `VERSION_CONFLICT`) compaiono accanto allo stesso campo.
- **File:** `frontend/src/app/features/missions/`, `frontend/src/app/shared/map/`, `e2e/tests/p1-e2e-02-create-publish-mission.spec.ts`, `backend/src/modules/missions/` (solo `mine=true`).
- **Come verificare:**
  - backend `npm test`: 310 verdi;
  - frontend `npm run lint`, `npm test` (63 verdi) e `npm run build`;
  - e2e `npx playwright test`: 14 verdi, l'E2E-02 su desktop e su mobile.
- **Prossimi passi:** accordo sulle #114 e #115; review della #113 e di questa PR; poi R07.
- **Commit/PR:** 862cd53 · #116

### 2026-12-30 12:50 · R02-BE · feat(missions): dominio, API REST, API pubblica e missioni demo
- **Cosa:** il backend delle missioni è completo.
  - Quattro classi di dominio pure: `MissionLifecycle` (A-05), `MissionRules` (M1–M3, O2), `EditPolicy` (A-06) e `VisibilityPolicy` (A-07, A-16).
  - `MissionRepository` e `MissionService`.
  - Nove endpoint: categorie, creazione, dettaglio, modifica, cancellazione, pubblicazione, chiusura, archiviazione e duplicazione.
  - L'API pubblica per gli altri moduli: `getMissionForParticipation`, `canView`, `listByAuthor` e `normalizeAnswer`.
  - Il seed `03-missions`: sei missioni demo di ogni tipo; quella di Alice ha l'ID già usato da `07-notifications`.
- **Perché:**
  - **Permessi:** sono controllati nel service, sempre nell'ordine "la vedi?" (se no 404, A-16) e poi "puoi farlo?" (se no 403).
  - **Segreti (A-07, O2):** nessun DTO copia `answerHash`. L'anteprima di una missione SECRET_TIMED non ha descrizione né obiettivi, e la posizione è arrotondata a circa 1 km.
  - **Modifiche (A-06):** il PATCH richiede la `version` letta, e la riga viene bloccata (FOR UPDATE) così un'accettazione non si infila tra il controllo e la scrittura.
  - **Sospensione (A-04):** il modulo ascolta `user.sessions.revoked` e, con `SUSPENDED`, chiude le missioni pubblicate dell'autore.
  - **Archiviazione:** il controllo "nessuno sta ancora giocando" non ha ancora un metodo nella porta di Matteo. C'è una strategia sostituibile (default "nessuno") e serve una contract-change con R04.
- **File:** `backend/src/modules/missions/` (domain, dto, services, controller, routes, index, OpenAPI, README), `backend/src/db/seeds/03-missions.ts`, `backend/tests/unit/missions-domain.test.ts`, `backend/tests/integration/missions.test.ts`.
- **Come verificare:** `cd backend && npm test`: 308 verdi (33 unit e 28 di integrazione nuovi, più i 24 delle tabelle), tre esecuzioni di fila; `/api/docs` mostra i percorsi di R02 come `done`.
- **Prossimi passi:** togliere la bozza dalla #113 per la review di Matteo; contract-change per il controllo dell'archiviazione e per la lista "Le mie missioni"; poi il frontend di R02 e l'E2E-02.
- **Commit/PR:** d21b7e4 · b54c263 · #113

### 2026-12-30 12:22 · R02-BE · feat(missions): migration, modelli e seed delle categorie
- **Cosa:** la migration `202612301230-missions-create-missions` crea le quattro tabelle del modulo come nel data model congelato: `Categories`, `Missions`, `Objectives` e `MissionAccesses`, con tutti i CHECK (M1–M5, O2, A-13), le chiavi esterne (RESTRICT, CASCADE solo Objective → Mission) e gli indici. Ci sono anche i modelli Sequelize: `Mission` ha `version: true`, cioè il blocco ottimistico di A-06. Il seed `02-categories` inserisce le sei categorie di A-23 con ID fissi.
- **Perché:** è la parte che serve a Matteo per iniziare R04 (direttiva #105: PR in bozza entro il 30/12). Creo subito anche `MissionAccesses` (A-16), anche se gli endpoint della lista sono di R07: così il controllo di visibilità delle missioni RESTRICTED funziona già da R02, e `invitations` (R08) trova la tabella pronta.
- **File:** `backend/src/db/migrations/202612301230-missions-create-missions.ts`, `backend/src/modules/missions/models/`, `backend/src/db/seeds/02-categories.ts`, `backend/tests/integration/missions-table.test.ts`.
- **Come verificare:** `cd backend && npm test`: 247 verdi, di cui 24 nuovi. Verificano che il database rifiuti ogni combinazione vietata, anche se un service dimenticasse un controllo.
- **Prossimi passi:** classi di dominio (ciclo di vita, regole di modifica), service, API REST e DTO, seed delle missioni demo.
- **Commit/PR:** a738901 · #113

### 2026-12-23 09:36 · R02-BE · chore: conflitti risolti e risposte a #102, #104, #105
- **Cosa:** risolti i conflitti in `PROGRESS.md` della #102 e di questo branch, nati dopo il merge della #101: ho tenuto tutte le voci, in ordine di ora. Applicata sulla #102 la nota di Domenico (i commenti delle due funzioni account dicono che pubblicano l'evento) e chiesto di riapprovarla. Risposto alla direttiva #105 (confermato il 28/12 per R02-BE, la #103 va bene) e alla contract-change #104 (d'accordo).
- **Perché:** il push dopo il merge toglie le approvazioni, quindi bisogna spiegare ai revisori cosa è cambiato. Sulla #104: cambia solo il selettore del pulsante "Log out" nel mio E2E-01, con lo stesso comportamento.
- **File:** `PROGRESS.md`; `docs/design/module-contracts.md` (nella #102).
- **Come verificare:** #102 di nuovo mergiabile; commenti su #102, #104 e #105.
- **Prossimi passi:** migration e modelli di R02-BE, poi la PR in bozza; una piccola PR per rendere atomica la sospensione (nota di Domenico sulla #101).
- **Commit/PR:** bca47c3 · 5a20104 · #102

### 2026-12-22 16:01 · #83 #98 · docs(design): contratti aggiornati per le funzioni account e per la revoca delle sessioni
- **Cosa:** aggiornati due documenti.
  - `module-contracts.md`: sei funzioni account di `users` usate solo da `auth`, con i loro tipi (#83); `auth.authenticateToken(token)` (#98); il nuovo evento nell'elenco.
  - `realtime-events.md`: riga di `user.sessions.revoked` (produttore `users`, abbonati `notifications` e `missions`) e handshake di Socket.IO che usa `authenticateToken`.
  - Nel README di `users`: l'avviso che `findAuthByEmail` e `getPasswordHash` restituiscono l'hash della password, quindi solo `auth` può usarle.
- **Perché:** la #83 (approvata da Domenico) chiedeva una PR di documentazione con "Closes #83", perché le funzioni erano già nel codice ma non nel documento congelato; è anche una richiesta della direttiva #91. La #98 richiede di aggiornare gli stessi due documenti. Una sola modifica evita due PR sullo stesso file.
- **File:** `docs/design/module-contracts.md`, `docs/api/realtime-events.md` (file condivisi, coperti da #83 e #98), `backend/src/modules/users/README.md`.
- **Come verificare:** confrontare i tipi del documento con `backend/src/modules/users/services/user.repository.ts` e l'evento con `backend/src/shared/events/domain-events.ts` (PR #101).
- **Prossimi passi:** mergiare dopo la #101 e dopo la conferma di Matteo sul campo `reason`; poi il codice di R02-BE.
- **Commit/PR:** a5c3328 · #102

### 2026-12-22 15:59 · #98 · feat(auth, users): authenticateToken ed evento user.sessions.revoked
- **Cosa:** `auth` espone `authenticateToken(token)`, cioè il controllo di `requireAuth` per un token che non arriva da un header HTTP (l'handshake di Socket.IO). Il metodo privato `Authenticator.viewerFor` è diventato pubblico, con il nuovo nome. `users` pubblica il nuovo evento `user.sessions.revoked { userId, reason }` dopo ognuno dei tre punti in cui cresce `tokenVersion`: logout (`LOGOUT`), cambio password (`PASSWORD_CHANGED`), sospensione (`SUSPENDED`).
- **Perché:** contract-change #98 di Matteo, approvata da Domenico e da me. Senza questa modifica R06A (gateway Socket.IO) avrebbe dovuto copiare la regola del token, e due copie di una regola di sicurezza finiscono per divergere. In più chi fa logout o viene sospeso resterebbe collegato in tempo reale (A-02, A-04). L'evento lo pubblica `users`, l'unico modulo che scrive `tokenVersion`, e solo dopo che la scrittura è riuscita: il Repository ora dice se ha davvero cambiato qualcosa. Una seconda sospensione o una riattivazione non pubblicano niente. Ho proposto io il campo `reason` (da confermare da Matteo): con `SUSPENDED` il modulo `missions` (R02) chiuderà le missioni pubblicate di chi viene sospeso, senza un secondo evento `user.suspended`.
- **File:** `backend/src/shared/events/domain-events.ts` (file condiviso, coperto dalla #98), `backend/src/modules/auth/{index.ts,services/authenticator.ts,README.md}`, `backend/src/modules/users/{index.ts,services/user.service.ts,services/user.repository.ts,README.md}`, `backend/tests/integration/session-revocation.test.ts`.
- **Come verificare:** `cd backend && npm test`: 192 verdi, di cui 9 nuovi (token valido, falso, dopo il logout, utente sospeso; un evento per ogni causa, nessun evento per la doppia sospensione, la riattivazione e il cambio di ruolo; l'evento arriva dopo la scrittura nel database).
- **Prossimi passi:** PR di documentazione su `module-contracts.md` e `realtime-events.md` (chiude #83 e #98); poi il codice di R02-BE.
- **Commit/PR:** 8453536 · #101 (mergiata il 22/12)

### 2026-12-22 15:54 · R02 · chore: messaggi al gruppo su #89, #98 e #100
- **Cosa:** d'accordo sulla contract-change #89 di Domenico (transizioni degli inviti dei team). D'accordo sulla #98 di Matteo, con l'impegno a scrivere il codice entro il 23/12 e la proposta del campo `reason`. Aperta la contract-change #100: un metodo `totalPoints(userIds)` sulla porta esistente `ParticipationQueryPort`, per i punti totali del profilo pubblico.
- **Perché:** richieste della direttiva #91. I punti totali (A-03) sono la somma di `PointsLedger` (A-12), che appartiene a `participations`. Con la porta (Strategy + Dependency Injection) `users` li legge senza import circolari e senza una colonna duplicata; finché R05 non la implementa, la porta risponde 0, come oggi.
- **File:** nessuno (solo GitHub).
- **Come verificare:** commenti su #89 e #98; issue #100.
- **Prossimi passi:** il codice della #98, poi la PR di documentazione che chiude #83 e #98.
- **Commit/PR:** #89 · #98 · #100

### 2026-12-22 15:50 · R02-BE · chore: avvio del backend delle missioni
- **Cosa:** aperto il branch `feature/R02-BE-missions` da `develop` (dopo il merge di R01 e di R10) e risposto alla direttiva #91 con le date di consegna.
- **Perché:** la direttiva #91 chiede di iniziare R02 entro il 22/12. Con la divisione decisa nella #94, R02-BE (modello `Missions`, ciclo di vita, blocco delle modifiche, API REST, seed) sblocca R04 di Matteo e la mia R07, mentre le pagine (R02) possono procedere in parallelo. `npm run deps -- R02-BE` dà READY.
- **File:** nessun file di codice ancora; il modulo `missions` contiene solo lo scheletro dello scaffold.
- **Come verificare:** il branch `feature/R02-BE-missions` su GitHub; il commento sulla #91.
- **Prossimi passi:** PR di R02-BE entro il 28/12 (in bozza appena ci sono migration e modelli); pagine e mappa (R02) entro l'1/1.
- **Commit/PR:** da aggiungere

### 2026-12-18 14:57 · R01 · feat(auth, profile, admin): frontend di R01 ed E2E-01 (R01, parte 3) — DONE
- **Cosa:** frontend completo di R01.
  - `core/auth`: `AuthService` con token e utente in signal e in `localStorage`, ripristinati al reload; `authInterceptor`, che su un 401 chiude la sessione e porta al login con `returnUrl`; `authGuard` e `adminGuard`.
  - Pagine: login, registrazione, "il mio profilo" (modifica, cambio password, logout), profilo pubblico, area admin (ricerca, filtro per stato, paginazione, sospendi/riattiva e promuovi/declassa con dialog di conferma).
  - E2E: implementata la fixture `loginAs` ed è stato aggiunto il test E2E-01.
- **Perché:** chiude R01 (issue #7). Gli errori del backend compaiono accanto ai campi: `details.fields` viene mappato sui nomi dei controlli. Il `returnUrl` accetta solo percorsi interni all'app, per evitare un open redirect dopo il login. Guard e menu nascondono solo le pagine: il backend ricontrolla sempre il ruolo, e lo verifica anche l'E2E (403 dall'API). Il profilo pubblico sta sotto `/profile`, che lo scaffold protegge con `authGuard`: nell'interfaccia serve quindi il login, mentre l'API resta aperta agli ospiti come da contratto. Corretto anche l'import deprecato di `express-rate-limit` (parte 1).
- **File:** `frontend/src/app/core/auth/*`, `frontend/src/app/features/{auth,profile,admin}/*`, `e2e/fixtures/auth.ts` (file condiviso: implementato solo il `TODO(R01, P1)` dello scaffold, firma invariata), `e2e/tests/p1-e2e-01-account-lifecycle.spec.ts`, `backend/src/modules/auth/auth.rate-limits.ts`.
- **Come verificare:**
  - `cd frontend && npm test` (32 test verdi), `npx ng lint`, `npx ng build`.
  - `cd e2e && npx playwright test`: 10 verdi, cioè E2E-01 ed E2E-01b su desktop e mobile, più lo smoke test.
  - `cd backend && npm test`: 153 verdi.
- **Prossimi passi:** merge in ordine #82 → #84 → questa PR, dopo l'approvazione della contract-change #83. Poi R02.
- **Commit/PR:** 906b03d · #85 (bozza); parti precedenti #82, #84

### 2026-12-18 14:46 · R01 · feat(users): profilo, profilo pubblico, funzioni admin e cambio password (R01, parte 2)
- **Cosa:** backend completo di `users`: `GET/PATCH /me`, `GET /users/{id}` (profilo pubblico), `GET /users` (lista e ricerca admin), `PATCH /users/{id}/status` e `/role`, più l'API pubblica del contratto (`getPublicProfile`, `findByNickname`, `getSummaries`). In `auth`: `PUT /me/password` e la pubblicazione dell'evento `user.registered`, che mancava nella parte 1.
- **Perché:** A-03 (email e nome completo visibili solo all'utente e agli admin; il mapper DTO copia solo i campi permessi) e A-04. La sospensione e il cambio password fanno +1 a `tokenVersion`, quindi l'utente viene disconnesso subito ovunque (A-02). Un admin non può sospendere o declassare se stesso (409 `CANNOT_CHANGE_SELF`), così la piattaforma non resta senza admin per errore. Il ruolo è ricontrollato anche nel service, non solo nella route (CLAUDE.md §4). Il cambio password sta in `auth` perché hash e token sono lì; per questo `users` espone anche `getPasswordHash` e `updatePasswordHash` (aggiunte alla contract-change #83). I punti totali del profilo vengono da una strategia `PointsReader`, che vale 0 finché R05 (P2) non fornisce la somma del `PointsLedger`. La chiusura delle missioni di un utente sospeso arriverà con R02, tramite l'evento `user.suspended` (contract-change ancora da aprire).
- **File:** `backend/src/modules/users/{index.ts,users.routes.ts,users.controller.ts,users.openapi.yaml,README.md}`, `users/domain/profile-policy.ts`, `users/dto/user.dto.ts`, `users/services/{user.service.ts,user.repository.ts}`, `backend/src/modules/auth/{auth.routes.ts,auth.controller.ts,index.ts,README.md}`, `auth/dto/auth.dto.ts`, `auth/services/auth.service.ts`, `backend/tests/unit/users-domain.test.ts`, `backend/tests/integration/users.test.ts`.
- **Come verificare:** `cd backend && npm test`: 153 test verdi, di cui 46 nuovi (unitari di `ProfilePolicy`; di integrazione per ogni endpoint, con i casi 401, 403, 404 e 409 e i campi `role` e `status` inviati dal client e ignorati). Poi `npm run dev` e `http://localhost:3000/api/docs`: tutti i 10 path di R01 risultano `done`.
- **Prossimi passi:** parte 3 (frontend, fixture `loginAs`, E2E-01, "Closes #7") entro il 30/12; merge delle parti 1 e 2 dopo l'approvazione della #83.
- **Commit/PR:** d8027b1 · #84 (bozza)

### 2026-12-18 14:31 · R01 · chore: contract-change #83, risposta alla direttiva #79, review della #77
- **Cosa:** pubblicata la contract-change #83 (funzioni account di `users` usate da `auth`). Risposto alla direttiva #79 con lo stato reale di R01 e il piano in tre PR (parte 2 entro il 22/12, parte 3 entro il 30/12), poi chiusa. Approvata la PR #77 (DOC-ARCH-DRAFT) con quattro note non bloccanti. D'accordo sulla contract-change #80, dopo aver verificato che la nuova regex email accetta tutte le email dei test di R01.
- **Perché:** l'API pubblica congelata di `users` non permetteva ad `auth` di creare account o di gestire `tokenVersion`; senza la #83 la PR #82 non può essere mergiata. La #79 chiedeva lo stato, una nuova data e la review della #77. Nella review ho segnalato che il controllo del token su Socket.IO deve verificare anche `tokenVersion`: per farlo, propongo che `auth` esponga `authenticate(token)`.
- **File:** nessuno (solo GitHub).
- **Come verificare:** issue #83, commenti su #79 e #80, review su #77.
- **Prossimi passi:** attendere l'approvazione della #83 e la review di Matteo sulla #82.
- **Commit/PR:** #83 · #79 · #77

### 2026-12-18 14:24 · R01 · docs(auth, users, missions): frammenti OpenAPI e README dei moduli
- **Cosa:** compilati i tre frammenti OpenAPI di P1, che erano vuoti: `auth` completo con schemi di richiesta e risposta (`x-status: done`), `users` (7 path) e `missions` (13 path) come `planned`. In testa a `missions` le due regole concordate nella #61: 404 prima di 403 e posizione approssimata delle SECRET_TIMED in lista e sulla mappa. Aggiornati i README di `auth` (con esempi d'uso dei middleware per P2 e P3) e `users`.
- **Perché:** azione del kickoff del 23/11 (scadenza 29/11, in ritardo); il bando chiede API documentate. I 23 path corrispondono uno a uno alle tabelle congelate di `module-contracts.md`.
- **File:** `backend/src/modules/{auth,users,missions}/*.openapi.yaml`, `backend/src/modules/{auth,users}/README.md`.
- **Come verificare:** `npm test` (il test "API docs" valida il documento unito come OpenAPI 3.1); `npm run dev` e poi `http://localhost:3000/api/docs`.
- **Prossimi passi:** PR in bozza del primo blocco di R01.
- **Commit/PR:** 1550d12 · #82 (bozza)

### 2026-12-18 14:20 · R01 · feat(auth): middleware requireAuth, optionalAuth, requireRole e logout lato server
- **Cosa:** classe `Authenticator` con i tre middleware del contratto (decisione 6 di S0-API), esportati da `auth/index.ts`; mettono `{ id, role }` in `res.locals.viewer`. Un token è accettato solo se firma e scadenza sono valide, l'utente è ACTIVE e il `tv` del token è uguale al `tokenVersion` nel database; il ruolo viene letto dal database. `POST /api/v1/auth/logout` incrementa `tokenVersion` (204).
- **Perché:** A-02 chiede un logout vero lato server senza tabella delle sessioni: con il `tokenVersion` tutti i token precedenti smettono di valere, su ogni dispositivo. Leggere il ruolo dal database fa perdere subito i permessi a un admin declassato. Sono i middleware che P2 e P3 aspettano per R06A e R10.
- **File:** `backend/src/modules/auth/services/authenticator.ts`, `auth/index.ts`, `auth.routes.ts`, `auth.controller.ts`, `services/auth.service.ts`; test `backend/tests/integration/auth-middleware.test.ts` (20 casi).
- **Come verificare:** `cd backend && npx jest tests/integration/auth-middleware.test.ts`: dopo il logout lo stesso token riceve 401; token scaduto (orologio di test +2 h), utente sospeso, admin declassato e USER su route admin (403) sono rifiutati.
- **Prossimi passi:** nessuno per questo pezzo.
- **Commit/PR:** 1550d12 · #82 (bozza)

### 2026-12-18 14:15 · R01 · feat(auth): registrazione e login, con limite di tentativi
- **Cosa:** `POST /api/v1/auth/register` (201 `{ user, token }`, sempre USER; 409 `EMAIL_TAKEN` / `NICKNAME_TAKEN`) e `POST /api/v1/auth/login` (200; 401 `INVALID_CREDENTIALS` uguale per email inesistente, password sbagliata e account sospeso, con un hash finto per avere anche lo stesso tempo di risposta). Limiti con `express-rate-limit`: 10 login falliti in 15 minuti (quelli riusciti non contano), 20 registrazioni all'ora per IP. Classi di dominio: `PasswordHasher` (Strategy, bcrypt), `PasswordPolicy` (da 8 caratteri a 72 byte, il limite di bcrypt), `TokenService` (JWT HS256, ora dal `Clock` del server, solo `sub`, `role`, `tv`). In `users`: `UserRepository` (pattern Repository) con le funzioni account per `auth`.
- **Perché:** A-02 e le tabelle REST di `auth`. Le regole stanno nel service, non nelle route; il ruolo inviato dal client è ignorato; i doppioni li blocca il database (indici unici), così due registrazioni simultanee non passano entrambe. La public API congelata di `users` non permetteva ad `auth` di creare account né di leggere il `tokenVersion`: ho preparato una contract-change per aggiungere `createAccount`, `findAuthByEmail`, `getAuthState`, `incrementTokenVersion` (usate solo da `auth`, moduli entrambi miei). La PR non va mergiata prima della sua approvazione.
- **File:** `backend/src/modules/auth/` (`domain/`, `dto/`, `services/auth.service.ts`, `auth.rate-limits.ts`, `auth.controller.ts`, `auth.routes.ts`, `index.ts`), `backend/src/modules/users/services/user.repository.ts`, `users/index.ts`; test `tests/unit/auth-domain.test.ts` (13) e `tests/integration/auth.test.ts` (12).
- **Come verificare:** `cd backend && npm test`; tra i casi: `"role": "ADMIN"` nel body dà comunque un USER, `ALICE@sidequest.test` dà 409, l'11° login sbagliato dà 429.
- **Prossimi passi:** pubblicare la contract-change sulla public API di `users`.
- **Commit/PR:** 1550d12 · #82 (bozza)

### 2026-12-18 14:05 · R01 · feat(users): tabella Users, account demo e librerie di autenticazione
- **Cosa:** iniziato R01 sul branch `feature/R01-auth`. Installate `bcryptjs`, `jsonwebtoken`, `express-rate-limit` (già approvate negli ADR 0001 e 0006; `backend/package.json` è condiviso, lo segnalo nella PR). Migration `202612181402-users-create-users` (`CHECK` su ruolo, stato e formato del nickname; indici unici su `lower(email)` e `lower(nickname)`, G4), modello `User`, seed `01-users` con i 6 account demo di `scaffold-spec.md` §7.6 (ID fissi in `DEMO_USER_IDS`, hash bcrypt precalcolati, idempotente).
- **Perché:** R01 era in ritardo dal 6/12 e blocca R02, R06A e R10 (direttiva #79). I vincoli nel database sono una rete di sicurezza anche se un service dimentica un controllo; gli hash precalcolati evitano di rallentare i test, perché il seed gira prima di ogni test. Le vulnerabilità segnalate da `npm audit` sono le stesse 29 di prima dell'installazione.
- **File:** `backend/package.json`, `backend/package-lock.json`, `backend/src/db/migrations/202612181402-users-create-users.ts`, `backend/src/modules/users/models/`, `backend/src/db/seeds/01-users.ts`; test `tests/integration/users-table.test.ts` e `users-seed.test.ts`.
- **Come verificare:** `cd backend && npm run db:migrate && npm run db:migrate:undo && npm run db:migrate` (la migration va in entrambe le direzioni); `npm run db:seed` due volte non crea doppioni; `npm test`.
- **Prossimi passi:** classi di dominio e route di autenticazione.
- **Commit/PR:** 1550d12 · #82 (bozza)

### 2026-11-28 09:07 · S0-API · review: PR #61 approvata (voce scritta il 18/12)
- **Cosa:** approvata di nuovo la PR #61 (contratti REST e public API) dopo il merge di `develop` e il commit `93557f5` sulla waitlist. Le tabelle di `auth`, `users` e `missions` erano invariate.
- **Perché:** il push di P3 aveva annullato le approvazioni; ero il revisore designato delle PR di P3 e la #61 bloccava R02, R06A, R10 e DOC-ARCH-DRAFT.
- **File:** nessuno (review su GitHub).
- **Come verificare:** review del 28/11 nella #61, mergiata il 1/12.
- **Prossimi passi:** frammenti OpenAPI (fatti il 18/12).
- **Commit/PR:** #61

### 2026-11-24 17:05 · S0-API · docs: commenti su #4 e #61, direttiva #65 chiusa (voce scritta il 18/12)
- **Cosa:** commentato #4 (d'accordo con tutti i punti P1 del data model: U1, U2, M1–M6, O1, O2, MA1, G4) e #61 (tabelle di `auth`, `users`, `missions` approvate, con tre precisazioni: 404 prima di 403, posizione approssimata delle SECRET_TIMED in lista e sulla mappa, evento `user.suspended` invece di un import da `users` a `missions`). Chiusa la direttiva #65.
- **Perché:** azione del kickoff (commenti entro il 25/11). Il punto su `user.suspended` evita una dipendenza circolare tra `users` e `missions` (pattern Observer); P3 ha accettato tutti e tre i punti e aprirà la contract-change dell'evento.
- **File:** nessuno (commenti su GitHub).
- **Come verificare:** i commenti del 24/11 in #4, #61 e #65.
- **Prossimi passi:** contract-change per `user.suspended` (non ancora aperta al 18/12).
- **Commit/PR:** nessuno

### 2026-11-24 17:01 · S0-ASSUMPTIONS · DONE: assunzioni ratificate e mergiate su `develop` (voce scritta il 18/12)
- **Cosa:** PR #75 approvata da P2 e mergiata; #3 (S0-ASSUMPTIONS) e #72 (contract-change su A-20) chiuse.
- **Perché:** chiude il task, come chiede la regola del registro.
- **File:** `docs/decisions/assumptions.md`.
- **Come verificare:** `npm run deps -- --mine P1` mostra S0-ASSUMPTIONS in DONE.
- **Prossimi passi:** R01.
- **Commit/PR:** 1a97b51 · #75

### 2026-11-24 16:54 · S0-ASSUMPTIONS · docs(decisions): assunzioni A-01..A-26 ratificate (ACCEPTED)
- **Cosa:** tutte le 26 assunzioni passano da PROPOSED ad ACCEPTED. Sei righe sono state aggiornate con le decisioni del kickoff: A-11 (limite di tempo facoltativo anche per le ORDINARY, da 1 minuto a 7 giorni), A-12 (punti solo dal `PointsLedger`), A-15 (niente promemoria "5 minuti"), A-19 (squadra sciolta conservata con `disbandedAt`, nome unico solo tra le squadre attive), A-20 (significato di `maxTeamSize` dalla contract-change #72; giocano i membri attuali), A-26 (limiti di lunghezza nel data model). In testa al file c'è una tabella con le modifiche e le loro fonti.
- **Perché:** al kickoff del 23/11 (`docs/meetings/2026-11-23.md`) il team ha approvato tutte le proposte. Le assunzioni devono dire la stessa cosa del data model congelato (#73), altrimenti ogni modulo le interpreterebbe a modo suo. Da ora ogni modifica passa da una contract-change.
- **File:** `docs/decisions/assumptions.md`.
- **Come verificare:** `grep -c "| ACCEPTED |" docs/decisions/assumptions.md` dà 26; confronta A-11, A-12, A-19 e A-20 con `docs/design/data-model.md` (M1, U1/P4, T1, M3, P2).
- **Prossimi passi:** review di P2; dopo il merge chiudere #3 e #72. Il coordinatore deve aggiornare "PROPOSED" in `docs/plan/PLAN.md`, che è un suo file. Poi i frammenti OpenAPI di `auth`, `users`, `missions` e R01 (da mer 25/11).
- **Commit/PR:** 0e71237 · #75

## P2 – Matteo Marino

### 2026-12-27 23:16 · R06A · PR #111 aperta, direttive chiuse
- **Cosa:** aperta la PR #111 di R06A verso `develop` (`Closes #13`), revisori P3 e P1 da CODEOWNERS; chiusa la direttiva #106 (la #92 era già chiusa).
- **Perché:** la PR era promessa per il 27/12 nella #92 e nella #106. Prima dell'apertura: backend 223 test, frontend 51 test, lint e build verdi, e prova manuale nel browser (campanella, pagina, notifica in tempo reale da alice a bob tramite un invito a un team).
- **File:** nessuno nuovo.
- **Come verificare:** https://github.com/Mynamesdsuper/sidequest-group40/pull/111
- **Prossimi passi:** rispondere alla revisione e far diventare verde la CI; dopo il merge, voce "DONE"; poi R04 (dal 30/12, quando R02-BE è mergiato).
- **Commit/PR:** #111.

### 2026-12-27 23:04 · R06A · fix(shared): Socket.IO agganciato dopo Express (contract-change #110)
- **Cosa:** in `server.ts` Socket.IO si aggancia al server HTTP **dopo** Express (`io.attach(httpServer)`); `createSocketServer` crea il server senza agganciarlo.
- **Perché:** provando R06A nel browser, la prima connessione del `RealtimeService` mandava in crash il backend (`ERR_HTTP_HEADERS_SENT`): Socket.IO, agganciato prima, non conosceva Express, così entrambi rispondevano alla richiesta `/socket.io/`. Bug dello scaffold mai emerso perché nessun client si collegava prima di R06A, e i test non avviano un server HTTP vero. File condivisi: contract-change #110 per P3, correzione inclusa nella PR di R06A come commit separato.
- **File:** `backend/src/server.ts`, `backend/src/shared/realtime/socket-server.ts`.
- **Come verificare:** `npm run dev` in `backend`, poi `curl "http://localhost:3000/socket.io/?EIO=4&transport=polling"` risponde `0{"sid":...}` e il processo resta acceso; login nel browser funzionante.
- **Prossimi passi:** prova manuale completa nel browser, poi la PR di R06A.
- **Commit/PR:** `3bcea2a`.

### 2026-12-27 22:52 · R06A · docs(notifications): README del modulo e riga di tracciabilità
- **Cosa:** aggiornato il README del modulo (stato, eventi ascoltati, struttura) e creata la riga di R06A in `docs/ingsw/05-traceability/P2.md` (requisito → casi d'uso → componenti → test). Formattato `notification-subscribers.ts`.
- **Perché:** voci della Definition of Done prima della PR. La tabella di tracciabilità è la base del documento INGSW (DOC-TRACE). Controlli completi: backend 223 test verdi, frontend 51 test verdi, lint e build ok.
- **File:** `backend/src/modules/notifications/README.md`, `docs/ingsw/05-traceability/P2.md`.
- **Come verificare:** lettura dei due file; `npm test` in `backend` e in `frontend`.
- **Prossimi passi:** aprire la PR di R06A e chiudere le direttive #92 e #106.
- **Commit/PR:** `7889bd2`.

### 2026-12-27 22:45 · R06A · feat(notifications): pagina /notifications
- **Cosa:** la pagina `/notifications` sostituisce il segnaposto: elenco delle notifiche più recenti, non lette in grassetto, clic che segna come letta e apre la pagina collegata, pulsante "Mark all as read", stato vuoto; `describe(n)` dà testo e link per ognuno degli 11 tipi. Chiude il passo 5 di R06A.
- **Perché:** i payload contengono solo ID (A-07), quindi i testi sono generici e il link porta dove si vedono i dettagli. L'invito a un team porta a `/teams` e non alla pagina del team, perché chi non è membro riceverebbe "non trovato". I link puntano per ora alle pagine elenco (`shortcut:`): le pagine di dettaglio arrivano con R02, R04 e R09. La cronologia completa con paginazione è di R06B. I tre casi dei team in `describe` li ho scritti io.
- **File:** `frontend/src/app/features/notifications/notifications-page.ts`, `notification-text.ts`, `notification-text.spec.ts`, `notifications.routes.ts`.
- **Come verificare:** in `frontend`, `npm test` (51 verdi), `npx ng build`; `npm start`, login come bob, aprire la campanella.
- **Prossimi passi:** controlli completi e PR di R06A; chiudere le direttive #92 e #106.
- **Commit/PR:** `7f25437`.

### 2026-12-27 22:31 · R06A · feat(notifications): campanella nella barra in alto
- **Cosa:** componente `NotificationBell`: link a `/notifications` con icona SVG e pallino rosso con le non lette (vuoto a 0, "9+" oltre 9), visibile solo da loggati; messo nello spazio `topbar-actions` di `shell.html` tramite `public-api.ts`.
- **Perché:** il numero legge `NotificationsStore.unreadCount`, quindi si aggiorna da solo quando arriva `notification:new` o si segna una notifica come letta. Il numero sul pallino è `aria-hidden` e l'`aria-label` del link dice "Notifications, N unread" per gli screen reader. Solo variabili di stile condivise (`_tokens.scss`), nessuna libreria (ADR 0006). `shell.html` e `shell.ts` sono condivisi: la modifica è di due righe nello spazio che la specifica dello scaffold riserva a P2, da segnalare nella PR. La regola del pallino (`badge`) l'ho scritta io.
- **File:** `frontend/src/app/features/notifications/notification-bell.ts`, `notification-bell.spec.ts`, `public-api.ts`; `frontend/src/app/core/layout/shell.html`, `shell.ts`.
- **Come verificare:** in `frontend`, `npm test` (47 verdi); `npm start`, login come bob: la campanella mostra 1.
- **Prossimi passi:** la pagina `/notifications` (elenco, testo per tipo, segna come letta, segna tutte); poi la PR.
- **Commit/PR:** `55ccaf9`.

### 2026-12-27 22:19 · R06A · feat(notifications): stato condiviso delle notifiche nel frontend
- **Cosa:** `NotificationsStore` (Singleton di Angular) con i signal `items` e `unreadCount`: carica la prima pagina al login, svuota tutto al logout, mette in cima ogni `notification:new` arrivato dal socket e lo conta come non letto; `markRead` e `markAllRead` aggiornano lo stato solo dopo la risposta del server.
- **Perché:** la campanella e la pagina leggono gli stessi dati, così segnare una notifica come letta nella pagina fa calare subito il pallino. I signal si aggiornano sostituendo l'array (`[nuova, ...list]`, `list.map`), mai modificandolo, altrimenti Angular non vede il cambiamento. Una notifica già letta non genera chiamate e non porta il contatore sotto zero. `received` e `markRead` li ho scritti io.
- **File:** `frontend/src/app/features/notifications/notifications.store.ts`, `notifications.store.spec.ts`.
- **Come verificare:** in `frontend`, `npx ng test --watch=false --include src/app/features/notifications/notifications.store.spec.ts` (5 test).
- **Prossimi passi:** la campanella nello spazio `topbar-actions` e la pagina `/notifications`; poi la PR.
- **Commit/PR:** `ae772cc`.

### 2026-12-25 19:32 · R06A · feat(notifications): chiamate REST delle notifiche nel frontend
- **Cosa:** `NotificationsApi` con `list` (`GET me/notifications`, filtri `unread`, `page`, `pageSize` solo se dati), `markRead(id)` e `markAllRead()` (`POST`, risposta 204); i tipi `NotificationType`, `AppNotification` e `NotificationPage`, uguali al DTO del backend.
- **Perché:** gli indirizzi delle rotte stanno in un posto solo e i componenti (campanella e pagina) chiamano solo i metodi, come un Repository lato frontend. Il token lo aggiunge l'`authInterceptor`. Il tipo si chiama `AppNotification` perché `Notification` è già un'API del browser. `markRead` e `markAllRead` li ho scritti io.
- **File:** `frontend/src/app/features/notifications/notifications.api.ts`, `notifications.api.spec.ts`.
- **Come verificare:** in `frontend`, `npx ng test --watch=false --include src/app/features/notifications/notifications.api.spec.ts` (3 test).
- **Prossimi passi:** stato condiviso delle notifiche (elenco, contatore, ascolto di `notification:new`), campanella e pagina.
- **Commit/PR:** `d36c258`.

### 2026-12-25 19:10 · R06A · feat(realtime): RealtimeService del frontend con socket.io-client
- **Cosa:** il `RealtimeService` del frontend non è più uno stub: un solo socket per tutta l'app, che si collega con il JWT in `auth.token` quando l'utente è loggato e si stacca al logout; `on<T>(evento)` restituisce un Observable dei payload e toglie il listener quando ci si disiscrive. Primo pezzo del passo 5 di R06A.
- **Perché:** il servizio segue da solo la sessione con un `effect` sul signal `AuthService.token`, così nessun altro file (né `core/auth` né il layout) deve ricordarsi di chiamare `connect` o `disconnect`. Il socket si crea con `autoConnect: false` tramite `SOCKET_FACTORY`, che nei test è sostituito da un socket finto (Dependency Injection). La regola dell'`effect` (collegati se c'è il token, altrimenti staccati) l'ho scritta io.
- **File:** `frontend/src/app/core/realtime/realtime.service.ts`, `frontend/src/app/core/realtime/realtime.service.spec.ts`.
- **Come verificare:** in `frontend`, `npx ng test --watch=false --include src/app/core/realtime/realtime.service.spec.ts` (4 test).
- **Prossimi passi:** API REST delle notifiche nel frontend, la campanella nello spazio `topbar-actions` e la pagina delle notifiche.
- **Commit/PR:** `2481ef4`.

### 2026-12-25 18:38 · R06A · feat(notifications): subscriber degli eventi di dominio (seconda parte)
- **Cosa:** completati i subscriber: `participation.status.changed` (con lo stato nuovo, a ogni destinatario del partecipante), `waitlist.offered` e `waitlist.offer.expired` (per un team solo all'admin), `team.member.joined` (agli altri membri, non a chi è entrato), `team.member.left` (ai membri rimasti, e alla persona rimossa se `by = ADMIN`). Chiude il passo 4 di R06A: tutti gli 11 tipi di `realtime-events.md` §4 hanno il loro evento.
- **Perché:** i destinatari seguono la tabella §4. Per la lista d'attesa di un team avvisa solo l'admin perché è lui che conferma il posto. Gli eventi di team sono pubblicati dopo il commit, quindi `membersOf` contiene già il nuovo membro (che va escluso) e non contiene più chi è uscito. Ogni `notify` è atteso con `await`, così un errore di salvataggio arriva al log del bus. Il caso `participation.status.changed` l'ho scritto io.
- **File:** `backend/src/modules/notifications/services/notification-subscribers.ts`, `backend/tests/unit/notifications-subscribers.test.ts`.
- **Come verificare:** in `backend`, `npx jest --selectProjects unit notifications-subscribers` (11 test).
- **Prossimi passi:** passo 5, il frontend: `RealtimeService`, la campanella in `topbar-actions` e la pagina delle notifiche; poi la PR di R06A.
- **Commit/PR:** `c916134`.

### 2026-12-25 18:13 · R06A · feat(notifications): subscriber degli eventi di dominio (prima parte)
- **Cosa:** la classe `NotificationSubscribers` (Observer) trasforma gli eventi degli altri moduli in notifiche: `participation.accepted` → `mission.accepted` all'autore, `participation.objective.reviewed` → `proof.reviewed` al partecipante (per un team, a ogni membro attuale), `invitation.created/responded/revoked` → `invitation.received/responded/revoked`, `team.invitation.created` → `team.invitation.received`. `recipientsOf(participant)` risolve i destinatari: l'utente, oppure i membri attuali del team con `TeamMembershipPort.membersOf` (decisione 5b).
- **Perché:** passo 4 di R06A (`realtime-events.md` §1 e §4). I moduli non si importano a vicenda: pubblicano eventi e `notifications` ascolta. I membri di un team si leggono al momento della consegna, così chi è uscito dal team non riceve più notifiche. `recipientsOf` e il caso `proof.reviewed` li ho scritti io.
- **File:** `backend/src/modules/notifications/services/notification-subscribers.ts`, `backend/src/modules/notifications/index.ts`, `backend/tests/unit/notifications-subscribers.test.ts`.
- **Come verificare:** in `backend`, `npx jest --selectProjects unit notifications-subscribers` (6 test).
- **Prossimi passi:** seconda parte del passo 4: `participation.status.changed`, `waitlist.offered`, `waitlist.offer.expired` (per un team, all'admin), `team.member.joined` e `team.member.left`; poi il frontend (passo 5).
- **Commit/PR:** `f232628`.

### 2026-12-23 13:37 · R06A · feat(notifications): NotifierPort vero, salvataggio e invio di notification:new
- **Cosa:** il `NotifierPort` vero (`bindPort('notifier', ...)`): `notify(userId, type, payload)` salva la notifica e la invia subito con `notification:new` a tutte le schede dell'utente, con lo stesso oggetto di `GET /me/notifications`. Chiude il passo 3 di R06A.
- **Perché:** gli altri moduli avvisano gli utenti solo tramite il port (Strategy), senza conoscere `notifications`. Prima si salva e poi si invia: il database è la fonte di verità, così non esistono notifiche "fantasma" che spariscono ricaricando la pagina, e l'`id` (generato dal database) è già noto al frontend. Il `RealtimePort` è letto a ogni chiamata, perché quello vero esiste solo con il server Socket.IO. Il metodo `notify` l'ho scritto io.
- **File:** `backend/src/modules/notifications/services/notification.service.ts`, `services/notification.repository.ts`, `index.ts`, `backend/tests/integration/notifications-notifier.test.ts`.
- **Come verificare:** in `backend`, `npm run test:integration -- notifications-notifier` (3 test, incluso "se il salvataggio fallisce non si invia niente"); `npm test` (212 verdi).
- **Prossimi passi:** passo 4, i subscriber che trasformano gli eventi di dominio in notifiche; poi il frontend (passo 5).
- **Commit/PR:** `3d390ab`.

### 2026-12-23 13:24 · R06A · direttiva #106: risposte alle contract-change e conferma delle date
- **Cosa:** commentata la direttiva #106 (date del nuovo piano #103 accettate, PR di R06A confermata per il 27/12, stato dei lavori); approvati il campo `reason` di `user.sessions.revoked` (#98), `ParticipationQueryPort.totalPoints` (#100) e lo stile comune UI-STYLE (#104).
- **Perché:** la direttiva chiedeva le risposte entro il 24/12. Su #100: `participations` implementerà `totalPoints` con R05B, restituendo 0 per ogni utente senza punti. Su #104: chiesto di tenere in `shell.html` lo spazio `topbar-actions`, dove andrà la campanella del passo 5. Le PR #101 e #102 erano già state revisionate e mergiate il 22/12.
- **File:** nessuno (commenti su #98, #100, #104, #106).
- **Come verificare:** https://github.com/Mynamesdsuper/sidequest-group40/issues/106
- **Prossimi passi:** `NotifierPort`, subscriber, frontend; chiudere #92 e #106 quando la PR di R06A è aperta.
- **Commit/PR:** #106.

### 2026-12-23 13:17 · R06A · feat(notifications): gateway Socket.IO con handshake JWT e RealtimePort
- **Cosa:** aggiunto il gateway Socket.IO: l'handshake controlla il JWT in `auth.token` con `auth.authenticateToken` (#98, PR #101) e rifiuta con `UNAUTHORIZED`; ogni connessione entra nella stanza `user:<id>`; il `RealtimePort` vero (`emitToUser`, `emitToRoom`, `joinRoom`, `leaveRoom`) sostituisce quello muto; all'evento `user.sessions.revoked` si chiudono tutti i socket dell'utente. Portato `develop` nel branch per avere `authenticateToken`.
- **Perché:** passo 3 di R06A (`realtime-events.md` §2). Il token si controlla con la stessa funzione di `requireAuth`, così HTTP e socket hanno una sola regola. Il messaggio di rifiuto è sempre `UNAUTHORIZED`: non dice se il token è scaduto, falso o dell'utente sospeso. La chiusura al logout applica A-02 e A-04 anche ai socket (Observer sul bus degli eventi). Handshake e chiusura dei socket scritti da me.
- **File:** `backend/src/modules/notifications/services/socket-gateway.ts`, `backend/src/modules/notifications/index.ts`, `backend/tests/unit/notifications-gateway.test.ts`.
- **Come verificare:** in `backend`, `npx jest --selectProjects unit notifications-gateway` (5 test dell'handshake); `npm test` (209 verdi).
- **Prossimi passi:** `NotifierPort` (salvare la notifica e inviare `notification:new`), poi i subscriber degli eventi (passo 4) e il frontend (passo 5). La chiusura dei socket non ha un test automatico: va provata con il frontend.
- **Commit/PR:** `397897b`.

### 2026-12-21 22:42 · R06A · decisione: contract-change #98 per il gateway Socket.IO
- **Cosa:** aperta la contract-change #98 verso `auth` (P1): una funzione pubblica `authenticateToken(token)` e un evento `user.sessions.revoked` (logout, cambio password, sospensione).
- **Perché:** il gateway deve controllare il token dell'handshake come `requireAuth` e chiudere i socket al logout (`realtime-events.md`, Handshake; A-02, A-04). Oggi il controllo è privato in `Authenticator.viewerFor`: copiarlo creerebbe due versioni di una regola di sicurezza, importarlo violerebbe i confini tra moduli.
- **File:** nessuno (issue #98).
- **Come verificare:** https://github.com/Mynamesdsuper/sidequest-group40/issues/98
- **Prossimi passi:** in attesa dell'ok di P1 e P3; intanto il gateway si scrive con una funzione provvisoria al posto di `authenticateToken`.
- **Commit/PR:** #98.

### 2026-12-21 22:29 · R06A · feat(notifications): API REST delle notifiche
- **Cosa:** aggiunte le tre rotte `GET /me/notifications` (pagina + `unreadCount`, filtro `?unread=`), `POST /me/notifications/{id}/read` e `POST /me/notifications/read-all`, con repository, servizio, DTO, controller, frammento OpenAPI e 8 test di integrazione.
- **Perché:** passo 2 di R06A, secondo il contratto in `module-contracts.md` ("notifications"). Ogni query del repository filtra per `userId` del token: la notifica di un altro utente risponde 404 e non viene toccata (A-16, test negativo). L'ora di lettura viene dal `Clock` (ADR 0003), iniettato nel servizio da `index.ts` (Dependency Injection). Ogni elemento contiene anche `readAt`, che non è nella forma di `notification:new` in `realtime-events.md`: serve per mostrare le notifiche lette, va segnalato nella PR.
- **File:** `backend/src/modules/notifications/` (`index.ts`, `notifications.routes.ts`, `notifications.controller.ts`, `notifications.openapi.yaml`, `dto/notification.dto.ts`, `services/notification.repository.ts`, `services/notification.service.ts`), `backend/tests/integration/notifications.test.ts`.
- **Come verificare:** in `backend`, `npm run test:integration -- notifications` (12 test verdi, tabella compresa); `npm test` (165 verdi); `npm run dev` e aprire `/api/docs`, sezione Notifications.
- **Prossimi passi:** passo 3, gateway Socket.IO con handshake JWT e `NotifierPort`/`RealtimePort` (serve la contract-change per `authenticateToken` in `auth`).
- **Commit/PR:** `4d5ab92`.

### 2026-12-21 20:42 · R06A · feat(notifications): modello registrato, dati demo e test della tabella
- **Cosa:** registrato il modello `Notification` in `models/index.ts`, aggiunte 3 notifiche demo (ad Alice e Bob, una già letta) nel seed `07-notifications` e 4 test di integrazione sulla tabella.
- **Perché:** chiude il passo 1 (database) di R06A. I dati demo fanno vedere qualcosa nella campanella senza preparare nulla a mano; il seed usa ID fissi e `ON CONFLICT DO NOTHING`, perché i seed ripartono a ogni reset. I test dimostrano che il `CHECK` sui tipi (A-15) e la foreign key verso `Users` rifiutano i dati sbagliati anche se un servizio dimentica un controllo. Gli ID delle missioni nel payload sono provvisori: le missioni demo arriveranno con R02.
- **File:** `backend/src/modules/notifications/models/index.ts`, `backend/src/db/seeds/07-notifications.ts`, `backend/tests/integration/notifications-table.test.ts`.
- **Come verificare:** in `backend`, `npm run test:integration -- notifications-table` (4 test verdi); `npm test` (157 test verdi).
- **Prossimi passi:** passo 2, API REST (`GET /me/notifications`, segna come letta una o tutte).
- **Commit/PR:** `61a4338`.

### 2026-12-20 19:36 · R06A · feat(notifications): tabella e modello Notifications
- **Cosa:** creata la migrazione della tabella `Notifications` (7 colonne, `CHECK` sugli 11 tipi, due indici) e il modello Sequelize `Notification`.
- **Perché:** è la base di R06A: le notifiche vanno salvate per poterle consultare dopo (A-15). Il `CHECK` rifiuta i tipi non previsti dal contratto; l'indice parziale sulle non lette rende veloce il conteggio della campanella. Tutto in una transazione, così non resta una tabella a metà.
- **File:** `backend/src/db/migrations/202612201000-notifications-create-notifications.ts`, `backend/src/modules/notifications/models/notification.model.ts`.
- **Come verificare:** `docker compose up -d db`, poi in `backend` `npm run db:migrate` e `npm run typecheck`.
- **Prossimi passi:** registrare il modello in `models/index.ts`, dati demo e test dei vincoli; poi le API REST.
- **Commit/PR:** `e988806`.

### 2026-12-20 19:35 · DOC-UC01-DRAFT · DONE: bozza di UC-01 e mockup mergiati in develop
- **Cosa:** la PR #87 (caso d'uso UC-01 e 8 wireframe) è stata approvata e mergiata in `develop`.
- **Perché:** chiude DOC-UC01-DRAFT entro la scadenza del 20/12.
- **File:** nessuno di nuovo (solo questa voce).
- **Come verificare:** `npm run deps -- --mine P2` mostra DOC-UC01-DRAFT tra i DONE.
- **Prossimi passi:** DOC-UC01 sostituirà i wireframe con gli screenshot dell'app.
- **Commit/PR:** #87 (`717a68d`).

### 2026-12-19 18:49 · DOC-UC01-DRAFT · docs(ingsw): bozza di UC-01 in stile Cockburn e mockup low-fi
- **Cosa:** scritto il caso d'uso UC-01 "Accept and complete a secret timed mission" (scenario principale di 12 passi, estensioni, garanzie minime e di successo) e 8 wireframe low-fi delle schermate, collegati ai passi.
- **Perché:** l'Appendice C chiede un caso d'uso Cockburn strutturato, diverso da login e registrazione, con i mockup. UC-01 copre il cuore di R04 e R05. Le regole vengono da A-07…A-15 e A-25; le estensioni corrispondono alle transizioni del diagramma di stato di Participation. Posti liberi e tentativi non sono precondizioni perché possono cambiare mentre l'utente legge: il sistema li controlla all'accettazione. I wireframe sono in PlantUML Salt, così non serve un nuovo strumento. Scelte di interfaccia introdotte qui, da realizzare in R04/R05: conferma prima di accettare e numero di tentativi rimasti dopo una risposta sbagliata.
- **File:** `docs/ingsw/01-srs/uc-01-accept-and-complete-secret-timed-mission.md`, `docs/ingsw/01-srs/mockups.md`, `docs/ingsw/img/uc01-m*.png`.
- **Come verificare:** aprire i due file su GitHub; le immagini si rigenerano con `java -jar plantuml.jar -o ../img docs/ingsw/01-srs/mockups.md`.
- **Prossimi passi:** review di P3; confronto dei campi con le slide del corso; DOC-UC01 sostituirà i wireframe con gli screenshot dell'app.
- **Commit/PR:** `ca11988`, #87.

### 2026-12-18 12:15 · DOC-STATE · DONE: diagrammi di stato di Mission e Participation mergiati in develop
- **Cosa:** la PR #78 (bozze PlantUML in `docs/uml/participation-state.puml` e PNG in `docs/ingsw/img/`) è stata approvata da P3 e mergiata in `develop` il 13/12; la issue #10 è chiusa.
- **Perché:** chiude DOC-STATE entro la scadenza del 13/12; P3 inserirà i PNG nel capitolo `02-design/dynamic-diagrams.md` (DOC-ARCH).
- **File:** nessuno di nuovo (solo questa voce).
- **Come verificare:** `npm run deps -- --mine P2` mostra DOC-STATE tra i DONE.
- **Prossimi passi:** DOC-UC01-DRAFT (scadenza 20/12) su questo branch.
- **Commit/PR:** #78 (`f5ac9f6`).

### 2026-12-12 21:01 · DOC-STATE · docs(ingsw): PNG dei diagrammi di stato e apertura della PR
- **Cosa:** aggiunti `mission-state.png` e `participation-state.png` in `docs/ingsw/img/`, esportati dalle bozze in `docs/uml/participation-state.puml`, e aperta la PR verso `develop`.
- **Perché:** `docs/ingsw/README.md` indica `docs/ingsw/img/` come cartella delle immagini del PDF INGSW; P3 le userà nel capitolo `02-design/dynamic-diagrams.md` (DOC-ARCH). I PNG sono l'export di PlantUML e non un ridisegno in Visual Paradigm: concordato con P3 (Domenico).
- **File:** `docs/ingsw/img/mission-state.png`, `docs/ingsw/img/participation-state.png`.
- **Come verificare:** aprire i due PNG e confrontarli con i blocchi `mission-state` e `participation-state` del `.puml`.
- **Prossimi passi:** review di P3 e merge; poi voce "DONE" e passaggio a DOC-UC01-DRAFT.
- **Commit/PR:** `081a297`, #78.

### 2026-11-28 13:26 · DOC-STATE · docs(uml): bozza PlantUML del diagramma di stato di Participation
- **Cosa:** completato il secondo diagramma in `docs/uml/participation-state.puml`, il ciclo di vita di Participation: ingresso in ACTIVE (accettazione o claim di un'offerta della waitlist), SUBMITTED, i quattro stati finali COMPLETED, FAILED, ABANDONED ed EXPIRED, con eventi, guardie e azioni `entry`.
- **Perché:** è la seconda metà di DOC-STATE. Le frecce sono esattamente quelle della tabella "State transitions" di `docs/design/data-model.md` (A-08…A-14, A-18, A-20): ogni altra transizione è rifiutata con 409. `endedAt` è un'azione di `entry` degli stati finali e COMPLETED scrive il `PointsLedger` nella stessa transazione (A-12). FAILED ha due cause distinte: il rifiuto di una prova dopo la deadline (da SUBMITTED) e la quinta risposta sbagliata (da ACTIVE). EXPIRED scatta con `tick()` (sweeper ogni 30 s o lettura/scrittura) solo dopo `deadlineAt + 10 s` (A-08, A-09). Un nuovo tentativo non è una freccia ma una nuova riga con `attemptNo + 1` (A-13).
- **File:** `docs/uml/participation-state.puml`.
- **Come verificare:** `Alt+D` in VS Code con il cursore nel blocco `participation-state`; la sintassi di entrambi i blocchi passa `java -jar plantuml.jar -checkonly`.
- **Prossimi passi:** ridisegno dei due diagrammi in Visual Paradigm con PNG in `docs/ingsw/img/`, poi PR verso `develop` con P3 come reviewer.
- **Commit/PR:** `56ead67`.

### 2026-11-27 19:02 · DOC-STATE · docs(uml): bozza PlantUML del diagramma di stato di Mission
- **Cosa:** creato `docs/uml/participation-state.puml` con il primo dei due diagrammi, il ciclo di vita di Mission (DRAFT → PUBLISHED → CLOSED → ARCHIVED, più la cancellazione della DRAFT) con eventi, guardie e azioni, e il blocco ancora vuoto per Participation.
- **Perché:** DOC-STATE chiede i diagrammi di stato di Mission e Participation come bozza PlantUML, da ridisegnare in Visual Paradigm. Le transizioni vengono dalla tabella "State transitions" di `docs/design/data-model.md` e da A-04, A-05 e A-13. Due frecce PUBLISHED → CLOSED separano la chiusura dell'autore o dell'admin da quella per sospensione dell'autore (A-04). Entrambi i diagrammi stanno nello stesso file perché in CODEOWNERS a P2 è assegnato solo `participation-state.puml`.
- **File:** `docs/uml/participation-state.puml`.
- **Come verificare:** aprire il file in VS Code con l'estensione PlantUML (jebbs) e premere `Alt+D` con il cursore nel blocco `mission-state`.
- **Prossimi passi:** diagramma di Participation (tabella in `data-model.md`, A-08…A-11, A-14, A-18, A-20); poi ridisegno in Visual Paradigm e PR verso `develop` con P3 come reviewer.
- **Commit/PR:** `c2f6e06`.

### 2026-11-24 16:25 · S0-EVENTS · docs: congelati eventi di dominio, eventi realtime e porte
- **Cosa:** tipizzati i payload di tutti i 20 eventi di dominio (`domain-events.ts`), riscritto `docs/api/realtime-events.md` (payload, room, ack di `team-progress:join`, protocollo di riconnessione, tipi di notifica con destinatari e payload, porte), aggiunto `TeamMembershipPort.teamsOf(userId)` e il tipo `NotificationType` per `NotifierPort`.
- **Perché:** R06A, R10 e R12 partono da questo contratto. Payload con soli ID e fatti piccoli, mai contenuti degli obiettivi (A-07); destinatari dei team risolti al momento della consegna con i membri attuali (decisione 5b, #61). Il protocollo ora dice "prima join, poi snapshot": con l'ordine inverso un evento poteva cadere tra lo snapshot e l'ingresso nella room. `teamsOf` serve al controllo A-20 in accettazione e a `participations.listForUser` (decisione 4).
- **File:** `backend/src/shared/events/domain-events.ts`, `backend/src/shared/ports/{ports,defaults}.ts`, `backend/tests/unit/core.test.ts`, `docs/api/realtime-events.md`, `docs/design/module-contracts.md`.
- **Come verificare:** `cd backend && npm run typecheck && npm run lint && npx jest tests/unit` (38 test verdi).
- **Prossimi passi:** approvazione di P1 e P3 sulla PR (contract-change); allineare con la #61, che tocca anche `module-contracts.md`.
- **Commit/PR:** `2d007ed`, #74.

### 2026-11-24 16:00 · S0-DATAMODEL / S0-API · direttiva #66: commenti su #4 e #61
- **Cosa:** commentato la #4 (tutti i punti P2 d'accordo e già presenti nel modello congelato, #73) e approvata la #61 con 3 note: lista d'attesa per i team senza endpoint REST, codici d'errore mancanti su waitlist e claim, risposta ANSWER sbagliata = 200 e non errore. Direttiva #66 chiusa.
- **Perché:** la direttiva chiedeva la revisione dei punti dei miei moduli prima del congelamento di modello dati e API.
- **File:** nessuno (solo commenti su GitHub).
- **Come verificare:** commenti su #4, #61 e #66.
- **Prossimi passi:** risposta del coordinatore sulla lista d'attesa dei team.
- **Commit/PR:** #4, #61, #66.

### 2026-11-19 13:56 · SCAFFOLD-E2E · DONE: scaffold e2e mergiato in develop
- **Cosa:** SCAFFOLD-E2E chiuso. La PR #59 è stata mergiata in `develop` (squash `c233d2d`) dopo la #60 del frontend; la issue #53 è stata chiusa a mano.
- **Perché:** nel corpo della #59 c'era `Closes #<53>` con le parentesi angolari, quindi GitHub non ha collegato la issue e non l'ha chiusa al merge (il task risultava ancora READY in `npm run deps`). Da ora nei template si scrive `Closes #53`, senza parentesi.
- **File:** `PROGRESS.md`.
- **Come verificare:** `gh pr view 59` → MERGED; `gh issue view 53` → CLOSED; `npm run deps -- --mine P2`.
- **Prossimi passi:** S0-EVENTS (congelare eventi di dominio, eventi realtime e port), dal 23/11.
- **Commit/PR:** #59 (merge `c233d2d`).

### 2026-11-19 12:43 · SCAFFOLD-E2E · test(e2e): smoke test tutto verde e stack demo provato con backend e frontend reali
- **Cosa:** branch ribasato su `develop` (che contiene SCAFFOLD-BE, #57). In una copia di lavoro temporanea, unita al branch di Vincenzo `chore/scaffold-frontend` (PR #60, non ancora mergiata), ho eseguito l'intera suite: 6/6 verdi (health, home "backend ok", orologio; desktop e mobile). Lo stack demo parte con tutti e tre i container healthy: `/health` risponde `ok`/`up`, i deep link della SPA (`/missions`) danno 200 da nginx, i 7 seed vengono eseguiti, `POST /__test__/reset` dà 404 (il router di test non è esposto in demo).
- **Perché:** erano i due controlli rimasti in sospeso nella voce precedente, in attesa del frontend. Nessun file del codice cambia: le fixture e la configurazione combaciano già con quanto fatto da P1 e P3. Il DB dei test è stato avviato sulla porta 5433, perché sulla 5432 di questo PC gira un PostgreSQL locale (lo prevede già `DB_PORT` in `.env.example`).
- **File:** `PROGRESS.md`.
- **Come verificare:** con il frontend di #60 presente: `docker compose up -d db`, poi `cd e2e && npx playwright test` → 6 passed; `docker compose -f docker-compose.demo.yml up -d --build --wait` → 3 container healthy, http://localhost:4200 mostra "backend ok · database up".
- **Prossimi passi:** mergiare questa PR dopo la #60, altrimenti su `develop` i 2 test della home fallirebbero (manca il frontend); review di Domenico.
- **Commit/PR:** #59.

### 2026-11-18 18:15 · SCAFFOLD-E2E · fix(e2e): orologio ripristinato anche se il test fallisce, stack demo solo in locale
- **Cosa:** nello smoke test l'orologio del server torna a 0 in un `finally`; in `docker-compose.demo.yml` le porte di backend e frontend sono pubblicate solo su `127.0.0.1`.
- **Perché:** emerso dalla review del commit precedente. Se un controllo falliva dopo lo spostamento a +1h, tutti i test successivi vedevano il server avanti di un'ora (fallimenti a catena, gravi quando arriveranno i test del timer di R04). Il `TOKEN_SECRET` di default della demo è nel repo pubblico: con le porte aperte su tutta la rete (es. Wi-Fi dell'università) chiunque potrebbe firmare token validi.
- **File:** `e2e/tests/smoke.spec.ts`, `docker-compose.demo.yml`.
- **Come verificare:** `cd e2e && npx tsc --noEmit`; `docker compose -f docker-compose.demo.yml config` mostra `host_ip: 127.0.0.1` sulle due porte.
- **Prossimi passi:** invariati (rebase dopo SCAFFOLD-BE e SCAFFOLD-FE, smoke test verde, prova dello stack demo, PR).
- **Commit/PR:** da aggiungere.

### 2026-11-18 17:30 · SCAFFOLD-E2E · test(e2e): Playwright, fixture, smoke test e stack demo
- **Cosa:** creata la cartella `e2e/` (Playwright con i progetti `desktop-chromium` 1280×800 e `mobile-chromium` 390×844, `webServer` per backend in `NODE_ENV=test` con `db:reset` e frontend dev server, `globalSetup` che chiama `POST /api/v1/__test__/reset`), le fixture `api`, `auth` (stub `loginAs`, `TODO(R01, P1)`), `clock` (`setServerClockOffset`), `users` (account demo §7.6), `tests/smoke.spec.ts`; aggiunto `docker-compose.demo.yml` (db + backend + frontend).
- **Perché:** è la parte E2E dello scaffold (`docs/design/scaffold-spec.md` §7.3–§7.4, issue #53). Endpoint, variabili e porte sono presi dal branch `chore/scaffold-backend` di P3, così combaciano. I test girano con un solo worker perché condividono il DB di test. Lo stack demo ha un nome di progetto e un volume propri (non tocca il DB di sviluppo) e lancia anche i seed, altrimenti gli account demo non esisterebbero.
- **File:** `e2e/`, `docker-compose.demo.yml`.
- **Come verificare:** `cd e2e && npm ci && npx tsc --noEmit && npx playwright test --list` (6 test). Contro il backend di `chore/scaffold-backend` in `NODE_ENV=test`: 4/6 verdi (health, reset, orologio, su desktop e mobile); i 2 test della home attendono il frontend (SCAFFOLD-FE) e `npx playwright install chromium`.
- **Prossimi passi:** rebase dopo il merge di SCAFFOLD-BE e SCAFFOLD-FE, smoke test tutto verde, `docker compose -f docker-compose.demo.yml up --build` (da verificare: il Dockerfile del frontend deve servire nginx sulla porta 80), poi PR `chore/scaffold-e2e` → `develop` con review di Domenico.
- **Commit/PR:** da aggiungere.

## P3 – Domenico Panaro

### 2026-12-30 14:05 · COORD · R02-BE mergiata, review dopo il merge della #113, contract-change #110 chiusa, barra 19/52
- **Cosa:** Vincenzo ha risposto il 30/12 al controllo sulla #105 e ha chiuso la direttiva: la PR #113 (R02-BE) è stata approvata e mergiata da Matteo alle 13:12 (`8f735e1`) e ha chiuso la #95; la parte 2 di R02 è in bozza nella #116. Ho fatto la review della #113 dopo il merge (commento `issuecomment-8220958246`). Chiusa la contract-change #110: sono d'accordo tutti e tre e la correzione è entrata con la #111 (`b1fa5d4`). Barra del README aggiornata con `npm run progress`: 19/52 task (37%), 4/15 requisiti.
- **Perché:** la review controlla gli invarianti di sicurezza del modulo `missions`. Va bene: `answerHash` non è mai in un DTO, l'ora viene da `clock.now()`, l'autorizzazione è nel service (404 prima di 403), `authorId` viene sempre dal viewer, `EditPolicy` segue A-06. Problema trovato: nella preview di una missione SECRET_TIMED `toLocationDto` arrotonda lat/lng ma restituisce `placeName` esatto (per esempio "Piazza del Plebiscito"), quindi la posizione si capisce lo stesso, contro A-07; il test della preview non lo vede perché `toMatchObject` controlla solo lat, lng e `approximate`. Il codice è di Vincenzo: gli ho chiesto una PR `fix/R02-BE-preview-place-name` con `placeName: null` nella preview e il test. La review è arrivata dopo il merge perché la PR è stata approvata 5 minuti dopo essere passata a "ready": la regola CODEOWNERS (Matteo per `missions`) era rispettata, la mia review non era obbligatoria.
- **File:** `README.md` (barra), `PROGRESS.md`; su GitHub #113 e #110.
- **Come verificare:** `gh pr view 113 --comments`; `gh issue view 110`; `npm run deps -- R02-BE` (DONE); `npm run progress -- --print`.
- **Prossimi passi:** controllare la PR di correzione di Vincenzo. R07 (Vincenzo) e R04 (Matteo) ora possono partire; il mio R08 aspetta R07.
- **Commit/PR:** questo commit.

### 2026-12-29 20:42 · DOC-DESIGN-DRAFT · DONE: bozze di design mergiate (#90)
- **Cosa:** la PR #90 è stata mergiata il 27/12 (approvata da Matteo e Vincenzo, `6c75c20`) e ha chiuso la #17. Nel repository ci sono il diagramma dei componenti (`docs/uml/components.puml`), il modello di dominio e le classi di design (`docs/uml/domain-class.puml`), i capitoli `class-diagram.md` e `persistence.md` e i PNG in `docs/ingsw/img/`. Barra del README aggiornata con `npm run progress` (17/52 task).
- **Perché:** l'Appendice C chiede diagramma delle classi di design e modello di persistenza; averli in bozza adesso, mentre i moduli si scrivono, permette di confrontarli con il codice a ogni PR invece di ricostruirli alla fine. Il ridisegno in Visual Paradigm resta in DOC-ARCH (#39), come annotato nella #17.
- **File:** `README.md` (barra), `PROGRESS.md`; i file della bozza sono arrivati con la #90.
- **Come verificare:** `npm run deps -- DOC-DESIGN-DRAFT` (DONE); `npm run progress -- --print`; aprire i tre capitoli in `docs/ingsw/02-design/`.
- **Prossimi passi:** DOC-ARCH dopo il freeze: ridisegno in Visual Paradigm, diagrammi di sequenza, sezioni "To complete in DOC-ARCH" dei tre capitoli.
- **Commit/PR:** #90 (`6c75c20`); questa voce nella #112.

### 2026-12-29 20:41 · UI-STYLE · DONE: stile comune e menu che segue la sessione (#109)
- **Cosa:** la PR #109 è stata mergiata da Matteo il 29/12 (`80c4e82`) dopo la sua nuova approvazione; ha chiuso la #108. Prima del merge era servito un altro merge di `develop` nel branch (`386618b`, conflitto solo in `PROGRESS.md` dopo #107 e #90; nessun file di codice cambiato su `develop`).
- **Perché:** chiude il task aggiunto dalla ripianificazione (#103) con l'accordo di tutti sulla contract-change #104. Da qui le pagine nuove (R02, R04, R06A, R08) usano i token e le classi comuni di `frontend/src/styles/`, documentati in `docs/design/ui-style.md`.
- **File:** nessuno in più; il lavoro è nella #109.
- **Come verificare:** `npm run deps -- UI-STYLE` (DONE); su `develop` `cd frontend && npm test && npm run build`, `cd e2e && npx playwright test`.
- **Prossimi passi:** chiudere la contract-change #104 (il codice è mergiato). Dopo il merge della #111 (R06A): la campanella usa una classe locale `.badge` che si somma a quella globale (osservazione nella review della #111), da sistemare con Matteo se lui non la cambia.
- **Commit/PR:** #109 (`80c4e82`).

### 2026-12-29 20:40 · COORD · review di R06A, contract-change #110, controllo su R02-BE, direttive #91 e #92 chiuse
- **Cosa:** 26/12: commento sulla #104 che rimanda alla #109; chiuse le direttive #91 e #92 (R02 e R06A erano partiti, le date nuove sono in #105 e #106). 29/12: d'accordo sulla contract-change #110 di Matteo (Socket.IO agganciato dopo Express) e approvata la PR #111 di R06A con quattro osservazioni non bloccanti; commento sulla #105 a Vincenzo perché la PR di R02-BE, prevista per il 28/12, non c'è (risposta entro il 30/12 alle 21:00).
- **Perché:** la #110 corregge un errore dello scaffold (mio): `engine.io` `attach()` copia gli handler `request` presenti in quel momento, Express aggiunto dopo riceveva anche `/socket.io/` e la doppia risposta (`ERR_HTTP_HEADERS_SENT`) chiudeva il processo alla prima connessione. Verificato nel codice di `engine.io` 6.6.11 e `socket.io` 4.8.4: le opzioni CORS restano e `io.close()` chiude ancora il server HTTP. R02-BE aveva un giorno di margine, ora usato: blocca R07 e R04, che è sul percorso critico verso il freeze del 4/02.
- **File:** `PROGRESS.md`; su GitHub #104, #91, #92, #105, #110, #111.
- **Come verificare:** `gh issue view 110 --comments`; `gh pr view 111 --comments`; `gh issue view 105 --comments`; `npm run directive -- --list`.
- **Prossimi passi:** il 30/12 sera controllare la risposta di Vincenzo; senza risposta, ripianificare R04 e R07 o prendere una parte di R02-BE. La #111 si mergia dopo l'accordo di Vincenzo sulla #110.
- **Commit/PR:** #112.

### 2026-12-26 21:27 · UI-STYLE · rebase su develop, issue #108 e allineamento di GitHub alla ripianificazione
- **Cosa:** branch di UI-STYLE ribasato su `develop` (dopo #101, #102, #103), voce del 21/12 corretta (E2E 12/12). Su GitHub, dopo il merge della #103: `npm run issues:sync` ha creato la issue #108 di UI-STYLE (stato `ready` con il workflow `deps-labeler`), scadenze delle milestone M3–M7 aggiornate (29/12, 10/01, 22/01, 04/02, 05/03) e riga "Window" aggiornata nelle 23 issue dei task spostati.
- **Perché:** la contract-change #104 ha l'accordo di Vincenzo (23/12, locator di E2E-01) e di Matteo (23/12, che chiede di tenere lo spazio `topbar-actions` nella barra in alto per la campanella di R06A: resta in `shell.html`). `issues:sync` crea solo le issue mancanti e non aggiorna milestone e issue esistenti, quindi date e scadenze andavano corrette a parte; `--refresh-bodies` non è stato usato perché riscrive tutte le 52 issue.
- **File:** `PROGRESS.md`; su GitHub la issue #108, le milestone M3–M7 e le issue dei task spostati.
- **Come verificare:** `npm run deps -- UI-STYLE` (READY); `gh api repos/Mynamesdsuper/sidequest-group40/milestones`; `cd frontend && npm run lint && npm run typecheck && npm test && npm run build`; `cd e2e && npx playwright test`.
- **Prossimi passi:** review di Vincenzo; dopo il merge, voce DONE e domande d'esame.
- **Commit/PR:** #109.

### 2026-12-22 16:56 · R10 · docs(design): transizioni degli inviti di team (contract-change #89)
- **Cosa:** nella tabella "State transitions" di `docs/design/data-model.md` (MissionInvitation e TeamInvitation) aggiunte le due transizioni concordate nella #89: `PENDING → REVOKED` anche quando la squadra si scioglie, e `ACCEPTED → PENDING` (solo inviti di team) quando un ex membro viene invitato di nuovo; un membro ancora attivo riceve 409 `ALREADY_MEMBER`.
- **Perché:** con `UNIQUE (teamId, inviteeId)` (TI1) l'ex membro ha ancora la riga in `ACCEPTED`, e la tabella congelata permetteva la riapertura solo da `DECLINED`/`REVOKED`: senza la modifica non potrebbe rientrare, contro TM1. Gli inviti pendenti di una squadra sciolta non devono più essere accettabili (A-19). Il codice di R10 (#88) si comporta già così (`TeamRoster.assertCanJoin`, revoca nello scioglimento in `team.repository.ts`); accordo di Matteo il 20/12 e di Vincenzo il 22/12.
- **File:** `docs/design/data-model.md`.
- **Come verificare:** confronto con `backend/src/modules/teams/services/team-invitation.service.ts` e `team.repository.ts`; i test di integrazione di `backend/tests/integration/teams.test.ts` coprono reinvito dopo l'uscita e scioglimento.
- **Prossimi passi:** nessuno per R10; gli inviti di missione (R08) restano invariati.
- **Commit/PR:** #107.

### 2026-12-22 16:54 · COORD · PR della ripianificazione, contract-change UI-STYLE e nuove direttive
- **Cosa:** aperta la PR #103 (ripianificazione + task UI-STYLE, revisori Vincenzo e Matteo); aperta la contract-change #104 per lo stile comune e il menu che segue la sessione (file condivisi del frontend e un locator della E2E-01 di P1); create le direttive #105 (P1: R02-BE entro il 28/12, poi R07 e R03; risposta sulla #104) e #106 (P2: R06A entro il 29/12; risposte su #98, #100, #104; review di #101 e #102), con scadenza 24/12. Approvate le PR #101 e #102 di Vincenzo (codice e documentazione della #98 e della #83), d'accordo sulla #100, mergiata la #99.
- **Perché:** il controllo del 22/12 sulla #91 è positivo: Vincenzo ha confermato e ha aperto `feature/R02-BE-missions` oggi, quindi le date dello scenario B valgono senza ricalcolo (R02-BE ha un giorno di margine, R06A nessuno). Le direttive rendono ufficiali le nuove finestre e raccolgono le risposte che bloccano R06A (#98, review di #101/#102 da parte di Matteo per CODEOWNERS). La PR del codice UI-STYLE si apre solo dopo il merge della #103 e l'accordo di tutti sulla #104.
- **File:** `PROGRESS.md`; su GitHub #103, #104, #105, #106, review di #101 e #102, commento sulla #100.
- **Come verificare:** `npm run directive -- --list`; `gh pr view 103`; `gh issue view 104`.
- **Prossimi passi:** dopo il merge della #103: `npm run issues:sync` (issue di UI-STYLE), scadenze delle milestone M3–M7 su GitHub, riga "Window" delle issue dei task spostati; PR di UI-STYLE dopo gli accordi sulla #104; PR `docs(design)` per la #89.
- **Commit/PR:** #103.

### 2026-12-22 03:40 · COORD · accordo sulla contract-change #98 (token del socket e revoca delle sessioni)
- **Cosa:** commentato l'accordo di P3 nella #98 di Matteo (R06A): funzione pubblica `auth.authenticateToken(token)` per l'handshake Socket.IO ed evento di dominio `user.sessions.revoked`, con cui `notifications` disconnette i socket di un utente dopo logout, cambio password o sospensione.
- **Perché:** il gateway deve applicare la stessa regola di `requireAuth` (firma, scadenza, `tokenVersion`, utente non sospeso) senza copiarla né importare file interni di `auth`; senza l'evento un utente sospeso continuerebbe a ricevere notifiche (A-02, A-04). Proposto che l'evento lo emetta `users`, perché `tokenVersion` cresce solo in tre punti di `user.repository.ts` (`incrementTokenVersion`, `updatePasswordHash`, `setStatus` verso `SUSPENDED`): così lo emette solo il modulo che possiede il dato e nessun caso viene dimenticato. `auth` e `users` sono di Vincenzo: se è d'accordo ma non ha tempo, Matteo può aprire la PR con lui come revisore obbligatorio (CODEOWNERS).
- **File:** nessuno (commento nella #98).
- **Come verificare:** `gh issue view 98 --comments`.
- **Prossimi passi:** accordo di Vincenzo nella #98, poi la PR; per R12 le room di squadra ricevono la stessa disconnessione senza modifiche.
- **Commit/PR:** #98 (commento del 22/12); questa voce nella PR #103.

### 2026-12-22 01:05 · R10 · DONE: squadre di esplorazione mergiate su `develop`
- **Cosa:** la PR #88 è stata mergiata con squash su `develop` il 21/12 (`a9f185f`) dopo le approvazioni di Matteo e di Vincenzo; la issue #14 si è chiusa con `Closes #14`. Entrano il modulo `teams` (migrazione, dominio `TeamName`/`TeamRoster`/`TeamInvitationState`, `TeamRepository`, `TeamService`, `TeamInvitationService`, 13 rotte, `TeamMembershipPort`, seed `04-teams`), le pagine `/teams` e `/teams/:id`, la E2E-09 e la riga di tracciabilità. Barra del README ricalcolata: 15/51 task, 2/15 requisiti.
- **Perché:** R10 è il primo requisito di P3 e il primo del pacchetto B: R11 (partecipazione di squadra) e R12 (aggiornamenti live) si appoggiano su `TeamMembershipPort` e sugli eventi `team.*`. La barra la aggiorna solo il coordinatore a ogni task chiuso, per non riscrivere lo stesso blocco del README su più branch.
- **File:** `README.md` (barra); il codice è nella #88.
- **Come verificare:** `npm run deps -- R10` → DONE; su `develop` i workflow `ci` e `sonar` di `a9f185f` sono verdi; `cd e2e && npx playwright test` → 12 test verdi (E2E-09 su desktop e mobile). Nota: dopo il pull di `develop` va lanciato `cd backend && npm run db:migrate`, altrimenti `/teams` risponde 500 (tabella `TeamInvitations` mancante, errore `42P01`).
- **Prossimi passi:** contract-change #89 (manca l'accordo di Vincenzo), poi la PR `docs(design)` su `data-model.md` con `Closes #89`; R11 resta bloccato da R04, R05A e R05B.
- **Commit/PR:** #88 (`a9f185f`); questa voce nella PR #99.

### 2026-12-22 01:00 · DOC-SONAR · DONE: contract-change #80 chiusa, nessun problema aperto su SonarCloud
- **Cosa:** la PR #97 (`fix/sonar-shared-findings`) è stata mergiata su `develop` il 21/12 (`d1153fc`) e ha chiuso la #80. Sull'analisi di `develop` dopo il merge di R10: 0 bug, 0 code smell, 0 vulnerabilità, duplicazione 0%, copertura 96,3% su 3339 righe. S9383 (`server.ts`) e S8786 (regex `EMAIL`) risultano `FIXED` dal 21/12; S2187 (`module-boundaries.test.ts`) risulta già `FIXED` dal 18/12.
- **Perché:** il falso positivo S2187 previsto nella voce del 13/12 non serve più, perché SonarCloud ha chiuso da solo il problema in un'analisi successiva; segnarlo a mano avrebbe lasciato una "resolution" manuale da spiegare nel report. Questi numeri sono il punto di partenza del report SonarCloud di DOC-SONAR (#40).
- **File:** nessuno (il codice è nella #97).
- **Come verificare:** `gh issue view 80` → CLOSED; API pubblica `https://sonarcloud.io/api/issues/search?componentKeys=Mynamesdsuper_sidequest-group40&rules=typescript:S2187,typescript:S9383,typescript:S8786` → tre problemi `CLOSED`/`FIXED`.
- **Prossimi passi:** DOC-SONAR dopo FREEZE (report, commento, eventuali correzioni).
- **Commit/PR:** #97 (`d1153fc`); questa voce nella PR #99.

### 2026-12-21 21:52 · UI-STYLE · feat(ui): stile comune "mappa da campo" e menu che segue la sessione (in locale)
- **Cosa:** nuovi token in `_tokens.scss` (OKLCH, tema chiaro e scuro): neutri tinti verso il verde-petrolio, primario verde-petrolio per azioni e pagina corrente, accento vermiglio riservato a missioni segrete e timer; scala tipografica fissa, raggi, ombre, durate e scala degli z-index. Stati completi di pulsanti e campi, classi `badge`, toast e banner con sfondo tinto, layout con logo, icona del menu in SVG e navigazione su `surface-2`. Il menu ora mostra "Log in" solo ai visitatori, le pagine personali e "Log out" solo a chi è collegato, "Admin" solo agli amministratori (`visibleLinks()` con 4 test). Documento `docs/design/ui-style.md` con scelte, tabella dei contrasti e screenshot prima/dopo.
- **Perché:** fino a oggi c'era solo lo stile di default dello scaffold, e il menu (lista fissa) mostrava "Log in" dopo il login e "Admin" a tutti. Tra tre direzioni disegnate (campo, segnaletica, indaco) Domenico ha scelto "campo": calma e leggibile all'aperto, con il colore che ha un significato. Senza librerie UI e senza dipendenze (ADR 0006). Nascondere una voce del menu è solo comodità: guard e backend controllano comunque.
- **File:** `frontend/src/styles/`, `frontend/src/app/core/layout/` (nav-links, shell, nuovo `nav-links.spec.ts`), `frontend/src/app/shared/ui/` (toast, dialog, banner, empty state), `frontend/src/app/app.spec.ts`, `e2e/tests/p1-e2e-01-account-lifecycle.spec.ts` (il pulsante "Log out" cercato dentro `main`, perché ora ce n'è uno anche nel menu), `docs/design/ui-style.md`, `docs/design/img/`.
- **Come verificare:** `cd frontend && npm run lint && npm run typecheck && npm test && npm run build` (36 test verdi); `cd e2e && npx playwright test` (12/12, compresa E2E-09 di R10); tutte le 46 coppie di colori superano WCAG AA (tabella in `ui-style.md`).
- **Prossimi passi:** push e PR dopo l'accordo dei tre sulla contract-change #104 e il merge della ripianificazione #103 (entrambi arrivati il 23/12): vedi la voce del 26/12.
- **Commit/PR:** da aggiungere.

### 2026-12-21 03:47 · COORD · chore(plan): nuovo task UI-STYLE per la grafica d'insieme
- **Cosa:** nuovo task **UI-STYLE** (P3, M4, 24/12 → 06/01): palette, tipografia, spaziature e icone descritte in `docs/design/ui-style.md`; token (`_tokens.scss`, tema chiaro e scuro), componenti `shared/ui` e layout ridisegnati con contrasto WCAG AA; menu laterale che segue la sessione (oggi è una lista fissa dello scaffold: mostra "Log in" anche dopo il login e "Admin" a tutti). QA-RESPONSIVE (P1) ora è bloccato anche da UI-STYLE.
- **Perché:** oggi tutte le schermate usano lo stile di default dello scaffold e nel piano non c'era un lavoro sulla grafica comune. Le pagine di R02–R12 arrivano tra il 29/12 e il 03/02: fissare lo stile prima evita di rifare ogni pagina dopo e dà un'app coerente per la demo TECWEB. Le pagine dei requisiti usano già i token e i componenti condivisi, quindi cambiano aspetto senza toccare i file di P1 e P2. Senza librerie UI e senza nuove dipendenze (ADR 0006). I file sono condivisi: serve una contract-change prima della PR.
- **File:** `docs/plan/tasks.json`, `docs/plan/task-details.json`, `docs/plan/PLAN.md` (grafo, Gantt, M4, lista P3, QA-RESPONSIVE, checklist TECWEB), guide P1 e P3, PDF rigenerati.
- **Come verificare:** `npm run plan:validate` (52 task, 0 avvisi), `npm run deps -- UI-STYLE` (READY).
- **Prossimi passi:** issue di contract-change (bozza pronta) e, dopo il merge, `npm run issues:sync` per la issue del task.
- **Commit/PR:** #103.

### 2026-12-21 03:39 · COORD · chore(plan): ripianificazione dopo il ritardo di R02 e R06A (scenario B)
- **Cosa:** nuove date dal M3 in poi. R06A 22/12 → 29/12, R10 chiude entro il 23/12, R07 29/12 → 07/01, R04 30/12 → 10/01, R03 e R08 08/01 → 17/01, R05A 11/01 → 16/01, R05B 17/01 → 22/01, R11 23/01 → 29/01, R12 30/01 → 03/02, **FREEZE 04/02**, documentazione completa 05/03, **REL-V1 20/03**, SUBMIT 21/03 → 25/03 (consegna interna invariata). Milestone M3–M7 spostate alla scadenza del loro ultimo task.
- **Perché:** R06A (previsto dal 07/12) e R02 (dal 21/12) partono solo il 22/12. Lo scenario A (solo slittamento) portava SUBMIT oltre il 31/03; lo scenario B accorcia le finestre di R07, R04, R03, R08, R05A, R05B, R09, R11, R06B, R12 e sfrutta la divisione di R02 (#94): R04 e R07 partono dopo R02-BE (28/12) invece che dopo tutto R02. Cammino critico: R06A → R04 → R05A → R05B → R11 → R12 → FREEZE; ogni giorno di ritardo in più su R06A sposta FREEZE di un giorno (R02-BE ha un giorno di margine). Margine sul 31/03: 6 giorni.
- **File:** `docs/plan/tasks.json`, `docs/plan/milestones.json`, `docs/plan/PLAN.md` (scadenze, nota di ripianificazione, Gantt, milestone, liste per persona, tabella documenti), `docs/plan/START-HERE.md`, le tre guide, PDF rigenerati.
- **Come verificare:** `npm run plan:validate` (0 avvisi; prima c'erano R04/R07 che partivano prima di R02-BE), `npm run deps -- --all`; le date di PLAN e guide coincidono con `tasks.json` (controllo con script).
- **Prossimi passi:** dopo il merge: date delle milestone su GitHub (`issues:sync` non aggiorna quelle esistenti) e corpi delle issue dei task spostati; nuove directive a Vincenzo e Matteo con le date.
- **Commit/PR:** #103.

### 2026-12-20 20:48 · DOC-DESIGN-DRAFT · PNG dei diagrammi da PlantUML; ridisegno in Visual Paradigm spostato a DOC-ARCH
- **Cosa:** generati con PlantUML 1.2026.10 i PNG dei quattro diagrammi e messi in `docs/ingsw/img/`: `components.png`, `domain-model.png`, `design-classes.png`, `er.png`. Collegati nei capitoli `architecture.md` §2, `class-diagram.md` §2 e §3, `persistence.md` §2, con la nota che sono bozze da sostituire con il disegno in Visual Paradigm.
- **Perché:** è la prima verifica che i `.puml` si visualizzano (nessun errore di sintassi). Visual Paradigm Community Edition non importa né PlantUML né XMI (funzioni delle edizioni a pagamento), quindi il ridisegno è tutto manuale. Come per DOC-STATE (#78, concordato con Matteo), la bozza usa l'export di PlantUML e il ridisegno in VP passa a DOC-ARCH, che lo prevede già nel titolo e lavora sul codice definitivo: così non si ridisegna due volte. Per DOC-ARCH si verifica se il corso o l'università danno una licenza accademica di VP (con l'import XMI le classi entrerebbero da sole).
- **File:** `docs/ingsw/img/components.png`, `domain-model.png`, `design-classes.png`, `er.png`; `docs/ingsw/02-design/architecture.md`, `class-diagram.md`, `persistence.md`.
- **Come verificare:** aprire i tre capitoli nell'anteprima Markdown; `java -jar plantuml.jar -tpng docs/uml/*.puml` rigenera gli stessi PNG.
- **Prossimi passi:** PR #90 pronta per la review di Vincenzo, con `Closes #17`; ridisegno in VP in DOC-ARCH.
- **Commit/PR:** #90.

### 2026-12-20 19:44 · COORD · issue di R02-BE, barra aggiornata e skill `session-start`
- **Cosa:** dopo il merge della #94: `npm run issues:sync` ha creato la #95 (R02-BE, M4, `status:ready` con `npm run deps -- --sync-labels`); la #12 è rinominata "R02 part 2" (milestone M4, nuova finestra 22/12–01/01, checklist e file del solo frontend); nelle #15 (R07) e #16 (R04) il blocco è ora #95. Barra del README ricalcolata (14/51 task, 1/15 requisiti, dopo il merge della #87). Nuova opzione `npm run progress -- --print` (stampa senza scrivere il README) e nuova skill `.claude/skills/session-start/` per tutti e tre: identifica il membro, sincronizza con `develop`, mostra le barre, `deps --mine`, le directive e le PR in attesa; `CLAUDE.md` §3b e §7 rimandano a essa.
- **Perché:** senza la #95 Vincenzo non poteva aprire la PR del backend con `Closes #…`, e le issue di R04 e R07 indicavano ancora il vecchio blocco. La barra la vede ognuno a inizio sessione con `--print`, ma il README lo riscrive solo il coordinatore con una PR: i numeri cambiano solo quando una issue si chiude al merge, e lo stesso blocco riscritto su più branch andrebbe in conflitto. La skill rende uguale per tutti la routine di inizio sessione che il §3b già chiedeva.
- **File:** `scripts/progress.mjs`, `README.md`, `CLAUDE.md`, `.claude/skills/session-start/SKILL.md`; su GitHub le issue #95, #12, #15, #16.
- **Come verificare:** `npm run progress -- --print` non modifica file (`git status` pulito); `node --test scripts/progress.test.mjs` → 3 test verdi; `npm run deps -- R02-BE` → READY; `npm run deps -- R04` → bloccato da R02-BE e R06A.
- **Prossimi passi:** la cartella `.claude/` va tolta nel CLEANUP (#48) insieme a `CLAUDE.md`; controllo del 22/12 e nuove date di R04, R07 e successivi.
- **Commit/PR:** `8a662dd`, PR #96.

### 2026-12-20 18:48 · COORD · chore(plan): R02 diviso in backend (R02-BE) e frontend (R02)
- **Cosa:** nel piano R02 diventa due task di Vincenzo: **R02-BE** (modello `Missions`, ciclo di vita, API REST, seed; 22/12 → 28/12) e **R02** (pagine delle missioni, mappa, E2E-02; 22/12 → 01/01, chiude il requisito). R04 e R07 ora sono bloccati solo da R02-BE; R03 e FREEZE restano bloccati da R02. Entrambi passano da M3 a M4. Aggiornati `tasks.json`, `task-details.json`, `PLAN.md` (tabella requisiti, grafo, Gantt, milestone, lista P1), le tre guide e i PDF rigenerati.
- **Perché:** R02 (scadenza 20/12) e R06A non sono partiti e bloccano R04 e R07, quindi a cascata R08, R11 e la consegna. Con lo slittamento puro (durate invariate) SUBMIT cadrebbe dopo il 31/03; dividere R02 come è stato fatto per R01 (#82/#84/#85) permette a Matteo e a Vincenzo di iniziare R04 e R07 appena è mergiato il backend, mentre le pagine di R02 vanno avanti in parallelo. È la leva 1 della bozza di ripianificazione per il controllo del 22/12.
- **File:** `docs/plan/tasks.json`, `docs/plan/task-details.json`, `docs/plan/PLAN.md`, `docs/guides/P1-vincenzo-lubrano.md`, `docs/guides/P2-matteo-marino.md`, `docs/guides/P3-domenico-panaro.md`, PDF del piano e delle guide.
- **Come verificare:** `npm run plan:validate` → "Plan OK: 51 tasks", con 2 avvisi attesi (R04 e R07 iniziano il 21/12, prima della fine di R02-BE: le loro date si aggiornano con la ripianificazione del 22/12).
- **Prossimi passi:** accordo di Vincenzo (il task è suo) e di Matteo; dopo il merge `npm run issues:sync` per creare la issue di R02-BE e rinominare la #12 in "R02 part 2"; poi le nuove date di R04, R07 e successivi.
- **Commit/PR:** `2278fcd`, PR #94.

### 2026-12-20 02:59 · COORD · chore: barra di avanzamento nel README
- **Cosa:** nuovo script `npm run progress` (`scripts/progress.mjs`) che riscrive nel README, tra i marker `<!-- progress:start -->` e `<!-- progress:end -->`, le barre di avanzamento: task del piano chiusi (13/50, 26%), requisiti R01–R12 (1/14, 7%) e task per persona. Self-check con `node:test` in `scripts/progress.test.mjs`.
- **Perché:** chi apre il repository vede subito a che punto siamo senza lanciare `npm run deps -- --all`. I numeri vengono dalle stesse fonti di `deps` (piano in `tasks.json` + issue `task:<ID>` chiuse = DONE), quindi non si possono scrivere a mano sbagliati. La percentuale conta i task e non i giorni: pesata sulla durata pianificata sarebbe il 17%, perché i task chiusi finora sono soprattutto quelli brevi di setup.
- **File:** `scripts/progress.mjs`, `scripts/progress.test.mjs`, `package.json`, `README.md`.
- **Come verificare:** `node --test scripts/progress.test.mjs` (3 test verdi); `npm run progress` aggiorna il blocco nel README.
- **Prossimi passi:** il coordinatore rilancia `npm run progress` a ogni task chiuso o milestone (la CI non può pushare su `develop`, quindi non è automatico).
- **Commit/PR:** `2d503d2`, PR #93 (revisori Vincenzo e Matteo).

### 2026-12-20 02:56 · COORD · directive #91 (P1, R02) e #92 (P2, R06A)
- **Cosa:** create due directive con priorità alta e scadenza 22/12: #91 a Vincenzo (avviare R02, review di #88, #89 e #90, PR `docs(design)` per la #83) e #92 a Matteo (avviare R06A, merge della #87, nuova approvazione della #81, risposta su #80 e #89). Sollecitati anche con commenti su #88, #89, #81 e #80.
- **Perché:** R06A doveva chiudersi il 16/12 e R02 scade il 20/12, ma nessuno dei due ha un branch. Sono sul percorso critico: bloccano R04 e R07, e a cascata R08 e R11 (miei, dal 04/01 e dal 18/01).
- **File:** `PROGRESS.md` (questa voce); su GitHub le issue #91 e #92.
- **Come verificare:** `npm run directive -- --list`.
- **Prossimi passi:** controllare risposte e branch il 22/12; se R02 o R06A non partono, ripianificare R08 e R11 con il team.
- **Commit/PR:** questa voce nella #90.

### 2026-12-20 02:45 · DOC-DESIGN-DRAFT · docs(ingsw): bozze di diagramma dei componenti, diagrammi delle classi e capitolo sulla persistenza
- **Cosa:** `docs/uml/components.puml` (diagramma UML dei componenti: SPA, gateway, 8 moduli con i port forniti e usati, core condiviso, DB). `docs/uml/domain-class.puml` con due diagrammi: modello di dominio (16 entità, associazioni con molteplicità, enumerazioni) e classi di design dei moduli già fatti (`auth`, `users`, `teams` della #88) con port, Repository, adapter ed EventBus, più le classi pianificate `TimerPolicy` e `TeamProgressReducer`. Nuovi capitoli `docs/ingsw/02-design/class-diagram.md` e `persistence.md`. In `architecture.md` applicate le note 3 e 4 di Vincenzo sulla #77 (Repository come classi sopra i modelli; `auth` non tocca `Users`); le note 1 e 2 (verifica completa del token nell'handshake Socket.IO, codici d'errore del socket) sono registrate tra i punti di DOC-ARCH, perché dipendono dalla contract-change #83 e dal contratto degli eventi di P2.
- **Perché:** l'Appendice C chiede il diagramma delle classi di design e il modello di persistenza con entità, vincoli e relazioni. Il capitolo sulla persistenza spiega il *perché* (PostgreSQL, Repository, migrazioni, regole sia nel DB sia nel codice, tre tecniche di concorrenza dell'ADR 0005) e rimanda a `data-model.md` per le colonne, così non si duplicano. I pattern sono chiamati come nel corso (ADR 0006): Strategy, Dependency Injection, Adapter, Observer, Repository, Singleton.
- **File:** `docs/uml/components.puml`, `docs/uml/domain-class.puml`, `docs/ingsw/02-design/class-diagram.md`, `docs/ingsw/02-design/persistence.md`, `docs/ingsw/02-design/architecture.md`, `docs/ingsw/02-design/technologies-and-communication.md`.
- **Come verificare:** aprire i `.puml` con l'estensione PlantUML di VS Code o in Visual Paradigm; confrontare `persistence.md` §4 con `data-model.md` e con le migrazioni di `Users` e della #88.
- **Prossimi passi:** ridisegnare i tre diagrammi in Visual Paradigm ed esportare i PNG in `docs/ingsw/img/` (checklist della #17); poi PR con `Closes #17`, review di Vincenzo.
- **Commit/PR:** `3290545`, #90 (bozza).

### 2026-12-20 02:23 · R10 · contract-change #89: transizioni degli inviti di team
- **Cosa:** aperta la contract-change #89 per aggiungere alla tabella "State transitions" di `docs/design/data-model.md` due transizioni degli inviti di team: `ACCEPTED → PENDING` (nuovo invito a un ex membro) e `PENDING → REVOKED` quando la squadra si scioglie. Collegata alla #88 con un commento.
- **Perché:** con `UNIQUE (teamId, inviteeId)` (TI1) un ex membro ha ancora la sua riga in `ACCEPTED`; la tabella congelata permette la riapertura solo da `DECLINED`/`REVOKED`, quindi senza la modifica non potrebbe rientrare, contro TM1. La revoca allo scioglimento era una decisione del piano sulla #14 ma mancava nella tabella. Cambia solo la documentazione, non schema, API o eventi; tocca solo P3.
- **File:** nessuno nel repo (issue #89); dopo l'accordo, PR `docs(design)` su `data-model.md`.
- **Come verificare:** `gh issue view 89`; il comportamento è già coperto dai test di integrazione della #88 (reinvito dopo la rimozione, scioglimento).
- **Prossimi passi:** accordo di Vincenzo e Matteo, poi la PR di documentazione con `Closes #89`.
- **Commit/PR:** #89, #88.

### 2026-12-20 02:01 · R10 · feat(teams): pagine delle squadre, E2E-09 e documentazione
- **Cosa:** frontend `features/teams`: `TeamsApi` (le 13 chiamate REST), pagina "Teams" (`/teams`: le mie squadre con ruolo e numero di membri, creazione, inviti ricevuti con accetta/rifiuta) e pagina della squadra (`/teams/:id`: membri e ruoli, esci; per l'admin invita per nickname, inviti pendenti con revoca, rimuovi, rendi admin, rinomina), con stati di caricamento, vuoto ed errore e `ConfirmDialog` per le azioni irreversibili. Spec E2E-09 `e2e/tests/p3-e2e-09-teams.spec.ts`: alice crea la squadra, invita dave ed erin, entrambi accettano, erin esce, alice passa il ruolo di admin a dave. Riga R10 nella tracciabilità (`docs/ingsw/05-traceability/P3.md`, file creato ora) e stato `done` nella tabella del README.
- **Perché:** completa la Definition of Done di R10. Gli errori dei form (nome già usato, nickname inesistente, squadra piena, invito già pendente) sono mostrati accanto al campo con messaggi chiari, gli altri dal toast dell'interceptor. La pagina di una squadra di cui non si è membri mostra "Team not found", coerente con il 404 del backend (A-16). L'E2E usa tre contesti del browser (un utente ciascuno) e un nome di squadra unico per run e per progetto, perché desktop e mobile condividono lo stesso database.
- **File:** `frontend/src/app/features/teams/`, `e2e/tests/p3-e2e-09-teams.spec.ts`, `docs/ingsw/05-traceability/P3.md`, `README.md`.
- **Come verificare:** `cd frontend && npm run lint && npm test -- --watch=false && npx ng build`; `cd e2e && npx playwright test` (12 test verdi, E2E-09 su desktop 1280 px e mobile 390 px).
- **Prossimi passi:** review di Vincenzo sulla #88; contract-change per la transizione ACCEPTED → PENDING in `data-model.md`.
- **Commit/PR:** `3c51fe5`, #88.

### 2026-12-20 01:56 · R10 · feat(teams): backend di squadre, membri e inviti di squadra
- **Cosa:** modulo `teams` lato backend: migrazione `202612200150-teams-create-teams` (`Teams`, `TeamMemberships`, `TeamInvitations` come da data model congelato), classi di dominio `TeamName`, `TeamRoster`, `TeamInvitationState`, `TeamRepository`, `TeamService` e `TeamInvitationService`, controller e le 13 rotte R10 con `validate()`, binding di `TeamMembershipPort` (`isMember`, `isAdmin`, `membersOf`, `teamsOf`), seed `04-teams` (Night Owls: alice admin, bob; Map Makers: carol admin, dave; un invito PENDING a erin), frammento OpenAPI con `x-status: done` e schemi, README del modulo.
- **Perché:** R10 e A-19: massimo 6 membri, un solo TEAM_ADMIN attivo, l'admin trasferisce il ruolo prima di uscire, l'ultimo membro scioglie la squadra (la riga resta per le partecipazioni di R11, il nome torna libero, gli inviti pendenti diventano REVOKED). Autorizzazione nei service: chi non è membro riceve 404 (A-16), un membro non admin 403. Concorrenza: ogni modifica blocca prima la riga `Team` (`SELECT … FOR UPDATE`) e poi l'invito, sempre in quest'ordine per evitare deadlock; le risposte agli inviti sono `UPDATE … WHERE status = 'PENDING'` (I1). Gli eventi (`team.invitation.created/responded`, `team.member.joined/left`) partono solo dopo il commit; le notifiche le produce `notifications` (R06A, P2). I nickname arrivano dall'API pubblica di `users`, mai dalla tabella. Scelta da segnalare: un invito ACCEPTED viene riaperto come PENDING quando l'ex membro viene invitato di nuovo (TM1 + TI1), transizione che la tabella "State transitions" di `data-model.md` non elenca: serve una piccola contract-change sul documento.
- **File:** `backend/src/modules/teams/`, `backend/src/db/migrations/202612200150-teams-create-teams.ts`, `backend/src/db/seeds/04-teams.ts`, `backend/tests/unit/teams-domain.test.ts`, `backend/tests/integration/teams.test.ts`.
- **Come verificare:** `cd backend && npm test` (183 test verdi, 30 nuovi: valori limite di A-19, due accept concorrenti per l'ultimo posto con un 200 e un 409 `TEAM_FULL`, casi negativi di autorizzazione 404/403); `npm run lint`, `npm run typecheck`.
- **Prossimi passi:** frontend `features/teams` (le mie squadre, dettaglio, inviti ricevuti), E2E-09, riga di tracciabilità, tabella del README; contract-change per la transizione ACCEPTED → PENDING.
- **Commit/PR:** `fc0f78d`, #88.

### 2026-12-20 01:46 · DOC-ARCH-DRAFT · DONE: bozze di architettura, tecnologie e diagramma ER su `develop`
- **Cosa:** la PR #77 è stata mergiata con squash su `develop` il 18/12 (`0eb4aa3`) dopo l'approvazione di Vincenzo; la issue #9 si è chiusa con `Closes #9`. Entrano `docs/ingsw/02-design/architecture.md` (stile, moduli, strati, comunicazione tra moduli, aspetti trasversali, deployment), `docs/ingsw/02-design/technologies-and-communication.md` (tecnologie, REST, Socket.IO, ordine e riconnessione di R12) e `docs/uml/er.puml` (16 tabelle).
- **Perché:** sono la base del capitolo di progettazione del documento INGSW e sbloccano DOC-DESIGN-DRAFT. Vincenzo ha lasciato quattro note non bloccanti da riprendere in DOC-ARCH: l'handshake Socket.IO deve controllare anche `tokenVersion` e lo stato dell'utente (proposta `auth.authenticate(token)`, contract-change da decidere con Matteo); usare sul socket gli stessi codici del REST (`UNAUTHORIZED` e `INVALID_TOKEN`); descrivere il Repository come classi sopra i modelli Sequelize (`UserRepository` in `users`); la riga di `auth` deve dire che passa dalle funzioni account di `users` (#83) e non tocca la tabella.
- **File:** `docs/ingsw/02-design/architecture.md`, `docs/ingsw/02-design/technologies-and-communication.md`, `docs/uml/er.puml`.
- **Come verificare:** `npm run deps -- DOC-ARCH-DRAFT` → DONE; `gh pr view 77`.
- **Prossimi passi:** DOC-DESIGN-DRAFT (READY, finestra 21/12–03/01) con le quattro note; R10.
- **Commit/PR:** #77 (`0eb4aa3`); questa voce nella PR #81.

### 2026-12-20 01:43 · COORD · review della PR #87 (UC-01) e accordo sulla contract-change #83
- **Cosa:** approvata la PR #87 di Matteo (DOC-UC01-DRAFT: use case Cockburn UC-01 e 8 mockup) con tre nit opzionali; commentato nella #83 di Vincenzo l'accordo sulle sei funzioni aggiunte all'API pubblica di `users` per `auth` (`createAccount`, `findAuthByEmail`, `getAuthState`, `incrementTokenVersion`, `getPasswordHash`, `updatePasswordHash`). Aggiornato il branch della #81 con `develop` (conflitto in `PROGRESS.md` risolto tenendo tutte le voci).
- **Perché:** nella #87 scenario ed estensioni seguono A-07 … A-15 e A-25, gli stati coincidono con il diagramma di DOC-STATE e i codici d'errore con `module-contracts.md`; le due scelte d'interfaccia nuove (conferma prima di accettare, tentativi rimasti dopo una risposta sbagliata) vanno bene, ma la seconda richiede che la risposta della submission porti `wrongAnswers` per obiettivo (R05). Nella #83 la soluzione è giusta (entrambi i moduli sono di P1; un secondo modello di `Users` in `auth` divergerebbe), però #82 e #84 sono state mergiate prima dell'accordo di tutti e `module-contracts.md` non è aggiornato: chiesta a Vincenzo una PR `docs(design)` con `Closes #83` e di documentare che `findAuthByEmail` e `getPasswordHash` restituiscono hash di password (protezione possibile: la regola ESLint `local/module-boundaries`). Per `auth.authenticate(token)` (handshake Socket.IO in `notifications`) e per i punti totali (proposto un metodo `totalPoints` sulla `ParticipationQueryPort` esistente invece di una port nuova) servono contract-change separate, decide Matteo.
- **File:** `PROGRESS.md` (questa voce e la risoluzione del conflitto); su GitHub la review della #87 e il commento nella #83.
- **Come verificare:** `gh pr view 87 --json reviewDecision` → APPROVED; `gh issue view 83 --comments`.
- **Prossimi passi:** merge della #81; voce DONE di DOC-ARCH-DRAFT (#77, mergiata il 18/12); R10 (READY, in ritardo); fix della #80 appena Matteo è d'accordo.
- **Commit/PR:** questa voce nella PR #81.

### 2026-12-16 21:16 · CLEANUP · chore(repo): seconda pulizia parziale delle tracce AI e stato del README
- **Cosa:** riformulate senza il nome dell'assistente AI le frasi che non servono al lavoro quotidiano: albero del repository e "How to get started" in `docs/plan/PLAN.md` (ora rimanda al §2 della guida, `npm run setup:dev` e `npm run deps -- --mine Px`), la riga sulle direttive in `docs/plan/START-HERE.md`, la riga sulle guide in `docs/history/overview.md`; rigenerati i PDF del Master Plan e di Start Here. Aggiornata la riga di stato di `README.md` (scaffold e Sprint 0 conclusi, contratti congelati, SonarCloud collegato con link alla dashboard, R01–R12 in sviluppo) e quella di `CLAUDE.md`.
- **Perché:** decisione del coordinatore, come nella prima pulizia (#70): si toglie subito quello che non serve, senza aspettare il CLEANUP (#48), che resta bloccato da STABILIZE, DOC-TRACE e DOC-GIT. Restano di proposito, fino al CLEANUP: `CLAUDE.md` e i rimandi a esso, gli starter prompt delle guide (il team li usa ancora), le voci già scritte di `PROGRESS.md` (sono la storia del progetto), la descrizione del task CLEANUP e la history git (riscriverla ora richiederebbe force-push e un nuovo clone per tutti, con R01, #77 e #80 aperti). La riga "scaffold ready" del README era ferma al 24/11.
- **File:** `README.md`, `CLAUDE.md`, `docs/plan/PLAN.md`, `docs/plan/START-HERE.md`, `docs/history/overview.md`, `docs/plan/SideQuest_Group40_Master_Plan.pdf`, `docs/plan/SideQuest_Group40_Start_Here.pdf`.
- **Come verificare:** `git grep -i "claude code" -- . ':!docs/guides' ':!PROGRESS.md' ':!CLAUDE.md'` trova solo la descrizione del task CLEANUP; `git grep -i -c claude -- . ':!PROGRESS.md'` → 55 menzioni (erano 58); `npm run plan:validate` → "Plan OK".
- **Prossimi passi:** review e merge; il resto delle tracce nel CLEANUP (#48).
- **Commit/PR:** `072919b`, #81.

### 2026-12-13 17:35 · DOC-SONAR · fix(shared): correzioni della contract-change #80 preparate in locale
- **Cosa:** sul branch `fix/sonar-shared-findings` applicate le due correzioni proposte nella #80: `shutdown()` in `backend/src/server.ts` lascia che `io.close()` chiuda anche `httpServer` e gestisce la sua Promise (`.catch` con log, poi `closeDb()` e uscita); la regex `EMAIL` in `backend/src/shared/validation/validator.ts` diventa `/^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/`. Aggiunti in `backend/tests/unit/validator.test.ts` un indirizzo valido con più punti e i tre casi ora rifiutati (`a@b..c`, `a@.b.c`, `a@b.c.`). S2187 non richiede codice: sarà segnato come falso positivo su SonarCloud.
- **Perché:** preparare il codice mentre si attende l'accordo di Vincenzo e Matteo sulla #80, così la PR si apre appena arriva l'OK (la regola chiede l'accordo prima della PR, non prima del codice). Il punto è spiegato nella voce delle 17:28: la doppia chiusura del server e la Promise senza gestione (S9383), la regex ambigua (S8786).
- **File:** `backend/src/server.ts`, `backend/src/shared/validation/validator.ts`, `backend/tests/unit/validator.test.ts`.
- **Come verificare:** `cd backend && npx jest tests/unit` (38 test verdi), `npm run lint`, `npm run typecheck`. I test di integrazione richiedono il DB (`docker compose up -d db`): in locale non girati perché Docker era spento; li eseguirà la CI sulla PR.
- **Prossimi passi:** push e PR `Closes #80` dopo l'accordo nella #80; poi nuova analisi `sonar` sulla PR e falso positivo per S2187.
- **Commit/PR:** #97 (aperta il 2026-12-21 dopo l'accordo di Vincenzo e Matteo nella #80).

### 2026-12-13 17:28 · DOC-SONAR · contract-change #80 per i 3 problemi della prima analisi di `develop`
- **Cosa:** aperta la issue #80 (`type:contract-change`) con la proposta di correzione dei tre problemi SonarCloud nei file condivisi: S9383 in `backend/src/server.ts` (lasciare che `io.close()` chiuda anche `httpServer` e gestire la sua Promise con `.catch`/`.finally` prima di `closeDb()`), S8786 in `backend/src/shared/validation/validator.ts` (regex `EMAIL` senza ambiguità `/^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/`), S2187 in `backend/tests/unit/module-boundaries.test.ts` (falso positivo da segnare su SonarCloud, nessuna modifica al codice).
- **Perché:** i file sono condivisi (CODEOWNERS: tutti e tre), quindi serve l'accordo di tutti prima della PR. Correggerli ora costa meno che al freeze e lascia a DOC-SONAR (#40) un report pulito. Nel sorgente di socket.io 4.8.4 `io.close()` è `async` e chiude già il server HTTP: oggi `shutdown()` lo chiude due volte e lascia la Promise senza gestione, quindi un errore dentro `io.close()` sarebbe un rifiuto non gestito e il DB potrebbe non chiudersi. La regex attuale è ambigua perché `[^\s@]+` accetta anche il punto; il limite di 254 caratteri la rende innocua in pratica, ma la nuova è lineare e rifiuta solo domini con etichette vuote (`a@b..c`, `a@.b.c`, `a@b.c.`). `RuleTester.run` crea da solo i blocchi `describe`/`it` di Jest, per questo Sonar non vede test nel file.
- **File:** `PROGRESS.md` (questa voce); su GitHub la issue #80.
- **Come verificare:** `gh issue view 80`; confronto delle due regex con Node su 7 casi e su un input di 10.000 caratteri (0 ms).
- **Prossimi passi:** approvazione di Vincenzo e Matteo nella #80; poi PR `fix(shared): ...` con i 3 casi nuovi in `backend/tests/unit/validator.test.ts` e una nuova analisi `sonar` della PR.
- **Commit/PR:** questa voce nella PR #77.

### 2026-12-13 17:26 · COORD · directive a P1 su R01 in ritardo e review della PR #78
- **Cosa:** creata la directive #79 per Vincenzo (`--task R01 --priority high --due 2026-12-16`): entro lun 14/12 alle 21:00 un commento di stato su #7 (cosa è fatto, codice locale non pushato da mettere in una draft PR `Closes #7`, nuova data di merge, blocchi; offerta di dividere R01), entro mer 16/12 la review della PR #77; se R01 slitta ancora, gio 17/12 si concorda un piano (divisione o redistribuzione). Approvata la PR #78 di Matteo (DOC-STATE).
- **Perché:** R01 (#7) doveva chiudersi il 6/12 e non ha ancora branch né PR (nessuna attività su #7 dal 24/11); blocca R06A (finestra fino al 16/12), R02 e R10 (fino al 20/12) e, a cascata, il percorso critico verso il freeze del 31/1. La #77 è ferma perché CODEOWNERS su `docs/ingsw/02-design/` e `docs/uml/` richiede l'approvazione di Vincenzo. Nella #78 le transizioni di Mission e Participation corrispondono 1:1 alle tabelle "State transitions" di `docs/design/data-model.md`; `mission-state.puml` non manca: i due blocchi stanno in `participation-state.puml` perché CODEOWNERS assegna a P2 solo quel file; l'export PNG da PlantUML invece del ridisegno in Visual Paradigm era concordato. Tre nit opzionali (typo `noparticipation`, apici in più nei commenti, intestazione che parla ancora di Visual Paradigm). Il controllo `sonarcloud` della #78 era rosso solo perché girato il 12/12, prima del collegamento del progetto (#76): basta "Update branch".
- **File:** `PROGRESS.md` (questa voce); su GitHub la issue #79 e la review della #78.
- **Come verificare:** `npm run directive -- --list P1`; `gh pr view 78 --json reviewDecision` → APPROVED.
- **Prossimi passi:** controllare la risposta di Vincenzo il 14/12 sera e la review della #77 entro il 16/12; preparare la bozza della contract-change per i 3 problemi Sonar; R10 resta BLOCKED.
- **Commit/PR:** questa voce nella PR #77.

### 2026-12-13 17:15 · SONAR-SETUP · DONE: SonarCloud collegato, prima analisi di `develop` con copertura
- **Cosa:** PR #76 mergiata con squash su `develop` (`455afd3`) dopo l'approvazione di Matteo e i 6 check verdi; la issue #8 si è chiusa con `Closes #8`. La workflow `sonar` su `develop` ha eseguito test con copertura e scansione: prima analisi del branch principale `develop` alle 16:13 UTC, quality gate **OK**. Numeri (solo `backend/src`): 1169 righe, copertura 93,5%, 0 vulnerabilità, 0 hotspot, 0% duplicazioni, 1 bug, 2 code smell. Aggiornata la PR #77 con `develop` (conflitto in `PROGRESS.md` risolto tenendo tutte le voci in ordine di ora).
- **Perché:** l'analisi di `develop` sostituisce quella automatica dell'import (tutto il repository, senza copertura: 25 vulnerabilità e 5 code smell finti) ed è la base di DOC-SONAR. Serviva anche perché il controllo `sonarcloud` delle PR aperte (#77, #78) confronta il codice nuovo con il branch principale: senza un'analisi di `develop` falliva. Il merge era fermo dal 1/12 in attesa di un'approvazione.
- **Problemi trovati (per DOC-SONAR, tutti in file condivisi, quindi da correggere con una contract-change):** bug S9383 in `backend/src/server.ts:20` (promise non attesa né con `.catch`); code smell S8786 in `backend/src/shared/validation/validator.ts:68` (regex con backtracking super-lineare); code smell S2187 in `backend/tests/unit/module-boundaries.test.ts` (Sonar non riconosce test nel file).
- **File:** `PROGRESS.md` (questa voce e la risoluzione del conflitto).
- **Come verificare:** `gh run list --branch develop --workflow sonar`; https://sonarcloud.io/summary/overall?id=Mynamesdsuper_sidequest-group40&branch=develop ; `npm run deps -- SONAR-SETUP` → DONE.
- **Prossimi passi:** controllo `sonarcloud` verde su #77 e #78; i tre problemi in una contract-change prima di DOC-SONAR.
- **Commit/PR:** #76 (`455afd3`); questa voce nella PR #77.

### 2026-12-01 13:54 · R10 · piano pubblicato nella #14
- **Cosa:** pubblicato nella issue #14 il piano di implementazione di R10, preparato mentre il task era bloccato da R01: migrazione, classi di dominio (`TeamRoster`, stato degli inviti, nome), service con autorizzazione e lock, rotte, binding di `TeamMembershipPort`, test (unitari, integrazione con accept concorrenti, E2E-09), seed e documentazione; più tre decisioni dentro A-19 (squadra sciolta = 404, inviti pendenti di una squadra sciolta diventano REVOKED, un membro rimosso può essere reinvitato).
- **Perché:** sfruttare l'attesa di R01 e partire subito appena sbloccato; il piano rende le scelte revisionabili prima del codice.
- **File:** nessuno nel repository; commento nella #14.
- **Come verificare:** `gh issue view 14 --comments`.
- **Prossimi passi:** implementazione dopo il merge di R01.
- **Commit/PR:** registrata nel primo commit del branch di R10.

### 2026-12-01 13:45 · SONAR-SETUP · ci(sonar): prima analisi dal workflow, quality gate verde
- **Cosa:** nella PR #76 il job `sonarcloud` ha eseguito davvero i passi "Backend tests with coverage" e "SonarCloud scan" (il passo "Not configured yet" è saltato) e il quality gate della PR è OK; anche il controllo "SonarCloud Code Analysis" della PR è verde.
- **Perché:** dimostra che il token è valido e che l'analisi automatica è spenta (con l'analisi automatica accesa la scansione dal workflow fallisce). I numeri attuali del branch principale su SonarCloud (5 code smell, 25 vulnerabilità, 0 bug, ~5100 righe) vengono dall'analisi automatica fatta all'import, che legge tutto il repository e senza copertura: dopo il merge, la prima analisi da `develop` li sostituisce con quelli del solo backend (`sonar.sources=backend/src`) con la copertura dei test.
- **File:** nessuno (verifica della CI).
- **Come verificare:** `gh pr checks 76`; https://sonarcloud.io/dashboard?id=Mynamesdsuper_sidequest-group40&pullRequest=76
- **Prossimi passi:** approvazione di Vincenzo e merge; dopo il merge controllare la prima analisi di `develop` (copertura e problemi reali, base per DOC-SONAR).
- **Commit/PR:** #76.

### 2026-12-01 13:44 · DOC-ARCH-DRAFT · docs(ingsw): bozza del capitolo di architettura, tecnologie e comunicazione, diagramma ER
- **Cosa:** iniziato DOC-ARCH-DRAFT (#9, branch `docs/doc-arch-draft-architecture`, issue a `status:in-progress`). Scritti `docs/ingsw/02-design/architecture.md` (stile architetturale, panoramica, gli 8 moduli con responsabilità e tabelle, i livelli dentro un modulo, il nucleo condiviso, la comunicazione tra moduli con API pubblica, port e eventi, il frontend, gli aspetti trasversali, la vista di deployment), `docs/ingsw/02-design/technologies-and-communication.md` (tabella delle tecnologie con motivazione, "insegnato al corso?" e alternativa scartata; regole REST; Socket.IO; protocollo `seq` con diagramma di sequenza) e `docs/uml/er.puml` (diagramma ER in PlantUML con tutte le 18 tabelle, chiavi e vincoli principali).
- **Perché:** l'Appendice C (consegna anticipata) chiede architettura, componenti e responsabilità con motivazioni, tecnologie e comunicazione FE/BE, modello di persistenza. La bozza è scritta ora, a contratti congelati (S0-DATAMODEL, S0-API, S0-EVENTS), così DOC-ARCH a febbraio deve solo allinearla al codice consegnato. I pattern hanno i nomi del corso: port = Strategy + Dependency Injection, bus degli eventi = Observer, accesso ai dati = Repository (ADR 0006). Il diagramma ER è in PlantUML perché va ridisegnato in Visual Paradigm: il testo serve da traccia e da revisione.
- **File:** `docs/ingsw/02-design/architecture.md`, `docs/ingsw/02-design/technologies-and-communication.md`, `docs/uml/er.puml`.
- **Come verificare:** leggere i due capitoli su GitHub (i diagrammi Mermaid si vedono nell'anteprima); confrontare `er.puml` con `docs/design/data-model.md` (stesse tabelle e stesse relazioni del diagramma Mermaid congelato).
- **Prossimi passi:** revisione di Vincenzo; ridisegno in Visual Paradigm (componenti in DOC-DESIGN-DRAFT, ER in DOC-ARCH); in DOC-ARCH controllare la colonna "usato da" dei port e i nomi delle classi di dominio sul codice reale.
- **Commit/PR:** questo commit.

### 2026-12-01 13:41 · SONAR-SETUP · ci(sonar): progetto SonarCloud collegato e token nei secret
- **Cosa:** creato il progetto SonarCloud `Mynamesdsuper_sidequest-group40` nell'organizzazione `mynamesdsuper` (import da GitHub, piano Free, nuovo codice = "Previous version"), analisi automatica disattivata, token di analisi salvato nel secret `SONAR_TOKEN` del repository. In `sonar-project.properties` messe la chiave dell'organizzazione e del progetto al posto dei segnaposto; aggiornato il commento di `sonar.yml`.
- **Perché:** il capitolo di processo INGSW chiede un report SonarCloud sul backend con commento (DOC-SONAR). Il workflow `sonar.yml` dello scaffold saltava la scansione finché mancava il token. L'analisi automatica di SonarCloud va spenta perché non legge la copertura dei test: la fa il workflow dopo `npm run test:coverage` (`backend/coverage/lcov.info`), e le due analisi insieme vanno in errore. Il token sta solo nei secret di GitHub, mai nel repository, che è pubblico.
- **File:** `sonar-project.properties`, `.github/workflows/sonar.yml`.
- **Come verificare:** nella PR il job `sonarcloud` esegue i passi "Backend tests with coverage" e "SonarCloud scan" (non più "Not configured yet"); il progetto su https://sonarcloud.io/project/overview?id=Mynamesdsuper_sidequest-group40 mostra l'analisi con la copertura.
- **Prossimi passi:** prima analisi verde sulla PR, approvazione di Vincenzo, merge (DONE di SONAR-SETUP).
- **Commit/PR:** questo commit.

### 2026-12-01 13:30 · S0-API · DONE: contratti REST e API pubbliche congelati su `develop`
- **Cosa:** PR #61 mergiata con squash su `develop` (`960b336`) dopo l'approvazione di Vincenzo del 28/11 e i 5 check verdi; chiusa la issue #5 (`status:done`). Con S0-API si chiude lo Sprint 0: la milestone M1 non ha più issue aperte.
- **Perché:** S0-API bloccava DOC-ARCH-DRAFT e R10. La scadenza era il 29/11: il merge è avvenuto due giorni dopo, perché dopo l'ultimo push (`93557f5`, lista d'attesa per i team) serviva una nuova approvazione. I tre punti di Matteo (review del 24/11) sono applicati in `93557f5`; la sua riconferma non era richiesta dalla protezione del branch.
- **File:** nessuno in questo passo (registro del merge).
- **Come verificare:** `git log --oneline -1 960b336`; `npm run deps -- S0-API` → DONE; `npm run deps -- DOC-ARCH-DRAFT` → READY.
- **Prossimi passi:** SONAR-SETUP (#8) e DOC-ARCH-DRAFT, entrambi entro il 6/12; R10 aspetta R01.
- **Commit/PR:** #61 (`960b336`).

### 2026-11-24 19:00 · S0-API · docs(design): lista d'attesa per i team e codici di errore della lista d'attesa
- **Cosa:** nuovo endpoint `POST /teams/{id}/waitlist-entries` nel modulo `teams` (team admin, involucro della lista d'attesa di `participations`); l'offerta di una voce TEAM la reclama il team admin con `/waitlist-entries/{id}/claim`. Aggiunti i codici 409 proposti da Matteo: `MISSION_NOT_OPEN`, `OWN_MISSION`, `NO_ATTEMPTS_LEFT` sull'ingresso in lista e i controlli ripetuti sotto lock su `/claim`. Fatto di nuovo il merge di `develop` (dopo #73, #74, #75), voci di `PROGRESS.md` in ordine di ora.
- **Perché:** il data model congelato (W1) prevede voci di lista d'attesa TEAM, ma mancava il percorso REST. Decisione del coordinatore su proposta di Matteo nella review della #61: endpoint in `teams`, come `/teams/{id}/participations`, così i controlli di team restano in R11 e la coda FIFO resta in un solo posto (R09). Aggiunto prima del merge della #61, quindi senza contract-change.
- **File:** `docs/design/module-contracts.md`, `backend/src/modules/teams/teams.openapi.yaml`.
- **Come verificare:** tabelle `participations` e `teams` di `module-contracts.md`; il frammento YAML si legge senza errori (16 percorsi); `npx jest tests/unit` in `backend` → 38 test verdi.
- **Prossimi passi:** nuova approvazione e merge della #61 (DONE di S0-API); contract-change per l'evento `user.suspended` proposto da Vincenzo.
- **Commit/PR:** #61.

### 2026-11-24 18:55 · S0-DATAMODEL · DONE: data model congelato su `develop`
- **Cosa:** PR #73 approvata e mergiata alle 16:43 (`81fbdaf`); chiusa la issue #4. Il contract-change #72 (`maxTeamSize` in A-20) è stato applicato da Vincenzo nella #75 (S0-ASSUMPTIONS).
- **Perché:** con data model, assunzioni (#75) ed eventi (#74) congelati, per chiudere lo Sprint 0 manca solo S0-API (#61).
- **File:** `docs/design/data-model.md`, `docs/meetings/2026-11-23.md`.
- **Come verificare:** `npm run deps -- S0-DATAMODEL` → DONE.
- **Prossimi passi:** nessuno per questo task; ogni modifica ora passa da un contract-change.
- **Commit/PR:** #73 (`81fbdaf`).

### 2026-11-24 12:20 · S0-API · docs(design): contratti REST e API pubbliche congelati con le decisioni del kickoff
- **Cosa:** applicate a `module-contracts.md` le 6 decisioni sulle API pubbliche approvate al kickoff del 23/11: opzioni di transazione (`{ transaction, lock }` e hook `onCommit`), accessi concessi solo da `MissionAccessPort` (tolti `missions.grantAccess/revokeAccess`), `users.getSummaries`, `missions.listByAuthor` e `participations.listForUser` per la dashboard, endpoint dei team in `teams` con la 5b (giocano i membri attuali), `Viewer` in `res.locals.viewer`. Superficie REST e API segnate FROZEN. Nuovi codici 409 coerenti con il data model: `TEAM_TOO_LARGE` sull'accettazione di team e `MISSION_TEAM_FULL` / `ALREADY_PARTICIPATING` sull'ingresso in un team con una partecipazione attiva (`maxTeamSize`, A-20); `points` della dashboard = somma del `PointsLedger`. Fatto il merge di `develop` (voci di `PROGRESS.md` in ordine di ora).
- **Perché:** al kickoff tutte le proposte sono state approvate; congelare i contratti sblocca R02, R06A, R10 e DOC-ARCH-DRAFT. I nuovi codici vengono dalla definizione di `maxTeamSize` decisa su #4 (contract-change #72).
- **File:** `docs/design/module-contracts.md`, `backend/src/modules/teams/teams.openapi.yaml`.
- **Come verificare:** leggere la sezione "Public API decisions" di `module-contracts.md`; i frammenti YAML si leggono senza errori; `npx jest tests/unit` in `backend` → 38 test verdi.
- **Prossimi passi:** review e merge della #61; Vincenzo e Matteo scrivono i frammenti OpenAPI dei loro moduli dalle tabelle entro il 29/11.
- **Commit/PR:** #61.

### 2026-11-24 11:45 · S0-DATAMODEL · docs(design): data model congelato e verbale del kickoff
- **Cosa:** `data-model.md` riscritto con tutte le decisioni del kickoff del 23/11 (8 punti principali e 12 della "parte 2" di #4, più gli altri punti della review accettati così come proposti): convenzioni (nomi delle tabelle, `varchar` + `CHECK`, unicità su `lower()`, `onDelete`, indici per ogni tabella), ER completo con una linea per ogni FK, nuova sezione con le transizioni di stato di Mission, Participation, ObjectiveProgress, WaitlistEntry e degli inviti; documento segnato FROZEN. Compilate le decisioni e gli action item nel verbale `docs/meetings/2026-11-23.md`. Aperto il contract-change #72 su A-20 (significato di `maxTeamSize`).
- **Perché:** al kickoff tutte le proposte sono state approvate; congelare il data model sblocca R02, R06A, R10 e DOC-ARCH-DRAFT. La tabella delle transizioni serve a DOC-STATE (Matteo): così i diagrammi di stato si disegnano senza dover cambiare il contratto. Il contract-change su A-20 lo applica Vincenzo nella PR di S0-ASSUMPTIONS, per non avere due PR sulla stessa tabella.
- **File:** `docs/design/data-model.md`, `docs/meetings/2026-11-23.md`.
- **Come verificare:** leggere `data-model.md` (l'ER Mermaid si vede nell'anteprima di GitHub) e confrontarlo con i commenti di posizione su #4; `npm run deps -- S0-DATAMODEL`.
- **Prossimi passi:** review di Vincenzo e merge; poi S0-API (#61) con le stesse decisioni.
- **Commit/PR:** `063faec`, PR #73.

### 2026-11-23 17:33 · CLEANUP · chore(repo): riscritta la history per togliere i co-autori Claude
- **Cosa:** tolti i trailer `Co-Authored-By: Claude … <noreply@anthropic.com>` da 9 commit del 17/11 (setup e squash di #47) con `git filter-repo` su un clone mirror; force-push di `develop`, `main`, `history`, del branch della #61 e del tag `history-latest`, con la branch protection allentata per pochi secondi e poi ripristinata (verificata con `gh api`).
- **Perché:** GitHub mostrava di nuovo Claude tra i contributor, perché conta i co-autori del branch di default; solo riscrivere la history li toglie. Fatto adesso e non a febbraio perché c'era una sola PR aperta e lo Sprint 0 non era iniziato. Il controllo si ripete periodicamente.
- **File:** nessun file cambiato: identici gli alberi di tutti i branch, stesso numero di commit; cambiano solo gli hash (quelli citati nelle voci precedenti non valgono più sul branch).
- **Come verificare:** `git log origin/develop origin/main -i --grep='co-authored-by: claude'` non restituisce nulla.
- **Prossimi passi:** Matteo e Vincenzo riallineano le copie locali con `git fetch origin && git reset --hard origin/develop`.
- **Commit/PR:** nessuno (operazione sulla history).

### 2026-11-23 13:20 · SCAFFOLD · docs(plan): piano, Start here e guide personali aggiornati alla fine dello scaffold
- **Cosa:** tutti i documenti globali e personali raccontano ora lo stato reale dopo lo scaffold:
  - `tasks.json`: SCAFFOLD-FE passa a owner P3 (preso in carico il 19/11); label della issue #52 aggiornata (`owner:P3-domenico`); `npm run deps -- --mine P1/P3` lo mostrano al posto giusto.
  - `PLAN.md`: riga di stato, scadenze dello scaffold segnate come fatte, tabella del team, Gantt (SCAFFOLD-FE nella sezione P3, i task finiti segnati `done`), piano per persona (SCAFFOLD-FE spostato da P1 a P3 con la nota, i task finiti marcati DONE con la PR), struttura del repository senza i segni "[SCAFFOLD] non esiste ancora", "How to get started".
  - `START-HERE.md`: riscritte le sezioni 1–4 sulla settimana 23–29 novembre (preparare il computer con `setup:dev`, verbale del kickoff, review, chi fa cosa fino al 6/12, date).
  - Le tre guide: un riquadro "Status on 23 Nov" in cima con i prossimi task di ognuno; riga "Scaffold part" della tabella iniziale, piano passo per passo (P1 senza SCAFFOLD-FE, P3 con SCAFFOLD-FE), tabelle delle dipendenze con "done", lo starter prompt 1 con i primi task giusti; nella guida P3 la nota da coordinatore sullo scaffold racconta com'è andata.
  - Rigenerati i 5 PDF (Master Plan, Start here, tre guide).
- **Perché:** lo scaffold è chiuso e stasera parte la fase successiva: chi apre il piano, la guida o il PDF deve trovare lo stato vero e i propri prossimi task, non il piano del 17/11. Registrare SCAFFOLD-FE sotto P3 rende corretti `npm run deps`, la storia del progetto e l'analisi Git (DOC-GIT).
- **File:** `docs/plan/tasks.json`, `docs/plan/PLAN.md`, `docs/plan/START-HERE.md`, `docs/guides/P1-vincenzo-lubrano.md`, `docs/guides/P2-matteo-marino.md`, `docs/guides/P3-domenico-panaro.md`, i 5 PDF, `PROGRESS.md`.
- **Come verificare:** `npm run plan:validate` → "Plan OK"; `npm run deps -- --mine P3` → DONE: SETUP, SCAFFOLD-BE, SCAFFOLD-FE, SCAFFOLD; `npm run deps -- --mine P1` → nessun task DONE, NEXT S0-ASSUMPTIONS; aprire i PDF.
- **Prossimi passi:** approvazione di Vincenzo e Matteo (piano e guide sono di tutti); la fase successiva (Sprint 0) parte stasera.
- **Commit/PR:** PR #71.

### 2026-11-23 12:40 · SCAFFOLD · docs(history): chiusura dello scaffold nel registro e nella storia del progetto
- **Cosa:** aggiunte le voci DONE mancanti di SCAFFOLD-FE (#60) e SCAFFOLD (#63), con l'ora del merge; recuperate 4 voci del 18/11 (DONE di SCAFFOLD-BE, revisione del modello dei dati, osservazioni sulla #4, direttiva #58) rimaste su un branch locale mai pushato; in `docs/history/overview.md` la Fase 1 è segnata conclusa ed è stata aggiunta la "Fase 3 – Scaffold del codice". Eliminati i branch locali già mergiati (`chore/scaffold`, `chore/scaffold-frontend`, `docs/kickoff-2026-11-23`) e quello vecchio (`docs/s0-datamodel-review`, dopo averne recuperato le voci); i branch remoti erano già stati cancellati al merge.
- **Perché:** la regola §9b vuole che l'ultima voce di ogni task dica DONE con la PR mergiata, e il coordinatore aggiorna "Le fasi finora" a ogni traguardo: senza questo passo la storia del progetto (PDF) non racconterebbe la chiusura dello scaffold. Le voci recuperate sono storia vera del 18/11 e mancavano dal registro.
- **File:** `PROGRESS.md`, `docs/history/overview.md`.
- **Come verificare:** `node --test scripts/history.test.mjs` → 2 test verdi; nella sezione P3 di `PROGRESS.md` le voci sono in ordine di data e ora; `npm run history` mette le nuove voci al loro posto nel registro cronologico.
- **Prossimi passi:** merge di #68 e #70; poi le decisioni del kickoff (S0-DATAMODEL, S0-API) e SONAR-SETUP.
- **Commit/PR:** `722e9ec`, PR #71.

### 2026-11-23 12:40 · CLEANUP · chore(repo): prima pulizia delle tracce di Claude (dopo lo scaffold)
- **Cosa:** inventario di tutte le menzioni di Claude nel repository (104 in 15 file) e rimozione di quelle che non servono più al lavoro quotidiano:
  - eliminato `docs/plan/setup-prompt.md`, il prompt con cui è stato creato il repository, e tolti i suoi rimandi (`CLAUDE.md` §10, `PLAN.md`, `scaffold-spec.md`, `task-details.json`);
  - tolta da `scaffold-spec.md` la nota residua del prompt ("SPECIFICATION ONLY in this session") e riscritta l'intestazione: ora dice che è la specifica del task SCAFFOLD, implementata dalle PR #57, #60, #59, #63;
  - riformulate senza Claude due frasi di `CONTRIBUTING.md` (direttive) e `PLAN.md` (rischi);
  - rigenerato il PDF del Master Plan (`npm run pdf:plan`).
  Restano 84 menzioni (una, il commento di `scripts/directive.mjs`, va nella PR #68 per non creare conflitti), tutte necessarie fino al CLEANUP di febbraio.
- **Perché:** decisione del coordinatore: alla fine dello scaffold si tolgono le tracce di Claude che non servono, senza aspettare il CLEANUP (#48). Restano di proposito: `CLAUDE.md`, le guide e i loro PDF (le sessioni li usano ogni giorno), i rimandi al file `CLAUDE.md` (altrimenti link rotti), l'onboarding di `START-HERE.md`, i dati del task CLEANUP, le voci passate di `PROGRESS.md` (riscriverle falserebbe il registro), i messaggi di commit e i testi su GitHub (si sistemano con la riscrittura della history al CLEANUP).
- **File:** `docs/plan/setup-prompt.md` (eliminato), `CLAUDE.md`, `CONTRIBUTING.md`, `docs/design/scaffold-spec.md`, `docs/plan/PLAN.md`, `docs/plan/SideQuest_Group40_Master_Plan.pdf`, `docs/plan/task-details.json`, `PROGRESS.md`.
- **Come verificare:** `git grep -i -c claude` → 84 menzioni (erano 104); `git grep -i setup-prompt` trova solo le liste del task CLEANUP; `npm run plan:validate` → "Plan OK".
- **Prossimi passi:** accordo di Vincenzo e Matteo (file condivisi, contract-change) e merge; il resto al CLEANUP (#48).
- **Commit/PR:** `49ca239`, PR #70 (contract-change #69).

### 2026-11-23 12:04 · SCAFFOLD · fix(shared): quattro correzioni dopo la revisione dello scaffold
- **Cosa:** revisione completa dello scaffold su `develop` (backend, frontend, e2e, CI, script) e correzione dei 4 problemi concreti trovati:
  1. **Nomi delle migrazioni** (`shared/db/migrator.ts`): Umzug registrava in `SequelizeMeta` il nome del file *con l'estensione*, quindi `npm run db:migrate` (tsx, `.ts`) e l'immagine Docker (`node dist`, `.js`) vedevano due migrazioni diverse e la stessa migrazione poteva ripartire. Ora il nome è registrato senza estensione (`resolve` di Umzug).
  2. **Date impossibili** (`v.isoDate()`): `new Date('2026-02-31')` in Node diventa il 3 marzo senza errore; ora la data scritta viene controllata sul calendario e una data impossibile dà 400 `VALIDATION_ERROR`.
  3. **Direttive su Windows** (`scripts/directive.mjs`, `CLAUDE.md` §3b): npm passa gli argomenti attraverso `cmd.exe`, che tronca il comando al primo a capo dentro `--body` (così il 21/11 la #65 è stata creata troncata e senza `--dry-run`). Nuova opzione `--body-file`, da usare per i testi su più righe.
  4. **Errori del client** (`shared/errors/error-handler.ts`): gli errori 4xx di `express.json()` diversi da JSON non valido e body troppo grande (per esempio 415 charset non supportato) diventavano 500 `INTERNAL_ERROR`; ora mantengono il loro status con il codice `BAD_REQUEST`, solo se marcati `expose` (messaggio sicuro da mostrare).
- **Perché:** sono difetti della base condivisa che tutti useranno da R01 in poi; il primo costa sempre di più col tempo, perché i nomi registrati nei database andrebbero poi corretti a mano. Le altre 4 osservazioni minori della revisione (es. `v.number()` accetta `"Infinity"`, environment Angular duplicati) sono rimandate. File condivisi: contract-change.
- **File:** `backend/src/shared/db/migrator.ts`, `backend/src/shared/validation/validator.ts`, `backend/src/shared/errors/error-handler.ts`, `backend/tests/`, `scripts/directive.mjs`, `CLAUDE.md`, `PROGRESS.md`.
- **Come verificare:** in `backend/`: `npm run lint`, `npm run typecheck`, `npm test` (38 unit + 13 integration verdi, con i nuovi casi: `2026-02-31` rifiutata, 415 sul charset, migrazione registrata senza estensione), `npm run build`. Poi `npm run db:migrate` e `node dist/db/cli.js migrate` rispondono entrambi "none (up to date)". Nota: su un database già migrato la baseline riparte una volta sola (è `CREATE EXTENSION IF NOT EXISTS`, innocua) e la vecchia riga `…baseline.ts` resta in `SequelizeMeta` senza effetti. Direttive: `npm run directive -- --to P2 --title t --body-file file.md --dry-run` stampa il body intero.
- **Prossimi passi:** approvazione di Vincenzo e Matteo (file condivisi); poi la pulizia delle tracce di Claude nei file che non servono più alle sessioni.
- **Commit/PR:** `0ec375c`, PR #68 (contract-change #67).

### 2026-11-23 11:15 · SCAFFOLD · DONE: integrazione dello scaffold mergiata su `develop`
- **Cosa:** la PR #63 (`chore/scaffold`) è stata approvata da Matteo (P2) e mergiata con squash su `develop` (`dacfcbd`); la issue #2 è chiusa. Subito dopo la branch protection di `develop` e `main` è stata portata a richiedere i check `plan`, `backend`, `frontend` ed `e2e` (letta di nuovo con `gh api`), e le PR #64 e #61, aperte prima della CI, sono state ribasate su `develop`. Con questo lo scaffold è completo: SCAFFOLD-BE (#57), SCAFFOLD-FE (#60), SCAFFOLD-E2E (#59), SCAFFOLD (#63).
- **Perché:** la CI esisteva solo dopo il merge della #63: prima la branch protection poteva richiedere soltanto `plan`. Da ora nessuna PR entra in `develop` o `main` senza backend, frontend ed e2e verdi.
- **File:** nessuno in questo passo (registro del merge e della configurazione di GitHub).
- **Come verificare:** `gh api repos/Mynamesdsuper/sidequest-group40/branches/develop/protection -q .required_status_checks.contexts` → `plan`, `backend`, `frontend`, `e2e` (uguale per `main`); `npm run deps -- SCAFFOLD` → DONE.
- **Prossimi passi:** SONAR-SETUP (ora READY); le correzioni della revisione (#68) e la prima pulizia (#70) aspettano l'approvazione.
- **Commit/PR:** #63 (`dacfcbd`).

### 2026-11-21 01:22 · S0-DATAMODEL · docs(meetings): agenda del kickoff dello Sprint 0 (lun 23/11)
- **Cosa:** scritto `docs/meetings/2026-11-23.md` (45 minuti, 5 punti):
  - lo stato dello scaffold;
  - le assunzioni da discutere: A-11, A-20, A-12, A-17, A-19; tutte le altre si ratificano come sono;
  - le 8 decisioni principali sul modello dei dati di #4: `onDelete`, `CHECK` al posto degli enum, unicità su `lower()`, chiave di `MissionAccess`, `maxTeamSize`, rientro in squadra, regola A-20, `seq`;
  - le tabelle REST e le 6 modifiche alle API pubbliche della #61, più S0-EVENTS;
  - le date fino al 6/12 e le azioni con responsabile e scadenza.

  Le sezioni "Decisions" e lo slot della riunione settimanale si compilano durante la call.
- **Perché:** il kickoff deve solo chiudere i punti aperti: chi legge prima #4 e #61 commenta lì, e in call si decide il resto. Così entro il 29/11 S0-ASSUMPTIONS, S0-DATAMODEL, S0-API e S0-EVENTS possono essere congelati e R01 parte il 25/11.
- **File:** `docs/meetings/2026-11-23.md`, `PROGRESS.md`.
- **Come verificare:** aprire il file; i riferimenti puntano a #4, #61 e #63.
- **Prossimi passi:** condurre la call, compilare "Decisions" e lo slot settimanale, poi aggiornare `data-model.md` (S0-DATAMODEL) e la #61 (S0-API).
- **Commit/PR:** PR #64.

### 2026-11-21 01:07 · SCAFFOLD · ci: integrazione dello scaffold (CI, Sonar, setup:dev, README)
- **Cosa:** iniziato SCAFFOLD (#2, branch `chore/scaffold`), sbloccato dal merge di #60 e #59 il 19/11.
  - `.github/workflows/ci.yml` con i quattro job dai nomi fissi:
    - `backend`: Postgres 17 come servizio, lint, typecheck, migrazioni, Jest con copertura (artefatto), build;
    - `frontend`: lint, typecheck, unit test, test della regola `feature-boundaries`, build di produzione;
    - `e2e`: parte dopo i due precedenti; Postgres, Chromium, Playwright, report come artefatto;
    - `plan`.
  - Cancellato `plan.yml`: il job `plan` ora vive in `ci.yml`, con lo stesso nome, quindi il controllo obbligatorio `plan` della branch protection continua a funzionare.
  - `sonar.yml`: test del backend con copertura, poi la scansione SonarCloud. Senza il secret `SONAR_TOKEN` stampa "SonarCloud not configured yet (task SONAR-SETUP)" e termina con successo.
  - `npm run setup:dev` (`scripts/setup-dev.mjs`, multipiattaforma): installa backend, frontend ed e2e, scarica Chromium e crea i `.env` dai modelli senza mai sovrascriverli. Aggiunto anche `npm run test:all`.
  - README riscritto secondo §7.7: quick start, configurazione, account demo, test, stack demo, API, struttura. Riga di stato "scaffold ready" anche in `CLAUDE.md`.
- **Perché:** checklist di SCAFFOLD (§8.3 e §9 passo 7 della specifica). È l'ultimo blocco prima dei requisiti: con il merge R01 di Vincenzo diventa READY. Scelte da saper spiegare:
  - CI su ogni PR verso `develop`/`main`, con un database usa-e-getta nel container di servizio;
  - un nuovo push annulla l'esecuzione vecchia (`concurrency`);
  - lo script di setup è in Node e non in bash, così funziona anche su Windows;
  - `setup:dev` è un piccolo file nuovo in `scripts/`, perché il comando in linea nel `package.json` sarebbe stato illeggibile.
- **Correzione dopo la prima esecuzione in CI:** il job `e2e` falliva con "Port 3000 is already in use": `ng serve` prende la porta dalla variabile `PORT` (che in CI vale 3000 per il backend) anche se si passa `--port`. In `e2e/playwright.config.ts` il server del frontend ora riceve `PORT=4200`. Riprodotto e verificato in locale con `PORT=3000 CI=1 npx playwright test` (6 test verdi).
- **File:** `.github/workflows/ci.yml`, `.github/workflows/sonar.yml`, `.github/workflows/plan.yml` (cancellato), `scripts/setup-dev.mjs`, `package.json`, `README.md`, `CLAUDE.md`, `e2e/playwright.config.ts`, `PROGRESS.md`.
- **Come verificare:** tutta la catena in locale, verde:
  1. `npm run setup:dev`;
  2. `docker compose up -d db`, poi `db:migrate` e `db:seed`;
  3. backend: lint, typecheck, `npm test` (49 test);
  4. frontend: lint, `npm test` (12 test), build;
  5. `cd e2e && npx playwright test` (6 test, desktop e mobile);
  6. `docker compose -f docker-compose.demo.yml up --build`: health `db: up`, frontend 200.

  Sulla PR: i job `backend`, `frontend`, `e2e`, `plan` verdi.
- **Prossimi passi:** approvazione di Vincenzo o Matteo e merge; poi la branch protection di `develop` e `main` deve richiedere `backend`, `frontend`, `e2e`, `plan` (da rileggere con `gh api`); poi SONAR-SETUP.
- **Commit/PR:** `b237a11` + correzione, PR #63.

### 2026-11-19 13:47 · SCAFFOLD-FE · DONE: scaffold del frontend mergiato su `develop`
- **Cosa:** la PR #60 (`chore/scaffold-frontend`) è stata approvata da Vincenzo (P1) e Matteo (P2) e mergiata con squash su `develop` (`bbfaefe`); la issue #52 è chiusa. Voce scritta il 23/11, alla chiusura dello scaffold, con l'ora del merge.
- **Perché:** con il frontend su `develop`, Matteo ha potuto ribasare la #59 (SCAFFOLD-E2E) e far passare lo smoke test "backend ok · database up", e l'integrazione SCAFFOLD è diventata possibile.
- **File:** nessuno in questo passo (registro del merge).
- **Come verificare:** `git log --oneline -1 bbfaefe` su `develop`; `npm run deps -- SCAFFOLD-FE` → DONE.
- **Prossimi passi:** SCAFFOLD (integrazione).
- **Commit/PR:** #60 (`bbfaefe`).

### 2026-11-19 01:18 · S0-API · docs(design): superficie REST completa e revisione delle API pubbliche
- **Cosa:** iniziato S0-API (#5, branch `docs/s0-api-rest-contracts`, issue a `status:in-progress`). In `docs/design/module-contracts.md` la vecchia lista di 19 rotte è sostituita da:
  - le convenzioni REST del corso (Massé);
  - una tabella per modulo con metodo, percorso, chi può chiamarlo, risposta e codici di errore principali: 60 operazioni in tutto, per R01–R12;
  - il catalogo dei codici di errore;
  - 6 modifiche proposte alle API pubbliche dei moduli.

  Riempiti i frammenti OpenAPI dei miei moduli con i percorsi segnaposto (`x-owner`, `x-requirement`, `x-status: planned`): `teams` 17 operazioni, `invitations` 6.
- **Perché:** i contratti si congelano prima che R01–R12 inizino, così i tre membri costruiscono su percorsi e codici d'errore concordati e il frontend sa cosa chiamare. Scelte principali:
  - azioni come risorse controller (`/publish`, `/accept`, `/claim`…);
  - `/me/...` per i dati dell'utente, così nessun ID utente arriva dal client;
  - 404 per le risorse non visibili (A-16) e 403 solo su risorse che il chiamante vede;
  - un `409` porta sempre un codice su cui il client può decidere;
  - `VERSION_CONFLICT` con lo stato attuale (A-20).

  Revisione delle API pubbliche:
  1. hook `onCommit` nella transazione di `participations`, così `teams` scrive il `TeamProgressEvent` nella stessa transazione (A-21) senza che `participations` importi `teams`, e lock della riga della missione per A-18;
  2. un solo modo di concedere l'accesso (`MissionAccessPort`);
  3. `users.getSummaries`;
  4. letture per la `dashboard`;
  5. endpoint di squadra nel modulo `teams`, che avvolgono `participations`;
  6. il `Viewer` in `res.locals`.
- **File:** `docs/design/module-contracts.md`, `backend/src/modules/teams/teams.openapi.yaml`, `backend/src/modules/invitations/invitations.openapi.yaml`, `PROGRESS.md`.
- **Come verificare:** in `backend/`: `npm test` → 49 test verdi (il documento unito si carica e `/api/docs.json` risponde); `npm run lint`. Documento unito controllato con `npx @redocly/cli lint` (24 operazioni con `/health`, nessun errore nei frammenti; resta solo l'avviso già esistente su `/health` senza `security` in `common.yaml`, file condiviso). Swagger UI su http://localhost:3000/api/docs mostra le rotte `Teams` e `Invitations`.
- **Prossimi passi:** al kickoff (lun 23/11) Vincenzo e Matteo confermano le tabelle e le 6 modifiche; poi ognuno riempie il frammento OpenAPI dei propri moduli copiando la sua tabella, e il documento passa a FROZEN. Domanda aperta per P2: chi partecipa per una squadra (membri al momento dell'accettazione o membri attuali).
- **Commit/PR:** `750684d`, PR #61 (bozza fino al kickoff).

### 2026-11-19 00:55 · SCAFFOLD-FE · feat(frontend): scaffold del frontend Angular (fatto da P3 al posto di P1)
- **Cosa:** creato `frontend/` con Angular 22 (standalone, signals, SCSS, routing, senza SSR, nessuna libreria di componenti UI), solo infrastruttura:
  - `src/styles/`: token di design come custom properties (colori, spaziature, raggi, font con `clamp()`), tema chiaro/scuro con `prefers-color-scheme`, reset, utility flex/grid con `gap`, classi `.btn` e `.card` (le card usano le container query).
  - `core/api`: `apiUrl()`, `Page<T>`, `ApiErrorBody`, `errorInterceptor` che trasforma ogni errore HTTP in un toast leggibile (anche l'errore di rete) e lo rilancia; con `SKIP_ERROR_TOAST` una pagina gestisce da sola i propri errori (es. gli errori di campo di un form). `HttpClient` usa `fetch()` (`withFetch`).
  - `core/layout`: shell con barra in alto, navigazione laterale che sotto i 48rem diventa un drawer (`aria-expanded`, Esc e click sullo sfondo chiudono), link "salta al contenuto", footer con il credito OpenStreetMap solo sulle rotte con `data.showsMap`, spazio vuoto per la campanella delle notifiche (P2); home page che chiama `GET /health` e mostra "backend ok · database up"; pagina 404.
  - `core/auth` (P1) e `core/realtime` (P2): stub con `TODO(R01, P1)` e `TODO(R06A, P2)`; le guardie lasciano passare tutto finché R01 non le sostituisce.
  - `shared/ui`: page header, empty state, spinner, confirm dialog (elemento nativo `<dialog>`), toast service + container (live region), error banner, form field, pagina segnaposto.
  - 12 feature (`auth`, `profile`, `admin`, `missions`, `explore`, `participation`, `waitlist`, `notifications`, `dashboard`, `invitations`, `teams`, `team-play`), ognuna con `<feature>.routes.ts` caricato in lazy da `app.routes.ts` e `public-api.ts`; ogni pagina mostra "<Feature> — coming in Rxx (owner Px)".
  - Regola ESLint scritta a mano `local/feature-boundaries` (una feature importa da un'altra solo il suo `public-api.ts`), con test `RuleTester` (`npm run test:lint-rules`); Leaflet (CSS in `angular.json`, icone copiate in `assets/leaflet/`), `socket.io-client`, angular-eslint + Prettier con le stesse convenzioni del backend, TypeScript `strict`.
  - `Dockerfile` (build, poi nginx con il fallback SPA `try_files … /index.html`), `nginx.conf`, `README.md` del frontend.
- **Perché:** il 19/11 Vincenzo non aveva ancora iniziato SCAFFOLD-FE (#52, direttiva #58), che è sul percorso critico: lo smoke test della PR #59 di Matteo ("la home mostra backend ok") e l'integrazione SCAFFOLD (23–24/11) dipendono dal frontend. Decisione del coordinatore: lo scaffold lo fa P3, Vincenzo parte direttamente da R01 e dalle sue cartelle (`core/auth`, feature `auth`/`profile`/`admin`/`missions`/`explore`), che qui contengono solo segnaposto. Scelte da saper spiegare: le pagine segnaposto usano un solo componente condiviso che legge i dati della rotta (12 componenti uguali sarebbero codice da buttare); `app.routes.ts` si scrive una volta e ogni feature aggiunge pagine solo nel proprio `*.routes.ts`, così le PR dei tre membri non si toccano; l'interceptor degli errori sta in `core/api` perché il formato degli errori è un contratto comune del backend.
- **File:** `frontend/`, `PROGRESS.md`.
- **Come verificare:** in `frontend/`: `npm ci`, `npm run lint` (tutto passa), `npm run typecheck`, `npm test` (4 file, 12 test verdi), `npm run test:lint-rules` (10 casi verdi), `npm run build` (nessun avviso di budget). Con DB e backend avviati, `npm start` e http://localhost:4200 mostra "backend ok · database up"; verificato con Chrome a 1280 px e 360 px (nessuno scroll orizzontale, drawer funzionante, 404, credito OSM su `/explore`, nessun errore in console). `docker build frontend` produce l'immagine; nginx risponde con `index.html` anche su `/teams/42`.
- **Prossimi passi:** approvazione della PR #60 (Matteo) e merge; poi Matteo ribasa la #59 e lo smoke test può passare; poi SCAFFOLD (integrazione: `ci.yml`, `sonar.yml`, `setup:dev`). Fatto su GitHub: #52 assegnata a P3 e messa in `status:in-progress`; direttiva #58 chiusa con un commento a Vincenzo (prossimi passi: S0-ASSUMPTIONS, S0-API, poi R01).
- **Commit/PR:** `dab3382`, PR #60.

### 2026-11-18 17:28 · S0-DATAMODEL · docs(design): osservazioni pubblicate nella issue #4
- **Cosa:** pubblicate come commento nella #4 le osservazioni della revisione del modello dei dati, in inglese e raggruppate per owner: trasversali G1–G6, P1 U1–MA1, P2 P1–W1, P3 I1–TPE1. Vincenzo e Matteo sono menzionati sulle loro sezioni.
- **Perché:** così tutti le leggono prima del kickoff dello Sprint 0 (lun 23 nov) e possono rispondere per iscritto; la discussione resta tracciata nella issue del task. `data-model.md` non si modifica finché non c'è l'accordo, perché è un file condiviso.
- **File:** nessuno (commento su GitHub).
- **Come verificare:** https://github.com/Mynamesdsuper/sidequest-group40/issues/4#issuecomment-6984694767
- **Prossimi passi:** raccogliere le risposte, decidere al kickoff, poi aggiornare `data-model.md` e il diagramma ER e marcarlo FROZEN.
- **Commit/PR:** nessuno (voce scritta il 18/11 su un branch locale mai pushato, recuperata il 23/11 nella PR di chiusura dello scaffold).

### 2026-11-18 17:26 · SCAFFOLD · chore(github): direttiva a Vincenzo per SCAFFOLD-FE
- **Cosa:** creata la direttiva #58 (`type:directive`, `priority:high`, scadenza 2026-11-22) a Vincenzo (P1): assegnarsi la #52, metterla in `status:in-progress`, lavorare su `chore/scaffold-frontend` e aprire la PR verso `develop` entro domenica 22 novembre (approvazione di Matteo e Domenico).
- **Perché:** il 18/11 SCAFFOLD-FE non aveva né branch né PR né assegnatario, ed è il percorso critico: lo smoke test di SCAFFOLD-E2E e l'integrazione SCAFFOLD (23–24 nov) lo aspettano. A Matteo nessuna direttiva, perché sta già lavorando a SCAFFOLD-E2E.
- **File:** nessuno (issue su GitHub).
- **Come verificare:** `npm run directive -- --list P1`, oppure la issue #58.
- **Prossimi passi:** controllare la conferma di Vincenzo nella #58 alla prossima sessione.
- **Commit/PR:** nessuno (voce scritta il 18/11 su un branch locale mai pushato, recuperata il 23/11 nella PR di chiusura dello scaffold).

### 2026-11-18 17:20 · S0-DATAMODEL · docs(design): revisione del modello dei dati rispetto alle assunzioni
- **Cosa:** iniziato S0-DATAMODEL (#4, branch `docs/s0-datamodel-review`, issue a `status:in-progress`). Confrontato `docs/design/data-model.md` campo per campo con A-05..A-21, `module-contracts.md`, ADR 0005 e i requisiti: vincoli, indici, enum, nullabilità, relazioni. Prodotta una lista di osservazioni raggruppate per owner (trasversali, P1, P2, P3), ognuna con una modifica proposta.
- **Perché:** il modello va congelato prima che R01–R12 scrivano le migrazioni; un errore trovato ora costa una riga di Markdown, dopo costa una contract-change e una migrazione. Punti principali: `MissionAccess` con PK senza `source` non regge `revoke(…, source)`; `TeamMembership` con PK `(teamId, userId)` impedisce di rientrare in una squadra; `timeLimitSec` per le missioni ORDINARY è ambiguo tra A-11 e il modello; mancano i vincoli CHECK "esattamente uno tra userId e teamId", gli indici sulle FK e quelli per i sweeper (A-08, A-18); la regola "non partecipare due volte, da solo e in squadra" (A-20) non è esprimibile con un indice e va fatta nel servizio sotto il lock della missione.
- **File:** nessuno ancora: `data-model.md` è condiviso e si modifica solo dopo l'accordo al kickoff dello Sprint 0 (lun 23 nov).
- **Come verificare:** la lista delle osservazioni nella sessione; verrà riportata come commento nella issue #4 per la discussione.
- **Prossimi passi:** OK di Domenico sulle osservazioni, discussione con Vincenzo e Matteo al kickoff, poi modifica di `data-model.md` e diagramma ER aggiornato.
- **Commit/PR:** nessuno (voce scritta il 18/11 su un branch locale mai pushato, recuperata il 23/11 nella PR di chiusura dello scaffold).

### 2026-11-18 17:02 · SCAFFOLD-BE · DONE: scaffold del backend mergiato su `develop`
- **Cosa:** la PR #57 (`chore/scaffold-backend`) è stata approvata da Vincenzo (P1) e Matteo (P2) e mergiata con squash su `develop` (`b7c6ad8`); la issue #51 è chiusa. Il backend ha il nucleo condiviso, gli 8 moduli vuoti, il database in Docker e 49 test verdi.
- **Perché:** SCAFFOLD-BE è la prima delle tre parti dello scaffold; servivano le approvazioni di entrambi perché lo scaffold crea cartelle di moduli di tutti e tre. Ora SCAFFOLD-FE (#52, P1) e SCAFFOLD-E2E (#53, P2) possono partire su una base comune, e SCAFFOLD (integrazione, P3) aspetta solo loro.
- **File:** nessuno in questo passo (registro del merge).
- **Come verificare:** `git log --oneline -1 b7c6ad8` su `develop`; `npm run deps -- SCAFFOLD-BE` → DONE; in `backend/` `npm test` → 49 test verdi.
- **Prossimi passi:** S0-DATAMODEL (#4) e S0-API (#5); SCAFFOLD (integrazione) dopo SCAFFOLD-FE e SCAFFOLD-E2E.
- **Commit/PR:** #57 (`b7c6ad8`).

### 2026-11-17 20:03 · SCAFFOLD-BE · test(shared): test unitari e di integrazione dello scaffold
- **Cosa:** 49 test Jest in due progetti. Unit (38): tutte le regole del `Validator` (input valido, errore di ogni regola, lunghezze ai limiti, campi opzionali, oggetti e array annidati con il percorso dell'errore, chiavi sconosciute scartate), `OffsetClock`, la mappatura degli errori (anche: un errore sconosciuto non espone il messaggio), il merge OpenAPI con il rilevamento dei duplicati, il bus degli eventi (ordine, disiscrizione, un subscriber che fallisce non blocca gli altri), i default e il binding dei port, la configurazione, e la regola ESLint `module-boundaries` con `RuleTester` (dimostra che scatta sugli import profondi tra moduli). Integration (11, su `sidequest_test` con supertest): health con `db: "up"`, rotta sconosciuta → 404 JSON, JSON non valido → 400 `INVALID_JSON`, `/api/docs.json` è un OpenAPI 3.1 valido, Swagger UI risponde, `validate()` → 400 `VALIDATION_ERROR` con il dettaglio per campo, il test router sposta l'orologio e azzera il DB, e il test router è **assente** quando `NODE_ENV` non è `test`. Helper `createTestApp()`, `migrateTestDb()`, `resetDb()`.
- **Perché:** specifica §7.1 ("working tests from setup"). Le basi condivise (validazione, errori, orologio, port) le useranno tutti: se si rompono, i test lo dicono subito. Gli integration test girano in sequenza (`--runInBand`) perché usano lo stesso database.
- **File:** `backend/tests/`, `PROGRESS.md`.
- **Come verificare:** in `backend/` con il DB avviato: `npm test` → 6 suite, 49 test verdi; `npm run test:coverage` → copertura ~95% e `coverage/lcov.info` per Sonar.
- **Prossimi passi:** PR `chore/scaffold-backend` → `develop`, con l'approvazione di Vincenzo e Matteo (i moduli hanno owner diversi).
- **Commit/PR:** questo commit.

### 2026-11-17 20:00 · SCAFFOLD-BE · feat(shared): scheletro del backend, nucleo condiviso e 8 moduli vuoti
- **Cosa:** creato `backend/` (Node 22, TypeScript strict, Express 5, Sequelize 6, Umzug, Socket.IO), solo infrastruttura:
  - `shared/`: `config` (il `.env` viene controllato all'avvio con il `Validator` e, se è sbagliato, l'avvio fallisce con l'elenco dei problemi), `validation` (il `Validator` scritto a mano con le regole `string`, `int`, `number`, `boolean`, `enum`, `email`, `uuid`, `isoDate`, `latitude`, `longitude`, `array`, `object`, `optional`, e il middleware `validate()` che risponde 400 `VALIDATION_ERROR` con l'errore di ogni campo), `errors` (gerarchia `AppError` ed error handler con il formato uniforme), `http` (paginazione), `clock` (`SystemClock`, `OffsetClock` nei test), `events` (bus degli eventi = Observer, catalogo degli eventi di dominio), `ports` (5 port = Strategy, registry `bindPort`/`getPort` = Dependency Injection, default sicuri), `db` (Sequelize, migratore Umzug, seed, registrazione dei modelli), `realtime/socket-server.ts` (senza autenticazione: è di R06A), `openapi` (`common.yaml` + merge dei frammenti, che fallisce sui duplicati), `testing/test-router.ts` (`/__test__/reset` e `/__test__/clock`, solo con `NODE_ENV=test`).
  - `app.ts` (helmet, cors, json con limite, morgan, `/api/v1`, `GET /health`, Swagger su `/api/docs` e `/api/docs.json`, 404 e error handler), `server.ts` (un solo server HTTP per REST e Socket.IO), `modules/registry.ts` con gli 8 moduli in ordine fisso; ogni modulo ha `index.ts` con `register(ctx)`, routes, controller, `services/`, `domain/`, `models/`, `dto/`, frammento OpenAPI e README.
  - Migrazione `000000000000-shared-baseline` (`pgcrypto`), 7 seed vuoti, script `db:migrate`, `db:migrate:undo`, `db:seed`, `db:reset` (rifiuta di girare in produzione).
  - ESLint (flat config + Prettier) con la regola locale `module-boundaries` (un modulo importa da un altro solo il suo `index.ts`) e il divieto di `Date.now()` nel codice applicativo; `Dockerfile` multi-stage; `sonar-project.properties`.
- **Perché:** specifica dello scaffold §6.1, §6.2, §6.5, §7.1. Scelte da saper spiegare: la regola sui confini è scritta a mano (30 righe) per non aggiungere un plugin; `validate()` mette i valori puliti in `res.locals.validated` perché in Express 5 `req.query` è in sola lettura; le chiavi sconosciute di un oggetto vengono scartate (nessun campo non previsto arriva ai servizi); i default dei port permettono di costruire un modulo prima di quello che lo fornisce. Deviazione dalla specifica: il default di `MissionAccessPort.canView` restituisce sempre `true`, perché senza i dati delle missioni (che sono del modulo `missions`) non può controllare "pubblicata e pubblica": fino a R07 tutte le missioni sono pubbliche e lo stato "pubblicata" lo controlla il modulo `missions`. `jsonwebtoken`, `bcryptjs`, `multer` ed `express-rate-limit` non sono installati: li aggiungono R01 e R05B. TypeScript 6 depreca `moduleResolution: node10`, quindi si usa `NodeNext`, che con questo `package.json` produce comunque CommonJS.
- **File:** `backend/` (tranne `tests/`), `sonar-project.properties`.
- **Come verificare:** in `backend/`: `npm ci`, copiare `.env.example` in `.env` (stessa porta del DB), `npm run db:migrate && npm run db:seed`, `npm run dev`, poi `GET http://localhost:3000/api/v1/health` → `{"status":"ok","db":"up",...}`; `npm run lint`, `npm run typecheck`, `npm run build`; `docker build backend` produce l'immagine.
- **Prossimi passi:** i test (commit successivo).
- **Commit/PR:** questo commit.

### 2026-11-17 19:50 · SCAFFOLD-BE · chore(repo): database in Docker e file di configurazione della root
- **Cosa:** iniziato SCAFFOLD-BE (#51, branch `chore/scaffold-backend`, issue a `status:in-progress`). Aggiunti `docker-compose.yml` (servizio `db` con `postgres:17-alpine`, volume nominato, healthcheck, credenziali e porta dal `.env` della root; servizio `adminer` opzionale nel profilo `tools`), `docker/postgres/init.sql` (crea `sidequest_test`; `sidequest_dev` lo crea `POSTGRES_DB`), `.env.example` della root, `.nvmrc` (22) e `.prettierrc`.
- **Perché:** specifica dello scaffold §7.4 e §7.5. La porta è configurabile (`DB_PORT`) perché sul PC di P3 la 5432 è già occupata da un PostgreSQL installato in locale: nel suo `.env` (non committato) usa 5433. Le credenziali sono solo per lo sviluppo locale. `init.sql` gira solo al primo avvio, quando il volume è vuoto.
- **File:** `docker-compose.yml`, `docker/postgres/init.sql`, `.env.example`, `.nvmrc`, `.prettierrc`.
- **Come verificare:** `cp .env.example .env`, poi `docker compose up -d db`; `docker compose ps` mostra `healthy`; `docker compose exec db psql -U sidequest -d sidequest_dev -c "\l"` elenca `sidequest_dev` e `sidequest_test`.
- **Prossimi passi:** il backend (commit successivo).
- **Commit/PR:** questo commit.

### 2026-11-17 19:45 · SCAFFOLD · docs(history): README della cartella `docs/history` con il link al PDF
- **Cosa:** aggiunto `docs/history/README.md`: link ben visibile al PDF nel branch `history` e alla release `history-latest`, spiegazione dei file della cartella e di come far comparire un passo nella storia. Prima, alle 19:42, la PR #55 era stata approvata e mergiata da Matteo (`0b869cb`); il primo aggiornamento automatico del branch `history` è andato a buon fine (commit di `github-actions[bot]` per `develop@0b869cb`).
- **Perché:** aprendo `docs/history/` su `develop` Domenico non trovava il PDF, che sta nel branch `history`; GitHub mostra il README sotto l'elenco dei file, così chiunque apra la cartella trova subito il link.
- **File:** `docs/history/README.md`, `PROGRESS.md`.
- **Come verificare:** aprire https://github.com/Mynamesdsuper/sidequest-group40/tree/develop/docs/history: sotto i file compare il link "Apri il PDF aggiornato".
- **Prossimi passi:** approvazione e merge di questa PR.
- **Commit/PR:** questo commit.

### 2026-11-17 19:39 · SCAFFOLD · ci(history): PDF della storia anche come file nel branch `history`
- **Cosa:** il workflow `history.yml`, oltre ad aggiornare la release `history-latest`, ora pubblica il PDF come file nel branch `history` (con un `README.md` preso da `docs/history/BRANCH-README.md`). Il branch ha un solo commit orfano, sostituito a ogni push su `develop` con un force-push. Creato subito a mano il branch con il PDF di `develop@cdfa2d7`, così il link funziona già. Aggiornati i link in README, `CLAUDE.md` (§9b, §10) e nell'introduzione della storia.
- **Perché:** Domenico vuole il PDF visibile come file nel repository, non solo come allegato di una release. Su `develop` il workflow non può fare commit (branch protection, che vale anche per i bot), e committare il PDF in ogni PR creerebbe conflitti sul file binario tra le PR parallele; un branch dedicato e non protetto risolve entrambi i problemi. Un solo commit sostituito ogni volta evita che i cloni di tutti crescano di circa 300 KB a ogni merge.
- **File:** `.github/workflows/history.yml`, `docs/history/BRANCH-README.md`, `README.md`, `CLAUDE.md`, `docs/history/overview.md`; branch `history` su GitHub.
- **Come verificare:** https://github.com/Mynamesdsuper/sidequest-group40/blob/history/SideQuest_Group40_History.pdf risponde; dopo il merge di questa PR l'esecuzione del workflow `history` è verde e il branch `history` ha un commit di `github-actions[bot]` che punta al nuovo `develop`.
- **Prossimi passi:** approvazione di questa PR (Vincenzo, revisore di P3) e merge.
- **Commit/PR:** questo commit.

### 2026-11-17 19:35 · SCAFFOLD · chore(repo): PR #47 mergiata su `develop`
- **Cosa:** Matteo ha approvato e mergiato con squash la PR #47 (commit `cdfa2d7` su `develop`), che conteneva anche la #54: task CLEANUP, pagina Start-here, direttive del coordinatore, scaffold diviso in tre parti, storia del progetto in PDF, registro in italiano, regola sull'attribuzione. Alle 19:36 il workflow `history` è andato a buon fine e ha sostituito da solo il PDF della release `history-latest`.
- **Perché:** con il piano nuovo su `develop`, Vincenzo e Matteo possono partire con lo Starter prompt 1 e poi con lo Starter prompt 2 sui loro task (SCAFFOLD-FE, SCAFFOLD-E2E). Un primo tentativo di merge era bloccato perché la PR non aveva ancora l'approvazione di un code owner (branch protection): Matteo ha prima approvato, poi mergiato.
- **File:** nessuno in più (merge).
- **Come verificare:** `git log --oneline -1 origin/develop` mostra `cdfa2d7`; `gh run list --workflow history` mostra l'esecuzione verde; `npm run deps -- --all` su `develop` elenca SCAFFOLD-BE/FE/E2E.
- **Prossimi passi:** il messaggio dello squash contiene i trailer `Co-Authored-By` dei commit del branch: si tolgono in CLEANUP; d'ora in poi cancellarli dal box di conferma dello squash-merge.
- **Commit/PR:** PR #47, `cdfa2d7`.

### 2026-11-17 19:33 · CLEANUP · docs(repo): nessuna attribuzione a strumenti di IA nei commit e nelle PR
- **Cosa:** aggiunta in `CLAUDE.md` §9 la regola: niente trailer `Co-Authored-By:` di Claude nei messaggi di commit e niente righe "Generated with Claude Code" nelle descrizioni di PR, issue e release. Tolta quella riga dalla descrizione della PR #54. Nota sul flusso: alle 19:26 Matteo ha mergiato la #54 dentro il branch della #47 (`chore/cleanup-task`, non protetto); quindi ora la #47 contiene tutto il lavoro di oggi e basta approvare e mergiare quella. Aggiornata la descrizione della #47 di conseguenza.
- **Perché:** il task CLEANUP (#48) dovrà togliere queste tracce prima del rilascio; se ogni sessione di ognuno continua ad aggiungerle, la pulizia finale cresce. La regola sta in `CLAUDE.md` perché la leggono le sessioni Claude Code di tutti e tre, non solo quelle di P3. Restano da pulire in CLEANUP i 7 commit già fatti con il trailer.
- **File:** `CLAUDE.md`, `PROGRESS.md`; descrizioni delle PR #47 e #54 su GitHub.
- **Come verificare:** `git log -1 --format=%B` di questo commit non contiene `Co-Authored-By`; `gh pr view 54 --json body` non contiene "Generated with".
- **Prossimi passi:** approvazione della #47 da parte di Vincenzo o Matteo, poi merge su `develop`.
- **Commit/PR:** questo commit, PR #47.

### 2026-11-17 19:19 · SCAFFOLD · chore(github): prima pubblicazione della storia del progetto su GitHub
- **Cosa:** creata a mano la pre-release `history-latest` (tag su `develop`) e caricato come allegato il PDF della storia generato da questo branch. Da ora è scaricabile al link fisso indicato nel README.
- **Perché:** Domenico vuole il PDF già su GitHub, non solo in locale. Il workflow `history.yml` che lo aggiorna esiste solo su questo branch e parte dal primo push su `develop`; fino al merge questa pubblicazione manuale fa da prima versione, poi ogni PR mergiata da chiunque lo ricostruisce e lo sovrascrive (`--clobber`). Nessuno deve rigenerarlo a mano: basta scrivere le voci in `PROGRESS.md`.
- **File:** nessuno nel repository oltre a questa voce (release GitHub).
- **Come verificare:** `gh release view history-latest` mostra l'allegato `SideQuest_Group40_History.pdf`; il link del README lo scarica.
- **Prossimi passi:** dopo il merge controllare che la prima esecuzione del workflow `history` sia verde e aggiorni l'allegato.
- **Commit/PR:** questo commit.

### 2026-11-17 19:16 · SCAFFOLD · fix(repo): autore dei commit collegato all'account giusto
- **Cosa:** i tre commit di questo branch (scaffold diviso, storia del progetto, storia in italiano) erano firmati con `panaro.domenico10@gmail.com`, che GitHub collega all'account `zZerith` e non a `Mynamesdsuper`. Impostato `user.email` del repository a `domenico.panaro1003@gmail.com` (la stessa email dei commit del setup), riscritto l'autore dei tre commit mantenendo le date originali (`git rebase --exec "git commit --amend --author=…"`), aggiornati gli hash citati in questo registro (`70cfef1` → `978dfbe`, `1389bd4` → `ad8cf80`) e fatto un force-push del solo branch `chore/split-scaffold`.
- **Perché:** l'analisi del repository Git (DOC-GIT) conta i commit per account GitHub: con l'email sbagliata questo lavoro sarebbe risultato di un altro account. Il force-push era sicuro perché il branch non è protetto, non è ancora mergiato e lo usa solo P3; `--force-with-lease` evita di sovrascrivere eventuali push altrui.
- **File:** `PROGRESS.md` (hash aggiornati e questa voce); configurazione git locale.
- **Come verificare:** `gh api repos/Mynamesdsuper/sidequest-group40/commits/978dfbe --jq .author.login` restituisce `Mynamesdsuper` (lo stesso per `ad8cf80` e per l'ultimo commit del branch).
- **Prossimi passi:** nessuno.
- **Commit/PR:** questo commit (riscritto insieme agli altri due).

### 2026-11-17 19:09 · SCAFFOLD · docs(history): storia del progetto e registro in italiano
- **Cosa:** la storia del progetto (PDF) e `PROGRESS.md` sono ora in italiano. Tradotte tutte le voci esistenti e aggiunta a ciascuna l'ora del commit che l'ha registrata; introduzione (`docs/history/overview.md`) ed etichette del PDF in italiano; `render-pdf.mjs` ha l'opzione `--lang it` (indice e copertina in italiano). L'ordine cronologico ora viene dalla data e ora nel titolo di ogni voce, non più da `git blame`. Aggiornate le regole in `CLAUDE.md` §9b, `CONTRIBUTING.md` e nelle tre guide (formato della voce con le etichette Cosa / Perché / File / Come verificare / Prossimi passi / Commit/PR); PDF delle guide rigenerati.
- **Perché:** Domenico vuole la storia del progetto in italiano da ora in poi, e il log del PDF è fatto con le voci di `PROGRESS.md`, quindi anche quelle passano all'italiano (eccezione alla regola "tutto il repository in inglese"; codice, commenti, messaggi di commit e gli altri documenti restano in inglese). `git blame` non andava più bene: tradurre una voce riscrive le sue righe, e su `develop` lo squash-merge mette tutte le voci di una PR nello stesso commit; l'ora scritta nel titolo invece resta stabile.
- **File:** `PROGRESS.md`, `scripts/history.mjs`, `scripts/history.test.mjs`, `scripts/render-pdf.mjs`, `docs/history/overview.md`, `.github/workflows/history.yml`, `CLAUDE.md`, `CONTRIBUTING.md`, `docs/guides/*`.
- **Come verificare:** `node --test scripts/history.test.mjs` (test verdi); `npm run history` produce il PDF in italiano con i passi in ordine; le voci senza ora generano un avviso.
- **Prossimi passi:** comunicare a Vincenzo e Matteo che le loro voci in `PROGRESS.md` vanno scritte in italiano, con l'ora.
- **Commit/PR:** questo commit.

### 2026-11-17 19:05 · SCAFFOLD · docs(history): storia del progetto ricostruita dopo ogni merge
- **Cosa:** aggiunto `npm run history` (`scripts/history.mjs`): costruisce un PDF con un'introduzione scritta a mano (`docs/history/overview.md`: scopo, il progetto, organizzazione del repository, modo di lavorare, fasi finora, glossario), poi tutte le voci di `PROGRESS.md` di tutte le sezioni in ordine cronologico, la storia dei commit e lo stato dei task. Il workflow `history.yml` lo ricostruisce a ogni push su `develop` e lo pubblica come allegato della pre-release `history-latest` (link fisso nel README). `CLAUDE.md` §9b e §10 e `CONTRIBUTING.md` lo spiegano. Un self-check con `node:test` copre l'ordinamento.
- **Perché:** Domenico vuole un unico documento che spieghi, in ordine, tutto ciò che è stato fatto al repository e che resti aggiornato dopo ogni modifica. `PROGRESS.md` contiene già queste informazioni, quindi il PDF viene generato da lì invece di essere scritto due volte. Il PDF non viene committato: tre PR corrono in parallelo e andrebbero in conflitto su un file binario; l'allegato di una release dà un link stabile senza fare push sui branch protetti. Nessuna dipendenza nuova: riusa `render-pdf.mjs` e il test runner integrato di Node.
- **File:** `scripts/history.mjs`, `scripts/history.test.mjs`, `docs/history/overview.md`, `.github/workflows/history.yml`, `package.json`, `.gitignore`, `CLAUDE.md`, `CONTRIBUTING.md`, `README.md`.
- **Come verificare:** `node --test scripts/history.test.mjs`; `npm run history` scrive `docs/history/SideQuest_Group40_History.pdf`; dopo il merge, l'esecuzione del workflow `history` è verde e l'allegato della release esiste.
- **Prossimi passi:** la prima build automatica avviene al merge di questa PR su `develop`; fino ad allora il PDF si costruisce in locale.
- **Commit/PR:** `ad8cf80`.

### 2026-11-17 18:58 · SCAFFOLD · chore(github): issue per le tre parti dello scaffold
- **Cosa:** eseguito `npm run issues:sync` da questo branch: create le label `task:SCAFFOLD-BE/FE/E2E` e le issue #51 (SCAFFOLD-BE, P3), #52 (SCAFFOLD-FE, P1), #53 (SCAFFOLD-E2E, P2), messe a `status:ready`; rinominata la #2 (SCAFFOLD) come task di integrazione con `status:blocked`; rigenerato il testo di tutte le issue dal piano (`--refresh-bodies`; prima verificato che nessuna issue avesse checkbox spuntate).
- **Perché:** Vincenzo e Matteo devono poter iniziare il 18 novembre con una issue, una checklist e lo Starter prompt 2, senza aspettare il merge di questa PR.
- **File:** nessuno nel repository (configurazione GitHub).
- **Come verificare:** `gh issue view 51` / `52` / `53`; `npm run deps -- --all` su questo branch mostra le tre parti READY e SCAFFOLD BLOCKED da esse.
- **Prossimi passi:** finché questa PR non è mergiata, `npm run deps` su `develop` non conosce i nuovi ID, e `deps-labeler` ricalcolerebbe le label con il vecchio piano alla chiusura di una issue: fare presto il merge della PR #47 e poi di questa.
- **Commit/PR:** nessuno (solo GitHub).

### 2026-11-17 18:57 · SCAFFOLD · chore(plan): scaffold del codice diviso in tre parti parallele
- **Cosa:** sostituito l'unico task SCAFFOLD con SCAFFOLD-BE (P3, 18–21 novembre: backend, nucleo condiviso, `docker-compose.yml`), SCAFFOLD-FE (P1, 18–22 novembre: frontend Angular, compresi gli stub `core/auth` e `core/realtime`) e SCAFFOLD-E2E (P2, 18–22 novembre: Playwright, fixture, smoke test, `docker-compose.demo.yml`). SCAFFOLD (P3, 23–24 novembre) ora li integra: `ci.yml`, `sonar.yml`, `setup:dev`, branch protection, quick start del README. Le checklist e i percorsi consentiti per ogni parte sono in `task-details.json`.
- **Perché:** ogni membro lavora dal primo giorno invece di aspettare una sola persona, e ognuno costruisce lo scheletro dell'area che poi possiederà (Vincenzo il frontend, Matteo i test E2E). L'ID SCAFFOLD resta come task di integrazione, così R01 e SONAR-SETUP mantengono gli stessi blocchi. SCAFFOLD-BE viene mergiato per primo perché fissa le convenzioni TypeScript/ESLint/Prettier che le altre due parti seguono.
- **File:** `docs/plan/tasks.json`, `docs/plan/task-details.json`, `docs/plan/PLAN.md`, `docs/plan/START-HERE.md`, le tre guide, i loro PDF, `CLAUDE.md` (riga di stato), `README.md` (riga di stato).
- **Come verificare:** `npm run plan:validate` stampa "Plan OK: 50 tasks, no cycles, 0 warning(s)"; `npm run deps -- SCAFFOLD` elenca le tre parti come blocchi.
- **Prossimi passi:** creare le tre issue, aggiornare titolo, testo e label di stato della issue SCAFFOLD (#2), mettere le nuove issue a `status:ready` (fatto alle 18:58, vedi sopra). Questo branch è costruito sopra la PR #47 e viene ribasato su `develop` dopo il suo merge.
- **Commit/PR:** `978dfbe`.
