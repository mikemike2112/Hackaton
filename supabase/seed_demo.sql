-- Mini test della demo: superato → certificato (D24).
-- Test di CATALOGO (company_id null), idempotente sul titolo.
insert into tests (company_id, title, sector, price, duration_sec, pass_score, questions)
select null, 'Prova demo – Personal Trainer', 'Fitness', 0, 120, 60, $q$[
  {"id":"d1","type":"video_mc","prompt":"Nel video c'è un errore di esecuzione?","media":"https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.webm","options":["Ginocchia in valgo","Talloni sollevati","Schiena arrotondata","Nessun errore"],"correct":3,"points":10},
  {"id":"d2","type":"video_spot","prompt":"Ferma il video quando il fiore si apre del tutto","media":"https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.webm","correct_sec":3,"tolerance":1.5,"points":10},
  {"id":"d3","type":"tf","prompt":"Durante lo squat le ginocchia devono restare allineate alle punte dei piedi","correct":true,"points":10}
]$q$::jsonb
where not exists (select 1 from tests where company_id is null and title = 'Prova demo – Personal Trainer');
