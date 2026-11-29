# Costos

Estimació de planificació en USD per mes el 29 de novembre de 2026. L'entorn de proves i la comprovació de disponibilitat no han requerit cap contractació. Els impostos, tipus de canvi, SMTP, domini i treball editorial depenen del proveïdor o del titular.

## Hipòtesis

Cada visita produeix **1,8 pàgines vistes**, **0,12 MB lliurats per pàgina** després de memòria cau i compressió, **4 peticions CDN per pàgina** i **0,2 peticions de servidor per visita**. El volum d'Auth és un **8 % de les visites en usuaris actius amb compte**. S'ha de substituir aquesta hipòtesi pels usuaris únics reals. El nombre de partides de convidat no implica escriptures a PostgreSQL.

| Visites | Pàgines vistes | Transferència (GB) | Peticions CDN | Execucions de servidor | Usuaris amb compte (MAU) |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 10.000 | 18.000 | 2,16 | 72.000 | 2.000 | 800 |
| 100.000 | 180.000 | 21,6 | 720.000 | 20.000 | 8.000 |
| 500.000 | 900.000 | 108 | 3.600.000 | 100.000 | 40.000 |
| 1.000.000 | 1.800.000 | 216 | 7.200.000 | 200.000 | 80.000 |
| 5.000.000 | 9.000.000 | 1.080 | 36.000.000 | 1.000.000 | 400.000 |

## Escenaris de proveïdor

- **Netlify Free** dona 300 crèdits al mes amb límit dur i sense recàrrega. El connector identifica un equip Free. Per validar una fase pilot, cal mesurar els crèdits de transferència, peticions i còmput contra l'ús real. [Plans](https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/credit-based-pricing-plans/)
- **Vercel Pro** comença a 20 USD/mes per un seient i inclou crèdit de recursos. La modalitat d'ús regional amb 1 TB i 10 milions de peticions cobriria les columnes CDN fins a l'escenari d'un milió dins les hipòtesis. A cinc milions, 80 GB addicionals i 26 M de peticions donen uns 64–111 USD addicionals abans de descomptar crèdits i comptar funcions, imatges i altres recursos. Torna a calcular si l'amfitrió usa Flat Rate CDN. [Vercel Pro](https://vercel.com/docs/plans/pro-plan) · [Tarifes regionals](https://vercel.com/docs/pricing/regional-pricing)
- **Supabase Free** anuncia 50.000 MAU i 500 MB de base per projecte. El compte té exhaurides les dues places actives. **Supabase Pro** comença a 25 USD/mes i inclou 100.000 MAU. A 400.000 MAU, 300.000 addicionals a 0,00325 USD són 975 USD/mes addicionals. A la resta d'escenaris l'Auth queda dins de la quota Pro. Cal comptabilitzar storage, transferència, còpies ampliades, connexions i còmput si les mètriques s'acosten als límits. [Supabase Pricing](https://supabase.com/pricing)
- **Base orientativa Vercel Pro + Supabase Pro** de 45 USD/mes fins a un milió de visites sotmesa a les hipòtesis anteriors i als crèdits inclosos. A cinc milions, uns 1.084–1.131 USD/mes abans dels crèdits i els costos variables restants. El pla d'arrencada verificat en el torn suma 0 USD contractats.
- **Domini, correu i APIs**. Cap domini comprat. Consulta el preu de registre i renovació del nom aprovat. L'Auth públic necessita un SMTP transaccional configurat i un domini de remitent validat. El catàleg de proves utilitza dades incrustades i no fa peticions a APIs de contingut per partida. [Supabase SMTP](https://supabase.com/docs/guides/auth/auth-smtp)
