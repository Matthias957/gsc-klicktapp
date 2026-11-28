# Var försvann klicken?

[Prova verktyget på matthiasmoreillon.se](https://matthiasmoreillon.se/verktyg/klicktapp/)

Jämför klick från två perioder i Google Search Console. Listan börjar med sidorna som tappade flest klick. Se klick, exponeringar, CTR och position före och efter, och spara jämförelsen som CSV för uppföljning.

![Exempel med klickskillnad, sorterade sidrader och knapp för CSV-export](docs/resultat.png)

## Prova på en minut

1. Öppna `index.html` i webbläsaren.
2. Klicka på **Prova med exempeldata**. Du kan också använda [den tidigare](examples/tidigare-sidor.csv) och [den senare sidfilen](examples/senare-sidor.csv) för att prova filimporten.
3. Sidan om flyttstädning står för 73 färre klick. Den totala klickskillnaden för de tre matchade sidorna är −82. Spara jämförelsen som CSV för att få alla rader på en gång.

## Hämta dina egna filer

Öppna [Resultat för sökresultat i Google Search Console](https://search.google.com/search-console/performance/search-analytics). Välj webbplats, datum och fliken **Sidor**. Klicka på **Exportera → Ladda ned som CSV**. Gör samma sak för den andra perioden med samma filter och samma antal dagar. Välj `Sidor.csv` eller `Pages.csv` från varje nedladdning. [Googles exportguide](https://support.google.com/webmasters/answer/12919797?hl=sv)

## Så läser du resultatet

- Klickskillnaden räknas för exakta URL:er som finns i båda filerna.
- Rader som bara finns i en export visas separat. Ett saknat värde lämnas tomt i den sparade jämförelsen.
- Siffrorna beskriver raderna i exporterna. Exponeringar, CTR och position kan ge en ledtråd om vad du bör undersöka vidare.

Båda CSV-filerna läses i webbläsaren. Verktyget har stöd för svenska och engelska sidexporter upp till 5 MB per fil.

## Utveckling

`click-data.mjs` läser och jämför CSV. `click.mjs` kopplar beräkningen till formuläret. Ändra källfilerna och kör `python3 build.py` för att bygga om `index.html`. Python används vid bygget. Den färdiga sidan går att öppna direkt, även offline.

Byggt av Matthias Moreillon.
