// NUMBERS NOBODY WEARS ANY MORE.
//
// What each club has hanging from its roof, as "number name", lowest first. Two
// players on one number are two banners. A club that isn't here has no list
// yet, or nothing retired, and stops nobody from wearing anything.
//
// The NHL's is Wikipedia's of December 2026, checked against NHL.com for Boston
// and Los Angeles. Kopitar's goes up on 24 February 2027, before any career in
// the game can end. Germany's is eishockey-statistiken.de's of the same month,
// without Krefeld's. The AHL's is Wikipedia's club pages', also of December
// 2026, numbers retired and not only honoured, and so is the OHL's.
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
    COL_AHL: '12 Nelson;17 Tobler;23 Schneekloth;27 Williamson;89 Pankewicz',
    GR: '7 Picard;10 Hoggan;24 Richards',
    HER: '3 Keller;3 Mathers;8 Nykoluk;9 Kullman;9 Tookey;16 Lamoureux;16 Marshall;17 Bourque',
    MB: '12 Keane;21 Roy',
    MIL: '9 Wittliff;14 Berry;14 McNeill;20 Haydar;26 Hrkac;27 Lecours;44 Cavallini;44 Willison',
    PRO: '25 Cave',
    ROC: '6 Armstrong;9 Gage;9 Gamble',
    TEX: '23 Morin'
  },
  OHL: {
    BAR: '10 Hawerchuk;13 Clifford;18 Little',
    ERI: '97 McDavid',
    GUE: '18 Fendley',
    KGN: '29 Clifford',
    KIT: '1 The Fans',
    LDN: '5 Ramage;8 Ciccarelli;9 Sittler;19 Shanahan;22 Marsh;61 Nash;88 Kane;91 Bolland;94 Perry',
    OSH: '2 Orr;9 Andreychuk;9 Tilson;17 O’Reilly;22 Tanti;27 Savard;88 Lindros;91 Tavares',
    OWS: '14 Snyder',
    SAR: '91 Stamkos',
    SUD: '6 Carlyle;8 Schutt;10 Duguay;14 Staal;15 Hunter;17 Foligno',
    WIN: '18 Renaud'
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
