# Ruční kontrola před vydáním

Automatické testy nepokryjí hlas, zvuky a chování na skutečném telefonu. Před sloučením
větší změny do `main` otevři **zkušební adresu z Cloudflare** (odkaz je v pull requestu)
a vyzkoušej to na telefonu. Stačí pár minut.

- [ ] Stránka se načte, karty mají obrázky.
- [ ] Klepnutí na kartu slovo přečte nahlas (iPhone i Android, pokud jsou po ruce).
- [ ] Čtení s rodičem: projdu jedno kolo, na konci jsou hvězdičky.
- [ ] Najdi slovo: slovo se ozve samo i po klepnutí na žluté tlačítko.
- [ ] Pexeso: karty jsou celé vidět, nic se nepřekrývá, na výšku i na šířku.
- [ ] Pexeso proti robotovi: robot tahá sám, čte slova, nejlehčí úroveň je pro dítě opravdu porazitelná.
- [ ] Přepnutí EN / CZ.
- [ ] Zapnuté zvuky hrají, vypnuté nehrají.
- [ ] Nová slova (pokud přibyla): obrázek dává smysl, věta a tip jsou bez překlepů.
