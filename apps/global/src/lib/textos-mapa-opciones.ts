// Textos de los filtros, los ajustes y las opciones del mapa de gasolineras, en cada idioma. Son plantillas sin
// funciones ({n}, {p}…): el script del mapa las rellena en el navegador. Mismo tono que textos-mapa.ts.

import type { Idioma } from "./textos";

export interface TextosOpciones {
  filtros: string;
  personalizar: string;
  abiertas: string;
  siempre: string;
  sinAutopista: string;
  precioMax: string;
  sinLimite: string;
  marcas: string;
  buscarMarca: string;
  quitarFiltros: string;
  /** Botón que cierra los filtros: «Ver 85 gasolineras» */
  ver: string;
  sinFiltro: string;
  /** Se busca cerca de un sitio de un país sin mapa */
  sinPais: string;
  favoritas: string;
  favVacio: string;
  guardar: string;
  guardada: string;
  compartir: string;
  copiado: string;
  porDistancia: string;
  porCompensa: string;
  /** Etiqueta de la que sale más a cuenta contando el viaje */
  compensa: string;
  compensaRes: string;
  sinAhorro: string;
  mediaZona: string;
  verMas: string;
  menosMedia: string;
  masMedia: string;
  igualMedia: string;
  abierta: string;
  cierra: string;
  cerrada: string;
  abre: string;
  abreDia: string;
  siempreAbierta: string;
  festivo: string;
  cocheT: string;
  litros: string;
  consumo: string;
  cocheNota: string;
  descT: string;
  descNota: string;
  descMarca: string;
  descCts: string;
  anadir: string;
  quitarDesc: string;
  conDescuento: string;
  aspecto: string;
  claro: string;
  detallado: string;
  oscuro: string;
  colores: string;
  colPais: string;
  colZona: string;
  nav: string;
  navTodas: string;
  vecinos: string;
  recordar: string;
  privado: string;
  restablecer: string;
  listo: string;
  direcciones: string;
  verPais: string;
  barato: string;
  caro: string;
  /** Página con todos los países en un mapa */
  europaLead: string;
  tablaT: string;
  pais: string;
  pRuta: string;
  rRuta: string;
  pDesvio: string;
  rDesvio: string;
}

export const TEXTOS_O: Record<Idioma, TextosOpciones> = {
  es: {
    filtros: "Filtros", personalizar: "Personalizar", abiertas: "Abiertas ahora", siempre: "Abiertas 24 horas", sinAutopista: "Sin autopistas",
    precioMax: "Precio máximo", sinLimite: "Sin límite", marcas: "Marcas", buscarMarca: "Buscar marca", quitarFiltros: "Quitar filtros", ver: "Ver {n}",
    sinPais: "Aún no tenemos precios por gasolinera en esa zona. Sí los hay en {paises}.",
    sinFiltro: "Ninguna gasolinera de esta zona cumple los filtros.", favoritas: "Favoritas", favVacio: "Toca la estrella de una gasolinera para guardarla aquí y ver su precio cada día.",
    guardar: "Guardar en favoritas", guardada: "Quitar de favoritas", compartir: "Compartir", copiado: "Enlace copiado",
    porDistancia: "Por distancia", porCompensa: "Lo que compensa", compensa: "Compensa",
    compensaRes: "Te compensa {n}: ahorras {e} frente a la más cercana, viaje incluido.", sinAhorro: "La más cercana es la que más compensa: ir más lejos no sale a cuenta.",
    mediaZona: "{n} en el mapa. Precio medio: {p}.", verMas: "Ver más",
    menosMedia: "{c} menos por litro que la media cercana. En {l} litros ahorras {e}.", masMedia: "{c} más por litro que la media cercana. En {l} litros pagas {e} más.", igualMedia: "Precio igual a la media cercana.",
    abierta: "Abierta", cierra: "cierra a las {h}", cerrada: "Cerrada", abre: "abre a las {h}", abreDia: "abre el {d} a las {h}", siempreAbierta: "Abierta 24 horas", festivo: "En festivos puede cambiar.",
    cocheT: "Tu coche", litros: "Litros que repostas", consumo: "Consumo (l/100 km)", cocheNota: "Sirve para calcular cuánto ahorras y si merece la pena ir más lejos.",
    descT: "Tus descuentos", descNota: "Si tienes tarjeta o aplicación de una marca, el mapa y las listas usan el precio que pagas tú.", descMarca: "Marca", descCts: "cént./l", anadir: "Añadir", quitarDesc: "Quitar descuento", conDescuento: "con tu descuento",
    aspecto: "Aspecto del mapa", claro: "Claro", detallado: "Detallado", oscuro: "Oscuro", colores: "Colores según los precios de", colPais: "Todo el país", colZona: "Lo que se ve",
    nav: "Abrir «Cómo llegar» con", navTodas: "Elegir cada vez", vecinos: "Mostrar también los países vecinos", recordar: "Abrir el mapa donde lo dejé",
    privado: "Se guarda solo en este navegador.", restablecer: "Restablecer", listo: "Listo", direcciones: "Direcciones", verPais: "Ver el mapa entero", barato: "Barato", caro: "Caro",
    europaLead: "Toca un país para ver sus gasolineras o calcula una ruta que cruce varios: te enseñamos dónde sale más barato parar.",
    tablaT: "Precio medio de hoy en cada país", pais: "País",
    pRuta: "¿Puedo buscar gasolineras en una ruta por varios países?", rRuta: "Sí. En «En mi ruta», escribe la salida y el destino, aunque estén en países distintos. El mapa carga las gasolineras de {paises} que quedan de camino y las ordena por precio o por orden de paso.",
    pDesvio: "¿Compensa desviarse para repostar más barato?", rDesvio: "Depende de los litros y de la distancia. Con 50 litros, 5 céntimos menos por litro son 2,50 €; un desvío de 10 km de ida y otros 10 de vuelta gasta unos 2 € en combustible. Ordena la lista por «Lo que compensa» y el mapa hace la cuenta con tu coche.",
  },
  de: {
    filtros: "Filter", personalizar: "Anpassen", abiertas: "Jetzt geöffnet", siempre: "24 Stunden geöffnet", sinAutopista: "Ohne Autobahn",
    precioMax: "Höchstpreis", sinLimite: "Kein Limit", marcas: "Marken", buscarMarca: "Marke suchen", quitarFiltros: "Filter zurücksetzen", ver: "{n} anzeigen",
    sinPais: "Für diese Gegend haben wir noch keine Preise einzelner Tankstellen. Es gibt sie für {paises}.",
    sinFiltro: "In diesem Ausschnitt passt keine Tankstelle zu deinen Filtern.", favoritas: "Favoriten", favVacio: "Tippe bei einer Tankstelle auf den Stern, um sie hier zu speichern und ihren Preis jeden Tag zu sehen.",
    guardar: "Als Favorit speichern", guardada: "Aus Favoriten entfernen", compartir: "Teilen", copiado: "Link kopiert",
    porDistancia: "Nach Entfernung", porCompensa: "Was sich lohnt", compensa: "Lohnt sich",
    compensaRes: "{n} lohnt sich: Du sparst {e} gegenüber der nächsten Tankstelle, Fahrt inklusive.", sinAhorro: "Am meisten lohnt sich die nächste Tankstelle: Weiter zu fahren bringt nichts.",
    mediaZona: "{n} im Ausschnitt. Durchschnittspreis: {p}.", verMas: "Mehr anzeigen",
    menosMedia: "{c} pro Liter unter dem Durchschnitt der Umgebung. Bei {l} Litern sparst du {e}.", masMedia: "{c} pro Liter über dem Durchschnitt der Umgebung. Bei {l} Litern zahlst du {e} mehr.", igualMedia: "Der Preis entspricht dem Durchschnitt der Umgebung.",
    abierta: "Geöffnet", cierra: "schließt um {h}", cerrada: "Geschlossen", abre: "öffnet um {h}", abreDia: "öffnet {d} um {h}", siempreAbierta: "24 Stunden geöffnet", festivo: "An Feiertagen eventuell abweichend.",
    cocheT: "Dein Auto", litros: "Liter pro Tankfüllung", consumo: "Verbrauch (l/100 km)", cocheNota: "Damit rechnen wir aus, wie viel du sparst und ob sich ein Umweg lohnt.",
    descT: "Deine Rabatte", descNota: "Du hast eine Karte oder App einer Marke? Dann zeigen Karte und Listen den Preis, den du wirklich zahlst.", descMarca: "Marke", descCts: "ct/l", anadir: "Hinzufügen", quitarDesc: "Rabatt entfernen", conDescuento: "mit deinem Rabatt",
    aspecto: "Kartenstil", claro: "Hell", detallado: "Detailliert", oscuro: "Dunkel", colores: "Farben nach den Preisen", colPais: "Im ganzen Land", colZona: "Im Ausschnitt",
    nav: "Route öffnen mit", navTodas: "Jedes Mal wählen", vecinos: "Auch Nachbarländer zeigen", recordar: "Karte dort öffnen, wo ich zuletzt war",
    privado: "Wird nur in diesem Browser gespeichert.", restablecer: "Zurücksetzen", listo: "Fertig", direcciones: "Adressen", verPais: "Ganze Karte zeigen", barato: "Günstig", caro: "Teuer",
    europaLead: "Tippe auf ein Land, um seine Tankstellen zu sehen, oder plane eine Route über mehrere Länder: Wir zeigen dir, wo sich der Tankstopp lohnt.",
    tablaT: "Durchschnittspreis heute nach Land", pais: "Land",
    pRuta: "Kann ich Tankstellen auf einer Route durch mehrere Länder suchen?", rRuta: "Ja. Gib unter „Auf meiner Route“ Start und Ziel ein, auch wenn sie in verschiedenen Ländern liegen. Die Karte lädt die Tankstellen aus {paises}, die auf dem Weg liegen, und sortiert sie nach Preis oder in Fahrtrichtung.",
    pDesvio: "Lohnt sich ein Umweg zum Tanken?", rDesvio: "Das hängt von Menge und Entfernung ab. Bei 50 Litern bringen 5 Cent weniger pro Liter 2,50 €; 10 km hin und 10 km zurück kosten rund 2 € Sprit. Sortiere die Liste nach „Was sich lohnt“, dann rechnet die Karte mit den Werten deines Autos.",
  },
  fr: {
    filtros: "Filtres", personalizar: "Personnaliser", abiertas: "Ouvertes maintenant", siempre: "Ouvertes 24 h/24", sinAutopista: "Hors autoroute",
    precioMax: "Prix maximum", sinLimite: "Sans limite", marcas: "Enseignes", buscarMarca: "Chercher une enseigne", quitarFiltros: "Effacer les filtres", ver: "Voir {n}",
    sinPais: "Nous n'avons pas encore les prix par station dans cette zone. Ils sont disponibles pour : {paises}.",
    sinFiltro: "Aucune station de cette zone ne correspond aux filtres.", favoritas: "Favoris", favVacio: "Touchez l'étoile d'une station pour l'enregistrer ici et suivre son prix chaque jour.",
    guardar: "Ajouter aux favoris", guardada: "Retirer des favoris", compartir: "Partager", copiado: "Lien copié",
    porDistancia: "Par distance", porCompensa: "Le plus rentable", compensa: "Rentable",
    compensaRes: "{n} vaut le détour : {e} d'économie par rapport à la plus proche, trajet compris.", sinAhorro: "La plus proche est la plus rentable : aller plus loin ne fait rien gagner.",
    mediaZona: "{n} sur la carte. Prix moyen : {p}.", verMas: "Voir plus",
    menosMedia: "{c} de moins par litre que la moyenne des environs. Sur {l} litres, vous économisez {e}.", masMedia: "{c} de plus par litre que la moyenne des environs. Sur {l} litres, vous payez {e} de plus.", igualMedia: "Prix égal à la moyenne des environs.",
    abierta: "Ouverte", cierra: "ferme à {h}", cerrada: "Fermée", abre: "ouvre à {h}", abreDia: "ouvre {d} à {h}", siempreAbierta: "Ouverte 24 h/24", festivo: "Peut changer les jours fériés.",
    cocheT: "Votre voiture", litros: "Litres par plein", consumo: "Consommation (l/100 km)", cocheNota: "Pour calculer vos économies et savoir si un détour vaut la peine.",
    descT: "Vos remises", descNota: "Vous avez la carte ou l'application d'une enseigne ? La carte et les listes affichent alors le prix que vous payez vraiment.", descMarca: "Enseigne", descCts: "cts/l", anadir: "Ajouter", quitarDesc: "Supprimer la remise", conDescuento: "avec votre remise",
    aspecto: "Aspect de la carte", claro: "Clair", detallado: "Détaillé", oscuro: "Sombre", colores: "Couleurs selon les prix", colPais: "De tout le pays", colZona: "De la zone affichée",
    nav: "Ouvrir l'itinéraire avec", navTodas: "Choisir à chaque fois", vecinos: "Afficher aussi les pays voisins", recordar: "Rouvrir la carte là où je l'ai laissée",
    privado: "Enregistré uniquement dans ce navigateur.", restablecer: "Réinitialiser", listo: "Terminé", direcciones: "Adresses", verPais: "Voir toute la carte", barato: "Pas cher", caro: "Cher",
    europaLead: "Touchez un pays pour voir ses stations, ou calculez un trajet qui en traverse plusieurs : nous vous montrons où faire le plein au meilleur prix.",
    tablaT: "Prix moyen du jour par pays", pais: "Pays",
    pRuta: "Puis-je chercher des stations sur un trajet dans plusieurs pays ?", rRuta: "Oui. Dans « Sur mon trajet », saisissez le départ et l'arrivée, même s'ils sont dans des pays différents. La carte charge les stations ({paises}) situées sur le chemin et les classe par prix ou dans l'ordre du trajet.",
    pDesvio: "Faire un détour pour payer moins cher vaut-il la peine ?", rDesvio: "Cela dépend des litres et de la distance. Pour 50 litres, 5 centimes de moins par litre font 2,50 € ; 10 km à l'aller et 10 au retour consomment environ 2 € de carburant. Triez la liste par « Le plus rentable » : la carte fait le calcul avec votre voiture.",
  },
  it: {
    filtros: "Filtri", personalizar: "Personalizza", abiertas: "Aperti ora", siempre: "Aperti 24 ore", sinAutopista: "Senza autostrade",
    precioMax: "Prezzo massimo", sinLimite: "Nessun limite", marcas: "Marchi", buscarMarca: "Cerca marchio", quitarFiltros: "Togli i filtri", ver: "Mostra {n}",
    sinPais: "Per questa zona non abbiamo ancora i prezzi dei singoli distributori. Ci sono per {paises}.",
    sinFiltro: "Nessun distributore di questa zona corrisponde ai filtri.", favoritas: "Preferiti", favVacio: "Tocca la stella di un distributore per salvarlo qui e vederne il prezzo ogni giorno.",
    guardar: "Aggiungi ai preferiti", guardada: "Togli dai preferiti", compartir: "Condividi", copiado: "Link copiato",
    porDistancia: "Per distanza", porCompensa: "Più conveniente", compensa: "Conviene",
    compensaRes: "Ti conviene {n}: risparmi {e} rispetto al più vicino, viaggio incluso.", sinAhorro: "Il più vicino è anche il più conveniente: andare più lontano non fa risparmiare.",
    mediaZona: "{n} sulla mappa. Prezzo medio: {p}.", verMas: "Mostra altri",
    menosMedia: "{c} in meno al litro rispetto alla media della zona. Con {l} litri risparmi {e}.", masMedia: "{c} in più al litro rispetto alla media della zona. Con {l} litri paghi {e} in più.", igualMedia: "Prezzo in linea con la media della zona.",
    abierta: "Aperto", cierra: "chiude alle {h}", cerrada: "Chiuso", abre: "apre alle {h}", abreDia: "apre {d} alle {h}", siempreAbierta: "Aperto 24 ore", festivo: "Nei festivi può cambiare.",
    cocheT: "La tua auto", litros: "Litri per rifornimento", consumo: "Consumo (l/100 km)", cocheNota: "Serve a calcolare quanto risparmi e se conviene andare più lontano.",
    descT: "I tuoi sconti", descNota: "Hai la carta o l'app di un marchio? La mappa e gli elenchi mostrano il prezzo che paghi davvero.", descMarca: "Marchio", descCts: "cent/l", anadir: "Aggiungi", quitarDesc: "Togli lo sconto", conDescuento: "con il tuo sconto",
    aspecto: "Aspetto della mappa", claro: "Chiaro", detallado: "Dettagliato", oscuro: "Scuro", colores: "Colori in base ai prezzi", colPais: "Di tutto il paese", colZona: "Dell'area visibile",
    nav: "Apri le indicazioni con", navTodas: "Scegli ogni volta", vecinos: "Mostra anche i paesi vicini", recordar: "Riapri la mappa dove l'ho lasciata",
    privado: "Salvato solo in questo browser.", restablecer: "Ripristina", listo: "Fatto", direcciones: "Indirizzi", verPais: "Mostra tutta la mappa", barato: "Economico", caro: "Caro",
    europaLead: "Tocca un paese per vedere i suoi distributori, o calcola un percorso che ne attraversa più di uno: ti mostriamo dove conviene fermarsi.",
    tablaT: "Prezzo medio di oggi per paese", pais: "Paese",
    pRuta: "Posso cercare distributori lungo un percorso in più paesi?", rRuta: "Sì. In «Sul mio percorso» scrivi partenza e arrivo, anche se sono in paesi diversi. La mappa carica i distributori lungo la strada ({paises}) e li ordina per prezzo o in ordine di percorso.",
    pDesvio: "Conviene fare una deviazione per spendere meno?", rDesvio: "Dipende dai litri e dalla distanza. Con 50 litri, 5 centesimi in meno al litro sono 2,50 €; 10 km all'andata e 10 al ritorno consumano circa 2 € di carburante. Ordina l'elenco per «Più conveniente» e la mappa fa il conto con la tua auto.",
  },
  nl: {
    filtros: "Filters", personalizar: "Aanpassen", abiertas: "Nu open", siempre: "24 uur open", sinAutopista: "Zonder snelweg",
    precioMax: "Maximumprijs", sinLimite: "Geen limiet", marcas: "Merken", buscarMarca: "Merk zoeken", quitarFiltros: "Filters wissen", ver: "{n} tonen",
    sinPais: "Voor dit gebied hebben we nog geen prijzen per tankstation. Wel voor {paises}.",
    sinFiltro: "Geen enkel tankstation in dit gebied voldoet aan je filters.", favoritas: "Favorieten", favVacio: "Tik bij een tankstation op de ster om het hier te bewaren en elke dag de prijs te zien.",
    guardar: "Bewaren als favoriet", guardada: "Verwijderen uit favorieten", compartir: "Delen", copiado: "Link gekopieerd",
    porDistancia: "Op afstand", porCompensa: "Wat loont", compensa: "Loont",
    compensaRes: "{n} loont: je bespaart {e} vergeleken met het dichtstbijzijnde, inclusief de rit.", sinAhorro: "Het dichtstbijzijnde tankstation loont het meest: verder rijden levert niets op.",
    mediaZona: "{n} op de kaart. Gemiddelde prijs: {p}.", verMas: "Meer tonen",
    menosMedia: "{c} per liter onder het gemiddelde in de buurt. Bij {l} liter bespaar je {e}.", masMedia: "{c} per liter boven het gemiddelde in de buurt. Bij {l} liter betaal je {e} meer.", igualMedia: "De prijs is gelijk aan het gemiddelde in de buurt.",
    abierta: "Open", cierra: "sluit om {h}", cerrada: "Gesloten", abre: "opent om {h}", abreDia: "opent {d} om {h}", siempreAbierta: "24 uur open", festivo: "Op feestdagen kan dit afwijken.",
    cocheT: "Je auto", litros: "Liters per tankbeurt", consumo: "Verbruik (l/100 km)", cocheNota: "Hiermee berekenen we hoeveel je bespaart en of omrijden loont.",
    descT: "Je kortingen", descNota: "Heb je een pas of app van een merk? Dan tonen de kaart en de lijsten de prijs die jij echt betaalt.", descMarca: "Merk", descCts: "ct/l", anadir: "Toevoegen", quitarDesc: "Korting verwijderen", conDescuento: "met jouw korting",
    aspecto: "Kaartstijl", claro: "Licht", detallado: "Gedetailleerd", oscuro: "Donker", colores: "Kleuren op basis van de prijzen", colPais: "In het hele land", colZona: "In beeld",
    nav: "Route openen met", navTodas: "Elke keer kiezen", vecinos: "Ook buurlanden tonen", recordar: "Kaart openen waar ik was gebleven",
    privado: "Wordt alleen in deze browser bewaard.", restablecer: "Herstellen", listo: "Klaar", direcciones: "Adressen", verPais: "Hele kaart tonen", barato: "Goedkoop", caro: "Duur",
    europaLead: "Tik op een land om de tankstations te zien, of plan een route door meerdere landen: wij laten zien waar je het voordeligst stopt.",
    tablaT: "Gemiddelde prijs vandaag per land", pais: "Land",
    pRuta: "Kan ik tankstations zoeken op een route door meerdere landen?", rRuta: "Ja. Vul bij ‘Op mijn route’ het vertrekpunt en de bestemming in, ook als die in verschillende landen liggen. De kaart laadt de tankstations onderweg ({paises}) en sorteert ze op prijs of in rijvolgorde.",
    pDesvio: "Loont omrijden om goedkoper te tanken?", rDesvio: "Dat hangt af van het aantal liters en de afstand. Bij 50 liter levert 5 cent minder per liter € 2,50 op; 10 km heen en 10 km terug kost ongeveer € 2 aan brandstof. Sorteer de lijst op ‘Wat loont’ en de kaart rekent het uit met jouw auto.",
  },
  pt: {
    filtros: "Filtros", personalizar: "Personalizar", abiertas: "Abertos agora", siempre: "Abertos 24 horas", sinAutopista: "Sem autoestradas",
    precioMax: "Preço máximo", sinLimite: "Sem limite", marcas: "Marcas", buscarMarca: "Procurar marca", quitarFiltros: "Limpar filtros", ver: "Ver {n}",
    sinPais: "Ainda não temos preços por posto nesta zona. Existem para {paises}.",
    sinFiltro: "Nenhum posto desta zona corresponde aos filtros.", favoritas: "Favoritos", favVacio: "Toque na estrela de um posto para o guardar aqui e ver o preço todos os dias.",
    guardar: "Guardar nos favoritos", guardada: "Retirar dos favoritos", compartir: "Partilhar", copiado: "Ligação copiada",
    porDistancia: "Por distância", porCompensa: "O que compensa", compensa: "Compensa",
    compensaRes: "Compensa ir a {n}: poupa {e} face ao mais próximo, viagem incluída.", sinAhorro: "O mais próximo é o que mais compensa: ir mais longe não traz poupança.",
    mediaZona: "{n} no mapa. Preço médio: {p}.", verMas: "Ver mais",
    menosMedia: "{c} a menos por litro do que a média das redondezas. Em {l} litros poupa {e}.", masMedia: "{c} a mais por litro do que a média das redondezas. Em {l} litros paga mais {e}.", igualMedia: "Preço igual à média das redondezas.",
    abierta: "Aberto", cierra: "fecha às {h}", cerrada: "Fechado", abre: "abre às {h}", abreDia: "abre {d} às {h}", siempreAbierta: "Aberto 24 horas", festivo: "Pode mudar nos feriados.",
    cocheT: "O seu carro", litros: "Litros por abastecimento", consumo: "Consumo (l/100 km)", cocheNota: "Serve para calcular quanto poupa e se vale a pena ir mais longe.",
    descT: "Os seus descontos", descNota: "Tem cartão ou aplicação de uma marca? O mapa e as listas passam a mostrar o preço que paga de facto.", descMarca: "Marca", descCts: "cênt./l", anadir: "Adicionar", quitarDesc: "Retirar desconto", conDescuento: "com o seu desconto",
    aspecto: "Aspeto do mapa", claro: "Claro", detallado: "Detalhado", oscuro: "Escuro", colores: "Cores segundo os preços", colPais: "De todo o país", colZona: "Da zona visível",
    nav: "Abrir o percurso com", navTodas: "Escolher de cada vez", vecinos: "Mostrar também os países vizinhos", recordar: "Abrir o mapa onde o deixei",
    privado: "Fica guardado apenas neste navegador.", restablecer: "Repor", listo: "Concluído", direcciones: "Moradas", verPais: "Ver o mapa inteiro", barato: "Barato", caro: "Caro",
    europaLead: "Toque num país para ver os seus postos ou calcule um percurso que atravesse vários: mostramos-lhe onde compensa parar.",
    tablaT: "Preço médio de hoje por país", pais: "País",
    pRuta: "Posso procurar postos num percurso por vários países?", rRuta: "Sim. Em «No meu percurso», escreva a partida e o destino, mesmo que fiquem em países diferentes. O mapa carrega os postos que ficam no caminho ({paises}) e ordena-os por preço ou por ordem de passagem.",
    pDesvio: "Compensa fazer um desvio para abastecer mais barato?", rDesvio: "Depende dos litros e da distância. Com 50 litros, 5 cêntimos a menos por litro são 2,50 €; 10 km para lá e 10 para cá gastam cerca de 2 € de combustível. Ordene a lista por «O que compensa» e o mapa faz as contas com o seu carro.",
  },
  sv: {
    filtros: "Filter", personalizar: "Anpassa", abiertas: "Öppet nu", siempre: "Öppet dygnet runt", sinAutopista: "Utan motorväg",
    precioMax: "Högsta pris", sinLimite: "Ingen gräns", marcas: "Kedjor", buscarMarca: "Sök kedja", quitarFiltros: "Rensa filter", ver: "Visa {n}",
    sinPais: "Vi har ännu inga priser per mack i det här området. De finns för {paises}.",
    sinFiltro: "Ingen mack i området matchar dina filter.", favoritas: "Favoriter", favVacio: "Tryck på stjärnan vid en mack för att spara den här och se priset varje dag.",
    guardar: "Spara som favorit", guardada: "Ta bort från favoriter", compartir: "Dela", copiado: "Länken är kopierad",
    porDistancia: "Efter avstånd", porCompensa: "Mest lönsamt", compensa: "Lönar sig",
    compensaRes: "{n} lönar sig: du sparar {e} jämfört med den närmaste, resan inräknad.", sinAhorro: "Den närmaste macken lönar sig bäst: du tjänar inget på att köra längre.",
    mediaZona: "{n} på kartan. Snittpris: {p}.", verMas: "Visa fler",
    menosMedia: "{c} mindre per liter än snittet i närheten. På {l} liter sparar du {e}.", masMedia: "{c} mer per liter än snittet i närheten. På {l} liter betalar du {e} mer.", igualMedia: "Priset är detsamma som snittet i närheten.",
    abierta: "Öppet", cierra: "stänger {h}", cerrada: "Stängt", abre: "öppnar {h}", abreDia: "öppnar {d} {h}", siempreAbierta: "Öppet dygnet runt", festivo: "Kan avvika på helgdagar.",
    cocheT: "Din bil", litros: "Liter per tankning", consumo: "Förbrukning (l/100 km)", cocheNota: "Används för att räkna ut hur mycket du sparar och om det lönar sig att köra längre.",
    descT: "Dina rabatter", descNota: "Har du kort eller app hos en kedja? Då visar kartan och listorna priset du faktiskt betalar.", descMarca: "Kedja", descCts: "cent/l", anadir: "Lägg till", quitarDesc: "Ta bort rabatten", conDescuento: "med din rabatt",
    aspecto: "Kartans utseende", claro: "Ljus", detallado: "Detaljerad", oscuro: "Mörk", colores: "Färger efter priserna", colPais: "I hela landet", colZona: "I kartbilden",
    nav: "Öppna vägbeskrivning med", navTodas: "Välj varje gång", vecinos: "Visa även grannländer", recordar: "Öppna kartan där jag var senast",
    privado: "Sparas bara i den här webbläsaren.", restablecer: "Återställ", listo: "Klar", direcciones: "Adresser", verPais: "Visa hela kartan", barato: "Billigt", caro: "Dyrt",
    europaLead: "Tryck på ett land för att se mackarna där, eller planera en rutt genom flera länder: vi visar var det lönar sig att stanna.",
    tablaT: "Dagens snittpris per land", pais: "Land",
    pRuta: "Kan jag söka mackar längs en rutt genom flera länder?", rRuta: "Ja. Skriv start och mål under ”Längs min rutt”, även om de ligger i olika länder. Kartan hämtar mackarna längs vägen ({paises}) och sorterar dem efter pris eller i körordning.",
    pDesvio: "Lönar det sig att ta en omväg för att tanka billigare?", rDesvio: "Det beror på antalet liter och avståndet. Vid 50 liter ger 5 cent mindre per liter 2,50 euro; 1 mil dit och 1 mil tillbaka drar bränsle för ungefär 2 euro. Sortera listan efter ”Mest lönsamt” så räknar kartan med din bil.",
  },
  da: {
    filtros: "Filtre", personalizar: "Tilpas", abiertas: "Åbent nu", siempre: "Døgnåbent", sinAutopista: "Uden motorvej",
    precioMax: "Højeste pris", sinLimite: "Ingen grænse", marcas: "Kæder", buscarMarca: "Søg kæde", quitarFiltros: "Ryd filtre", ver: "Vis {n}",
    sinPais: "Vi har endnu ikke priser for de enkelte tankstationer i dette område. De findes for {paises}.",
    sinFiltro: "Ingen tankstation i området passer til dine filtre.", favoritas: "Favoritter", favVacio: "Tryk på stjernen ved en tankstation for at gemme den her og se prisen hver dag.",
    guardar: "Gem som favorit", guardada: "Fjern fra favoritter", compartir: "Del", copiado: "Linket er kopieret",
    porDistancia: "Efter afstand", porCompensa: "Bedst betalt", compensa: "Kan betale sig",
    compensaRes: "{n} kan betale sig: du sparer {e} i forhold til den nærmeste, turen medregnet.", sinAhorro: "Den nærmeste kan bedst betale sig: du sparer ikke noget ved at køre længere.",
    mediaZona: "{n} på kortet. Gennemsnitspris: {p}.", verMas: "Vis flere",
    menosMedia: "{c} mindre pr. liter end gennemsnittet i nærheden. På {l} liter sparer du {e}.", masMedia: "{c} mere pr. liter end gennemsnittet i nærheden. På {l} liter betaler du {e} mere.", igualMedia: "Prisen svarer til gennemsnittet i nærheden.",
    abierta: "Åben", cierra: "lukker kl. {h}", cerrada: "Lukket", abre: "åbner kl. {h}", abreDia: "åbner {d} kl. {h}", siempreAbierta: "Døgnåbent", festivo: "Kan afvige på helligdage.",
    cocheT: "Din bil", litros: "Liter pr. tankning", consumo: "Forbrug (l/100 km)", cocheNota: "Bruges til at beregne, hvor meget du sparer, og om det kan betale sig at køre længere.",
    descT: "Dine rabatter", descNota: "Har du kort eller app hos en kæde? Så viser kortet og listerne den pris, du faktisk betaler.", descMarca: "Kæde", descCts: "cent/l", anadir: "Tilføj", quitarDesc: "Fjern rabatten", conDescuento: "med din rabat",
    aspecto: "Kortets udseende", claro: "Lyst", detallado: "Detaljeret", oscuro: "Mørkt", colores: "Farver efter priserne", colPais: "I hele landet", colZona: "I udsnittet",
    nav: "Åbn rutevejledning med", navTodas: "Vælg hver gang", vecinos: "Vis også nabolande", recordar: "Åbn kortet, hvor jeg slap",
    privado: "Gemmes kun i denne browser.", restablecer: "Nulstil", listo: "Færdig", direcciones: "Adresser", verPais: "Vis hele kortet", barato: "Billigt", caro: "Dyrt",
    europaLead: "Tryk på et land for at se tankstationerne, eller planlæg en rute gennem flere lande: vi viser, hvor det kan betale sig at stoppe.",
    tablaT: "Dagens gennemsnitspris pr. land", pais: "Land",
    pRuta: "Kan jeg søge tankstationer på en rute gennem flere lande?", rRuta: "Ja. Skriv start og destination under »På min rute«, også selvom de ligger i forskellige lande. Kortet henter tankstationerne undervejs ({paises}) og sorterer dem efter pris eller i kørselsrækkefølge.",
    pDesvio: "Kan det betale sig at køre en omvej for at tanke billigere?", rDesvio: "Det afhænger af antal liter og afstanden. Ved 50 liter giver 5 cent mindre pr. liter 2,50 euro; 10 km ud og 10 km hjem koster omkring 2 euro i brændstof. Sortér listen efter »Bedst betalt«, så regner kortet med din bil.",
  },
  no: {
    filtros: "Filtre", personalizar: "Tilpass", abiertas: "Åpent nå", siempre: "Døgnåpent", sinAutopista: "Uten motorvei",
    precioMax: "Høyeste pris", sinLimite: "Ingen grense", marcas: "Kjeder", buscarMarca: "Søk etter kjede", quitarFiltros: "Fjern filtre", ver: "Vis {n}",
    sinPais: "Vi har ennå ikke priser per bensinstasjon i dette området. De finnes for {paises}.",
    sinFiltro: "Ingen bensinstasjon i området passer til filtrene dine.", favoritas: "Favoritter", favVacio: "Trykk på stjernen ved en bensinstasjon for å lagre den her og se prisen hver dag.",
    guardar: "Lagre som favoritt", guardada: "Fjern fra favoritter", compartir: "Del", copiado: "Lenken er kopiert",
    porDistancia: "Etter avstand", porCompensa: "Mest lønnsomt", compensa: "Lønner seg",
    compensaRes: "{n} lønner seg: du sparer {e} sammenlignet med den nærmeste, turen medregnet.", sinAhorro: "Den nærmeste lønner seg mest: du tjener ingenting på å kjøre lenger.",
    mediaZona: "{n} på kartet. Snittpris: {p}.", verMas: "Vis flere",
    menosMedia: "{c} mindre per liter enn snittet i nærheten. På {l} liter sparer du {e}.", masMedia: "{c} mer per liter enn snittet i nærheten. På {l} liter betaler du {e} mer.", igualMedia: "Prisen er lik snittet i nærheten.",
    abierta: "Åpen", cierra: "stenger kl. {h}", cerrada: "Stengt", abre: "åpner kl. {h}", abreDia: "åpner {d} kl. {h}", siempreAbierta: "Døgnåpent", festivo: "Kan avvike på helligdager.",
    cocheT: "Bilen din", litros: "Liter per fylling", consumo: "Forbruk (l/100 km)", cocheNota: "Brukes til å regne ut hvor mye du sparer, og om det lønner seg å kjøre lenger.",
    descT: "Rabattene dine", descNota: "Har du kort eller app hos en kjede? Da viser kartet og listene prisen du faktisk betaler.", descMarca: "Kjede", descCts: "cent/l", anadir: "Legg til", quitarDesc: "Fjern rabatten", conDescuento: "med rabatten din",
    aspecto: "Kartets utseende", claro: "Lyst", detallado: "Detaljert", oscuro: "Mørkt", colores: "Farger etter prisene", colPais: "I hele landet", colZona: "I utsnittet",
    nav: "Åpne veibeskrivelse med", navTodas: "Velg hver gang", vecinos: "Vis også naboland", recordar: "Åpne kartet der jeg slapp",
    privado: "Lagres bare i denne nettleseren.", restablecer: "Tilbakestill", listo: "Ferdig", direcciones: "Adresser", verPais: "Vis hele kartet", barato: "Billig", caro: "Dyrt",
    europaLead: "Trykk på et land for å se bensinstasjonene, eller planlegg en rute gjennom flere land: vi viser hvor det lønner seg å stoppe.",
    tablaT: "Dagens snittpris per land", pais: "Land",
    pRuta: "Kan jeg søke etter bensinstasjoner på en rute gjennom flere land?", rRuta: "Ja. Skriv inn start og mål under «På ruten min», også når de ligger i forskjellige land. Kartet henter bensinstasjonene langs veien ({paises}) og sorterer dem etter pris eller i kjørerekkefølge.",
    pDesvio: "Lønner det seg å ta en omvei for å fylle billigere?", rDesvio: "Det kommer an på antall liter og avstanden. Med 50 liter gir 5 cent mindre per liter 2,50 euro; 10 km hver vei bruker drivstoff for rundt 2 euro. Sorter listen etter «Mest lønnsomt», så regner kartet med bilen din.",
  },
  fi: {
    filtros: "Suodattimet", personalizar: "Mukauta", abiertas: "Avoinna nyt", siempre: "Avoinna 24 h", sinAutopista: "Ei moottoriteitä",
    precioMax: "Enimmäishinta", sinLimite: "Ei rajaa", marcas: "Ketjut", buscarMarca: "Hae ketjua", quitarFiltros: "Poista suodattimet", ver: "Näytä {n}",
    sinPais: "Tältä alueelta ei ole vielä huoltoasemakohtaisia hintoja. Ne löytyvät näistä maista: {paises}.",
    sinFiltro: "Yksikään alueen huoltoasema ei vastaa suodattimia.", favoritas: "Suosikit", favVacio: "Napauta huoltoaseman tähteä, niin se tallentuu tänne ja näet sen hinnan joka päivä.",
    guardar: "Tallenna suosikiksi", guardada: "Poista suosikeista", compartir: "Jaa", copiado: "Linkki kopioitu",
    porDistancia: "Etäisyyden mukaan", porCompensa: "Kannattavin", compensa: "Kannattaa",
    compensaRes: "{n} kannattaa: säästät {e} lähimpään verrattuna, matka mukaan lukien.", sinAhorro: "Lähin huoltoasema on kannattavin: kauemmas ajamalla ei säästä.",
    mediaZona: "{n} kartalla. Keskihinta: {p}.", verMas: "Näytä lisää",
    menosMedia: "{c} litralta halvempi kuin lähialueen keskiarvo. Säästät {e}, kun tankkaat {l} litraa.", masMedia: "{c} litralta kalliimpi kuin lähialueen keskiarvo. Maksat {e} enemmän, kun tankkaat {l} litraa.", igualMedia: "Hinta on sama kuin lähialueen keskiarvo.",
    abierta: "Avoinna", cierra: "sulkeutuu klo {h}", cerrada: "Suljettu", abre: "avautuu klo {h}", abreDia: "avautuu {d} klo {h}", siempreAbierta: "Avoinna 24 h", festivo: "Pyhäpäivinä voi poiketa.",
    cocheT: "Autosi", litros: "Litraa tankkausta kohti", consumo: "Kulutus (l/100 km)", cocheNota: "Näillä lasketaan, paljonko säästät ja kannattaako ajaa kauemmas.",
    descT: "Alennuksesi", descNota: "Onko sinulla ketjun kortti tai sovellus? Silloin kartta ja luettelot näyttävät hinnan, jonka todella maksat.", descMarca: "Ketju", descCts: "snt/l", anadir: "Lisää", quitarDesc: "Poista alennus", conDescuento: "alennuksellasi",
    aspecto: "Kartan ulkoasu", claro: "Vaalea", detallado: "Yksityiskohtainen", oscuro: "Tumma", colores: "Värit hintojen mukaan", colPais: "Koko maassa", colZona: "Näkyvällä alueella",
    nav: "Avaa reittiohjeet sovelluksessa", navTodas: "Valitse joka kerta", vecinos: "Näytä myös naapurimaat", recordar: "Avaa kartta siitä, mihin jäin",
    privado: "Tallennetaan vain tähän selaimeen.", restablecer: "Palauta oletukset", listo: "Valmis", direcciones: "Osoitteet", verPais: "Näytä koko kartta", barato: "Halpa", caro: "Kallis",
    europaLead: "Napauta maata nähdäksesi sen huoltoasemat, tai laske reitti usean maan läpi: näytämme, missä kannattaa pysähtyä.",
    tablaT: "Päivän keskihinta maittain", pais: "Maa",
    pRuta: "Voinko hakea huoltoasemia reitiltä, joka kulkee usean maan läpi?", rRuta: "Kyllä. Kirjoita lähtöpaikka ja määränpää reittivälilehdelle, vaikka ne olisivat eri maissa. Kartta lataa matkan varren huoltoasemat ({paises}) ja järjestää ne hinnan tai ajojärjestyksen mukaan.",
    pDesvio: "Kannattaako halvemman tankkauksen takia ajaa kauemmas?", rDesvio: "Se riippuu litroista ja matkasta. 50 litralla 5 sentin ero litralta on 2,50 €; 10 km suuntaansa kuluttaa polttoainetta noin 2 eurolla. Järjestä luettelo kannattavuuden mukaan, niin kartta laskee tuloksen autosi tiedoilla.",
  },
  en: {
    filtros: "Filters", personalizar: "Customise", abiertas: "Open now", siempre: "Open 24 hours", sinAutopista: "Avoid motorways",
    precioMax: "Maximum price", sinLimite: "No limit", marcas: "Brands", buscarMarca: "Search brands", quitarFiltros: "Clear filters", ver: "Show {n}",
    sinPais: "We don't have prices by petrol station for this area yet. They are available for {paises}.",
    sinFiltro: "No petrol station in this area matches your filters.", favoritas: "Favourites", favVacio: "Tap the star on a petrol station to save it here and check its price every day.",
    guardar: "Save to favourites", guardada: "Remove from favourites", compartir: "Share", copiado: "Link copied",
    porDistancia: "By distance", porCompensa: "Best value", compensa: "Worth it",
    compensaRes: "{n} is worth the trip: you save {e} compared with the nearest one, driving included.", sinAhorro: "The nearest one is the best value: driving further saves you nothing.",
    mediaZona: "{n} on the map. Average price: {p}.", verMas: "Show more",
    menosMedia: "{c} per litre below the local average. You save {e} on {l} litres.", masMedia: "{c} per litre above the local average. You pay {e} more on {l} litres.", igualMedia: "Same price as the local average.",
    abierta: "Open", cierra: "closes at {h}", cerrada: "Closed", abre: "opens at {h}", abreDia: "opens {d} at {h}", siempreAbierta: "Open 24 hours", festivo: "May differ on public holidays.",
    cocheT: "Your car", litros: "Litres per fill-up", consumo: "Consumption (l/100 km)", cocheNota: "We use this to work out how much you save and whether a detour is worth it.",
    descT: "Your discounts", descNota: "Got a brand's loyalty card or app? The map and the lists will show the price you actually pay.", descMarca: "Brand", descCts: "cents/l", anadir: "Add", quitarDesc: "Remove discount", conDescuento: "with your discount",
    aspecto: "Map style", claro: "Light", detallado: "Detailed", oscuro: "Dark", colores: "Colours based on prices", colPais: "Across the country", colZona: "In view",
    nav: "Open directions with", navTodas: "Ask every time", vecinos: "Also show neighbouring countries", recordar: "Reopen the map where I left it",
    privado: "Saved in this browser only.", restablecer: "Reset", listo: "Done", direcciones: "Addresses", verPais: "Show the whole map", barato: "Cheap", caro: "Expensive",
    europaLead: "Tap a country to see its petrol stations, or plan a route across several: we'll show you where it pays to stop.",
    tablaT: "Today's average price by country", pais: "Country",
    pRuta: "Can I find petrol stations on a route through several countries?", rRuta: "Yes. Under “On my route”, enter your start and destination, even if they are in different countries. The map loads the petrol stations along the way ({paises}) and sorts them by price or in driving order.",
    pDesvio: "Is it worth a detour to fill up for less?", rDesvio: "It depends on how much you fill up and how far you drive. On 50 litres, 5 cents less per litre saves €2.50; driving 10 km there and 10 km back burns about €2 of fuel. Sort the list by “Best value” and the map does the sums for your car.",
  },
};
