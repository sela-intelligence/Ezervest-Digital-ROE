# Screen -> code map

Which function draws each screen, and which file it is in. (Search the function name with Ctrl+F in that file.)

| Role | Screen | Tab id | Function | File |
|---|---|---|---|---|
| member | Overview | `home` | `home()` | `js/member.js` |
| member | Overview: money | `ovMoney` | `ovMoney()` | `js/member.js` |
| member | Overview: progress | `ovProgress` | `ovProgress()` | `js/member.js` |
| member | Overview: services | `ovServices` | `ovServices()` | `js/member.js` |
| member | Menu (hamburger) | `menu` | `menuPage()` | `js/core.js` |
| member | My money | `stm` | `stm()` | `js/member.js` |
| member | Investments | `inv` | `inv()` | `js/member.js` |
| member | Shares | `shr` | `shr()` | `js/member.js` |
| member | Transactions | `rec` | `rec()` | `js/member.js` |
| member | Governance | `dcs` | `docs()` | `js/member.js` |
| member | Voting & motions | `vote` | `vting()` | `js/voting.js` |
| member | Voting & motions > Polls tab | `vote` | `vtPollsView()` | `js/polls.js` |
| admin, cfo, secretary, cio | Polls & elections (set up, release, close) | `polls` | `pollsEntry()` -> `vtPollManageView()` | `js/polls.js` |
| all roles | Community dashboard home (tiles) | `com` | `com()` -> `cmHome()` | `js/community.js` |
| all roles | Community pages (each tile opens one; back button returns home) | `com` | `cmToday()`, `cmBook()`, `cmRefl()`, `cmCirc()`, `cmMsg()`, `cmJourney()`, `cmMe()` | `js/community.js` |
| all roles | Resolutions & actions (read-only: actions, agendas, resolutions register) | `resView` | `resolutionsViewPage()` | `js/secview.js` |
| all roles | Calendar: published agenda under each meeting | `cal` | `calAgenda()` | `js/secview.js` |
| member | Knowledge library | `lib` | `lib()` | `js/member.js` |
| member | Voice (Suggestions & surveys: tabs Surveys / Suggestion box) | `voice` | `voice()` | `js/voice.js` |
| secretary, admin | Voice: reply to suggestions, New survey builder, survey results, Close survey | `voice` | `voice()` -> `vcSuggest()`, `vcSurveys()`, `vcBuilder()` | `js/voice.js` |
| all roles | Member directory (tabs Directory / My profile / Introductions; Admin and Auditor browse only) | `ppl` | `ppl()` -> `drDir()`, `drProfile()`, `drIntros()` | `js/directory.js` |
| member | Notifications | `inb` | `inb()` | `js/member.js` |
| member | Calendar & events | `cal` | `cal()` | `js/member.js` |
| member | My journey | `yr` | `yr()` | `js/member.js` |
| member | My certificates | `myCerts` | `myCertificatesPage()` | `js/member.js` |
| member | Professional development | `proDev` | `proDev()` | `js/member.js` |
| member | Professional development > Resume | `proDev` (view `resume`) | `pdResume()`, print: `pdPrintResume()` | `js/member.js` |
| member | Professional development > Career Pathway | `proDev` (view `career`) | `pdCareer()` | `js/member.js` |
| member | Professional development > Skills | `proDev` (view `skills`) | `pdSkills()` | `js/member.js` |
| member | Professional development > Divine Purpose | `proDev` (view `purpose`) | `pdPurpose()` | `js/member.js` |
| member | My account | `prof` | `prof()` | `js/member.js` |
| admin | Menu (hamburger) | `menu` | `menuPage()` | `js/core.js` |
| admin | Admin dashboard | `dash` | `dash()` | `js/shared.js` |
| admin | Member management | `mem` | `mem()` | `js/admin.js` |
| admin | Membership numbers | `membershipNumbers` | `membershipNumbersPage()` | `js/admin.js` |
| admin | Member monitoring | `memberMonitor` | `memberMonitoringPage()` | `js/admin.js` |
| admin | Formal reviews | `reviews` | `formalReviewsPage()` | `js/shared.js` |
| admin | Document acknowledgements | `docTracking` | `documentTrackingPage()` | `js/admin.js` |
| admin | Edit governing documents | `govEdit` | `governingEditorPage()` | `js/governance.js` |
| admin | Investment register | `cioInv` | `cioInvestmentsPage()` | `js/cio.js` |
| admin | Investment reporting | `cioReport` | `investmentReportingPage()` | `js/cio.js` |
| admin | Meeting minutes | `minutes` | `minutesPage()` | `js/shared.js` |
| admin, secretary | Send email to all members | `mail` | `mailerPage()` | `js/mailer.js` |
| admin | Communications | `msg` | `messagesPage()` | `js/shared.js` |
| admin | Audit oversight | `aud` | `auditQuestionsPage()` | `js/shared.js` |
| admin | Certificates | `certificates` | `certificatesPage()` | `js/admin.js` |
| admin | Approvals & notices | `off` | `off()` | `js/shared.js` |
| cfo | Menu (hamburger) | `menu` | `menuPage()` | `js/core.js` |
| cfo | Finance home | `dash` | `dash()` | `js/shared.js` |
| cfo | Record transactions | `led` | `ledger()` | `js/cfo.js` |
| cfo | Review approvals | `off` | `off()` | `js/shared.js` |
| cfo | Financial questions | `aud` | `auditQuestionsPage()` | `js/shared.js` |
| cfo | Member statements | `cfoStatements` | `cfoMemberStatementsPage()` | `js/cfo.js` |
| cfo | Cash position | `cfoCash` | `cfoCashPositionPage()` | `js/cfo.js` |
| cfo | Reconciliation | `cfoRecon` | `cfoReconPage()` | `js/cfo.js` |
| cfo | Budget & expenses | `cfoBudget` | `cfoBudgetPage()` | `js/cfo.js` |
| cfo | Dividend workspace | `cfoDividends` | `cfoDividendPage()` | `js/cfo.js` |
| cfo | Period closing | `cfoClose` | `cfoClosePage()` | `js/cfo.js` |
| cfo | Reports & exports | `finReport` | `financialReportingPage()` | `js/cfo.js` |
| cfo | Certificates | `certificates` | `certificatesPage()` | `js/admin.js` |
| secretary | Menu (hamburger) | `menu` | `menuPage()` | `js/core.js` |
| secretary | Secretary dashboard | `dash` | `dash()` | `js/shared.js` |
| secretary | Schedule & send | `schedule` | `schedulePage()` | `js/secretary.js` |
| secretary | Meeting agendas | `agenda` | `agendaPage()` | `js/secretary.js` |
| secretary | Attendance register | `secretaryAttendance` | `secretaryAttendancePage()` | `js/secretary.js` |
| secretary | Absence & compliance | `absences` | `absenceReportPage()` | `js/secretary.js` |
| secretary | Resolutions & actions | `resolutions` | `resolutionsPage()` | `js/secretary.js` |
| secretary | Formal reviews | `reviews` | `formalReviewsPage()` | `js/shared.js` |
| secretary | Meeting minutes | `minutes` | `minutesPage()` | `js/shared.js` |
| secretary | Member communications | `msg` | `messagesPage()` | `js/shared.js` |
| secretary | Administrative approvals | `off` | `off()` | `js/shared.js` |
| auditor | Menu (hamburger) | `menu` | `menuPage()` | `js/core.js` |
| auditor | Audit dashboard | `dash` | `dash()` | `js/shared.js` |
| auditor | Financial records | `auditFinancial` | `auditFinancialPage()` | `js/auditor.js` |
| auditor | Membership register | `auditMembers` | `auditMembersPage()` | `js/auditor.js` |
| auditor | Investment register | `auditInvestments` | `auditInvestmentsPage()` | `js/auditor.js` |
| auditor | Meetings & minutes | `auditMeetings` | `auditMeetingsPage()` | `js/auditor.js` |
| auditor | Governance & decisions | `auditGovernance` | `auditGovernancePage()` | `js/auditor.js` |
| auditor | Audit questions | `aud` | `auditQuestionsPage()` | `js/shared.js` |
| cio | Menu (hamburger) | `menu` | `menuPage()` | `js/core.js` |
| cio | Investment dashboard | `dash` | `dash()` | `js/shared.js` |
| cio | Investment pipeline | `cioInv` | `cioInvestmentsPage()` | `js/cio.js` |
| cio | Investment reporting | `cioReport` | `investmentReportingPage()` | `js/cio.js` |

Every officer role also sees all the Member screens; those are drawn by the functions listed under "member".
