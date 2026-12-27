// NUMBERS NOBODY WEARS ANY MORE.
//
// What each club has hanging from its roof, as "number name", lowest first. Two
// players on one number are two banners. A club that isn't here has nothing
// retired, and stops nobody from wearing anything.
//
// All of it is as of December 2026, with what goes up later that same season
// (Kopitar's in Los Angeles, Gourde's in Victoriaville) already in. The NHL's
// is Wikipedia's, checked against NHL.com for Boston and Los Angeles, and the
// AHL's is Wikipedia's club pages'. The CHL's is those pages with the OHL, WHL
// and QMJHL Arena Guides and the clubs' own news, retired and not only honoured.
// Germany's is eishockey-statistiken.de's, without Krefeld's.
const CLUBS = {
  NHL: {
    ANA: '8 Selanne;9 Kariya;27 Niedermayer',
    BOS: '2 Shore;3 Hitchman;4 Orr;5 Clapper;7 Esposito;8 Neely;9 Bucyk;15 Schmidt;16 Middleton;22 O’Ree;24 O’Reilly;33 Chara;37 Bergeron;77 Bourque',
    BUF: '2 Horton;7 Martin;11 Perreault;14 Robert;16 LaFontaine;18 Gare;30 Miller;39 Hasek',
    CGY: '9 McDonald;12 Iginla;30 Vernon;34 Kiprusoff',
    CAR: '2 Wesley;10 Francis;12 Staal;17 Brind’Amour',
    CHI: '1 Hall;3 Magnuson;3 Pilote;7 Chelios;9 Hull;18 Savard;21 Mikita;35 Esposito;81 Hossa',
    COL: '19 Sakic;21 Forsberg;23 Hejduk;33 Roy;52 Foote;77 Bourque',
    CBJ: '61 Nash',
    DAL: '7 Broten;8 Goldsworthy;9 Modano;19 Masterton;26 Lehtinen;56 Zubov',
    DET: '1 Sawchuk;4 Kelly;5 Lidstrom;7 Lindsay;9 Howe;10 Delvecchio;12 Abel;19 Yzerman;91 Fedorov',
    EDM: '3 Hamilton;4 Lowe;7 Coffey;9 Anderson;11 Messier;17 Kurri;31 Fuhr;99 Gretzky',
    FLA: '1 Luongo;37 Huizenga;93 Torrey',
    LAK: '4 Blake;11 Kopitar;16 Dionne;18 Taylor;20 Robitaille;23 Brown;30 Vachon;99 Gretzky',
    MIN: '1 The Fans;9 Koivu',
    MTL: '1 Plante;2 Harvey;3 Bouchard;4 Béliveau;5 Geoffrion;5 Lapointe;7 Morenz;9 M. Richard;10 Lafleur;12 Cournoyer;12 Moore;16 Lach;16 H. Richard;18 Savard;19 Robinson;23 Gainey;29 Dryden;33 Roy',
    NSH: '35 Rinne',
    NJD: '3 Daneyko;4 Stevens;26 Elias;27 Niedermayer;30 Brodeur',
    NYI: '5 Potvin;9 Gillies;19 Trottier;22 Bossy;23 Nystrom;27 Tonelli;31 Smith;91 Goring',
    NYR: '1 Giacomin;2 Leetch;3 Howell;7 Gilbert;9 Bathgate;9 Graves;11 Hadfield;11 Messier;19 Ratelle;30 Lundqvist;35 Richter',
    OTT: '4 Phillips;8 Finnigan;11 Alfredsson;25 Neil',
    PHI: '1 Parent;2 Howe;4 Ashbee;7 Barber;16 Clarke;88 Lindros',
    PIT: '21 Brière;66 Lemieux;68 Jagr',
    SJS: '12 Marleau;19 Thornton',
    SEA: '32 The Fans',
    STL: '2 MacInnis;3 Gassoff;5 Bob Plager;8 Bar. Plager;11 Sutter;16 Hull;24 Federko;44 Pronger',
    TBL: '4 Lecavalier;26 St. Louis',
    TOR: '1 Bower;1 Broda;4 Day;4 Kelly;5 Barilko;6 Bailey;7 Clancy;7 Horton;9 Conacher;9 Kennedy;10 Apps;10 Armstrong;13 Sundin;14 Keon;17 Clark;21 Salming;27 Mahovlich;27 Sittler;93 Gilmour',
    VAN: '10 Bure;12 Smyl;16 Linden;19 Naslund;22 D. Sedin;33 H. Sedin',
    VGK: '58 Vegas Strong',
    WSH: '5 Langway;7 Labre;11 Gartner;32 Hunter'
  },
  AHL: {
    CHI_AHL: '1 Young;11 Maltais',
    CLE: '1 Bower;9 Glover;15 Callander;27 Michayluk',
    COL_AHL: '12 Nelson;17 Tobler;23 Schneekloth;27 Williamson;89 Pankewicz',
    GR: '7 Picard;10 Hoggan;24 Richards',
    HER: '3 Keller;3 Mathers;8 Nykoluk;9 Kullman;9 Tookey;16 Lamoureux;16 Marshall;17 Bourque',
    HFD: '12 Gernander',
    MB: '12 Keane;21 Roy',
    MIL: '9 Wittliff;14 Berry;14 McNeill;20 Haydar;26 Hrkac;27 Lecours;44 Cavallini;44 Willison',
    PRO: '25 Cave',
    ROC: '6 Armstrong;9 Gage;9 Gamble',
    SD: '20 O’Ree',
    SPR: '2 Shore;23 Murray',
    TEX: '23 Morin',
    TUC: '14 Cunningham'
  },
  OHL: {
    BAR: '10 Hawerchuk;13 Clifford;18 Little',
    ERI: '97 McDavid',
    GUE: '18 Fendley;24 Callahan;32 Brown;44 Bertuzzi;92 O’Neill',
    KGN: '29 Clifford',
    KIT: '1 The Fans',
    LDN: '5 Ramage;8 Ciccarelli;9 Sittler;19 Shanahan;22 Marsh;61 Nash;88 Kane;91 Bolland;94 Perry',
    MIS: '3 Kelly;9 Keon',
    OSH: '2 Orr;9 Andreychuk;9 Tilson;17 O’Reilly;22 Tanti;27 Savard;88 Lindros;91 Tavares',
    OTT: '7 Potvin;7 Wilson;14 Lee;15 Smith;44 Campbell',
    OWS: '14 Snyder',
    SAG: '22 Saad;89 Trocheck',
    SAR: '91 Stamkos',
    SSM: '1 Vanbiesbrouck;4 Hartsburg;5 Foote;7 Carter;10 Francis;19 Thornton;99 Gretzky',
    SUD: '6 Carlyle;8 Schutt;10 Duguay;14 Staal;15 Hunter;17 Foligno',
    WIN: '4 Hall;6 Ellis;9 Bowler;9 Graves;14 Henrique;14 Jovanovski;14 Ott;15 Godden;18 Renaud;23 Miller'
  },
  WHL: {
    BDN: '4 McCrimmon',
    CGY: '20 Moran',
    EVT: '2 Love',
    KAM: '4 Hawgood;8 Recchi;20 Evason;26 Evtushevski;28 Niedermayer;30 Dubnyk;44 Brown',
    MED: '8 McDonald;9 Lysiak',
    MJW: '9 Fleury;24 Buchberger;25 Keane;28 Smyth',
    POR: '15 Yaremchuk;21 Neely',
    PRA: '4 Manson;9 Modano;16 Hodgson',
    REG: '1 Staniowski;7 Eberle;8 Hornung;9 Gillies;12 Wickenheiser;14 Sobchuk;15 Callander;16 Derkatch;16 Sillinger;17 Hicke',
    SAS: '7 Ashton;7 Pinder;10 Skrudland;12 Bourne;15 Federko;22 Clark',
    SCB: '8 Kresse;9 Kruger;11 Ruff;22 Mantyka',
    SEA: '10 Goodall;12 Marleau',
    SPO: '9 Johnson;14 Whitney',
    TCA: '8 Sakic;14 Barnes;14 Klassen;33 Kolzig',
    VAN: '3 Quinn;9 Howe'
  },
  QMJHL: {
    BAC: '18 Fortunus;26 Lehoux',
    BAT: '1 Luongo;10 C. Lapointe;17 Bossy;19 Carnes;21 Damphousse;22 M. Lapointe;28 Beauregard;30 Odjick;37 Bergeron;66 Lemieux',
    CBE: '7 Culligan;29 Fleury',
    CHA: '9 M. Richard;22 Bureau',
    CHI: '5 Delorme;6 Richard;9 Tremblay;14 Côté;15 Desharnais;16 Léveillé;18 Locas;20 Fortier;21 Carbonneau;23 Gosselin;29 Potvin;33 Denis;35 Fichaud;96 Bouchard',
    DRU: '7 Couturier;12 Chartrand;14 Brière;14 Laperrière;18 Duchesne;21 Gauthier;22 Latendresse;25 Corbet;61 Brassard',
    GAT: '10 Poulin;15 Robitaille;16 Lang;20 Gélinas;24 White;25 Talbot;28 Giroux;32 Saumier;33 Théodore;55 Rosa;77 Rouleau',
    HAL: '18 Tanguay;22 MacKinnon;25 Shelley;47 Giguère',
    MON: '29 Crawford',
    QUE: '4 Lafleur;7 É. Chouinard;7 G. Chouinard;10 Cloutier;12 Gagné;12 Savard;18 Marchessault;22 Radulov;44 Vlasic',
    RIM: '4 Lecavalier;9 Beaulieu;12 Sirois;28 Ouellet;39 Richards',
    ROU: '9 Ribeiro;44 Tremblay',
    SHA: '1 Gosselin;7 Brière;9 Momesso;14 Plouffe;16 Dupuis;17 Lefebvre;18 Giguère;19 Robidas;21 M.-A. Bergeron;26 D. Bergeron;27 Lebeau;33 Lalime;41 Burrows',
    SHE: '25 Dandenault;35 Thibault',
    VDO: '1 Luongo;22 Bégin;22 Gamache;25 Roy;96 Dumont',
    VIC: '4 Groulx;10 Lombardi;16 Racine;23 Gourde;29 Fiset;32 Garon;42 Stock;77 Savage;91 Daigle;97 Mallette'
  },
  DEL: {
    AUG: '5 Ambros;7 Moeser;13 Tölzer',
    MAN: '2 Lorenz;3 Kreis;10 Sepp;12 Guttowski;15 Kuhl;17 Kink;20 Corbet;25 Richer;47 Ullmann;55 Hecht;57 Arendt',
    RBM: '10 Hede;13 Wolf;24 Jüttner;29 Vollmer',
    BER: '7 Hördler;11 Felski;14 Ustorf;19 Beaufait;20 Pederson;24 Rankel;26 Busch;27 Walker;72 Zepp',
    FRA: '2 Bresagk;11 Lebeau;27 Erhardt;28 Young;34 Gordon',
    ING: '18 Ast;29 Waite;38 Ficenec;96 Goodall',
    ISE: '5 Schauhoff;21 Brüggemann;25 Fous;78 York',
    KOL: '1 Heiss;4 Kießling;6 Mayr;8 Philipp;11 Sikora;12 Lüdemann;14 Langemann',
    NUR: '4 M. Müller;7 Geddes;12 Jiranek;17 Reimer;28 Reinprecht',
    SWW: '17 Maly;20 Hacker;21 Altmann;22 Fritz;24 Deiter;25 Schreiber;27 Hoppe;28 Martin;30 Hipp;31 Renz;81 MacKay;98 Bullard',
    STR: '4 Wabnegger;11 Kirton;14 Lupzig;24 Elfring;41 Trew',
    WOL: '9 Likens;10 Haskins;14 Milley;17 Furchner;21 Höhenleitner;31 Zurek'
  }
};

// Retired by the whole league.
const EVERYWHERE = { NHL: '99 Gretzky', QMJHL: '4 Lafleur;87 Crosby', DEL: '80 Robert Müller' };

const read = (list) => (list || '').split(';').filter(Boolean).map(x => {
  const at = x.indexOf(' ');
  return { number: Number(x.slice(0, at)), name: x.slice(at + 1) };
});

/** The banners a club has up: [{ number, name }]. */
export const bannersOf = (teamId, league) => read(CLUBS[league]?.[teamId]);

/** Whose number it was, if nobody can wear it for this club. Otherwise null. */
export const retiredFor = (number, teamId, league) => [...bannersOf(teamId, league), ...read(EVERYWHERE[league])]
  .find(b => b.number === Number(number))?.name || null;
