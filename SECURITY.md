# Seguretat

Les credencials es configuren a l'entorn. La clau de servei i la llavor de competició només es llegeixen en fitxers de servidor. Les rutes d'API validen origen, JSON, mida i esquema. Les accions exigeixen sessió o el rol explícit corresponent.

Les taules amb dades d'usuari tenen RLS i concessions explícites. Els jugadors poden consultar i editar les dades pròpies que els corresponen. Les preguntes i sessions competitives només són accessibles pel rol de servei. Les RPC de puntuació apliquen bloqueig de fila, límit temporal i puntuació calculada. El mínim temporal evita registres impossibles trivials. Un jugador que col·labori amb un altre o memoritzi preguntes pot conservar un avantatge. L'ampliació del banc i el seguiment de patrons són pendents.

La CSP restringeix les fonts al propi lloc, bloqueja objectes i incrustació i admet els scripts d'hidratació inline de Next. La CSP amb nonce per a pàgines sensibles, WAF de producció i monitorització de pics són feina pendent. Els informes de convidats comparteixen una quota si l'amfitrió no dona una identitat IP de confiança. No es guarden IP en cru.

Les proves del repositori cobreixen els permisos de dues identitats, els intents repetits de puntuació i la moderació. Una auditoria externa i una prova de càrrega en desplegament s'hauran de completar abans del llançament.

Per a una instància dedicada, programa verificacions de còpies i restauració en un entorn separat. L'esborrat de comptes aplica cascada a perfils, resultats, favorits i informes identificats. Els registres d'auditoria es desvinculen del compte. Cal aprovar terminis de retenció, exportació i gestió d'incidències abans de tractar dades d'usuaris en producció.

La recuperació de contrasenya exigeix una verificació de correu i una prova de recuperació de deu minuts vinculada al token de la sessió. Els duels utilitzen codis aleatoris de 64 bits i una quota de cinc creacions diàries per compte. Una tercera identitat no pot consultar o ocupar una sala completa.
