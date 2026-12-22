// WHAT PLAYERS ARE CALLED.
//
// One set of lists for every player the game makes up: dressing rooms, the
// draft class, the draft board and the coach's roster. Before this the lists
// were so short (fifteen Canadian surnames for a room of twenty) that a team
// could have three men with the same one.
//
// Ordinary names from each country, leaving out surnames a hockey fan would
// know from the NHL. No accents, the way the leagues print them.
//
// ONLY ADD TO THE END OF A LIST. The simulated world will save a name as its
// place in these lists, so moving one would rename people in saved careers.
// QUE is French Canada: its men are Canadian (nat CAN).

const w = (s) => s.trim().split(/\s+/);

export const NAMES = {
  CAN: {
    first: w(`Tyler Brayden Mitch Connor Logan Dylan Carter Hunter Nolan Owen Reid Jayden Mason Riley Keegan Nathan Hudson
      Beckett Cole Tanner Ethan Liam Noah Lucas Evan Aiden Ben Caleb Cody Colby Cooper Curtis Dawson Declan
      Derek Devin Dustin Eric Ewan Fraser Garrett Graham Grady Grayson Haydn Ian Jace Jared Jesse Joel Josh
      Justin Kade Kaden Kieran Kyle Landon Layne Levi Luke Marcus Matt Max Myles Nate Nick Parker Peyton Rhys
      Rory Ryder Ryland Scott Sean Seth Spencer Stephen Taylor Teague Theo Travis Tristan Ty Wade Wes Wyatt Zach
      Zane Austin Bryce Damon Darcy Duncan Emmett Gavin Holden Jaxon Kellan Lane Malcolm Neil Orin Quentin Rowan
      Tate Will`),
    last: w(`Prescott Vandermeer Whitfield Ironside Hargreaves Kinsella Hollingsworth Bellamy Prentice Caldwell Harrow
      Mathieson Brightwell Shanley Abernethy Ackland Aldridge Ambrose Applegate Arkell Atherton Bainbridge
      Balfour Bannerman Barlow Batten Beckwith Birchall Blakely Bonner Bowden Bracken Braithwaite Broadfoot
      Bromley Buchan Burgess Burnside Calloway Carmody Carruthers Chadwick Chalmers Cheswick Coburn Colborne
      Cotter Cranston Crawshaw Creighton Crosbie Cutler Dalgleish Darby Deacon Denholm Dunstan Easton Eckhart
      Elgin Enright Falconer Farrow Fenton Ferrier Finlayson Fitch Forsythe Fulford Galbraith Garrick Gladstone
      Goodfellow Gowan Grantham Haliburton Halstead Harkness Hartley Haviland Heatherington Hewson Hollister
      Hornby Huxley Inglis Innes Jardine Jessop Keating Kelso Kemp Kilgour Kirkland Kitchen Lachlan Laidlaw
      Lambton Langford Leckie Lockhart Lomax Lorimer Macaulay Maitland Marlowe Marsden McBain McCready McEwan
      McGarry McIvor McKellar McNab McPhail McQuaid Melville Merrick Milburn Moncrieff Mowat Munroe Nairn Napier
      Newcombe Norwood Oakley Ogilvie Osborne Paisley Pascoe Pickering Plett Purdy Quigley Radford Renfrew
      Ridgeway Rutledge Sawchyn Selkirk Semchuk Shewchuk Southam Stanhope Stobbs Strickland Sutcliffe Swanwick
      Tennant Thackeray Thornbury Tisdale Tolmie Underhill Urquhart Wardlaw Warkentin Weatherby Wedderburn
      Whelan Wiebe Winslow Wolfenden Woodcock Yarrow Yaremko Hnatiuk Kostiuk Hildebrandt Klippenstein Loewen
      Petryk Romaniuk Zelinski`)
  },
  QUE: {
    first: w(`Emile Felix Alexis Antoine Benjamin Cedric Charles Christophe Damien Edouard Elliot Etienne Fabien Francis
      Gabriel Guillaume Hugo Jacob Jeremie Jerome Justin Laurent Leo Loic Louis Lucas Marc Mathieu Mathis
      Maxence Maxime Mikael Nathan Nicolas Olivier Pascal Philippe Pierre Rafael Raphael Remi Renaud Samuel
      Sebastien Simon Thierry Thomas Tristan Ulysse Victor Vincent William Xavier Yannick Zachary Anthony
      Dominic Julien Marc-Andre Jean-Philippe Louis-Charles Pier-Luc`),
    last: w(`Larochelle Bellefeuille Dufresne Doucette Lachance Theriault Castonguay Ouimet Maheux Vautour Delorme Pigeon
      Allaire Arcand Asselin Audet Beaudry Beaulac Belisle Bernatchez Bessette Bilodeau Blanchette Boisclair
      Boivin Bouffard Boulanger Bourassa Bourget Cayer Champagne Charbonneau Charlebois Charron Chartrand
      Coderre Courchesne Cusson Daoust Demers Deschamps Desmarais Drolet Dubuc Duchesne Dugas Dupras Durocher
      Falardeau Filiatrault Fiset Forget Frechette Gadbois Gariepy Gelinas Germain Gingras Godin Grandbois
      Gravel Grenier Guilbault Hamelin Hebert Houde Jolicoeur Joncas Labelle Labonte Lacasse Lacoste Laframboise
      Laliberte Lamontagne Larouche Latulippe Laurin Lebrun Leduc Lemay Lesage Letourneau Lussier Magnan
      Malenfant Marcotte Marcoux Massicotte Menard Meunier Mongrain Nantel Normandin Pelchat Piche Plamondon
      Plourde Provencher Quesnel Racicot Rancourt Riendeau Rivest Sabourin Senecal Sicotte Simard Thibodeau
      Tousignant Vadeboncoeur Vaillancourt Verreault Villeneuve Viau`)
  },
  USA: {
    first: w(`Jack Matthew Cole Trevor Brady Quinn Chase Blake Shane Tanner Griffin Colton Parker Easton Brock Hunter Grant
      Spencer Wyatt Drew Gavin Aaron Adam Alex Andrew Anthony Asher Bennett Brendan Brennan Brett Brody Bryan
      Cam Casey Charlie Chris Christian Clay Collin Conor Danny Dominic Eli Elliott Finn Frankie Gage Gus
      Harrison Henry Isaac Jackson Jake James Jason Jay Jeremy Jimmy Joey John Jonah Jordan Kevin Landon Leo
      Lucas Mack Mark Michael Mick Miles Nathan Nick Oliver Patrick Paul Pete Reese Robbie Ross Ryan Sam Sawyer
      Steven Teddy Thomas Tim Tommy Troy Tucker Tyler Vince Walker Will Xander Zach`),
    last: w(`Whitaker Brennan Sheffield Mahoney Donnelly Haskell Pemberton Hollis Vaughn Kozlow Ashcroft Brenneman Caldecott
      Dunmore Hollins Kearney Lindquist Mapes Northrup Rydell Vanderhoof Adair Alcott Amundson Applebaum Archer
      Armbruster Barstow Bascom Beaumont Bergstrom Bianco Birdsall Blaisdell Bostwick Bradshaw Brannigan Breslin
      Brinkman Buckner Burdette Cahill Cantwell Castellano Chamberlin Channing Cleary Colburn Conway Coolidge
      Crandall Culpepper Cunningham Dalton Decker Delaney Dempsey DeSantis Devereaux DiMarco Dunleavy Eastman
      Ellsworth Engstrom Erlandson Fairchild Feeney Finnegan Flanagan Fogarty Galloway Garrity Gentile Gilbride
      Gilmartin Goodrich Grady Gustafson Hadley Halvorson Harlow Haverford Hawthorne Heffernan Hennessy Hobart
      Holcomb Hopkins Hurley Ingersoll Jablonski Jurgens Kaminski Keegan Kendrick Kimball Kirkpatrick Knudsen
      Koslowski Kowalski Kruse Lancaster Langley Leary Lowell Lundeen Mackey Magnuson Malloy Marchetti McAuliffe
      McDermott McElroy McGinty McHale McNulty Meacham Merriman Mulligan Norgaard Nowicki Odell Olmstead Peabody
      Pellegrino Pettibone Pickett Pruitt Radcliffe Rafferty Reardon Remington Ricci Rockwell Rosetti Sadowski
      Santangelo Schroeder Seaver Shaughnessy Sheridan Skoglund Slattery Sorenson Stanton Stockwell Sundquist
      Swenson Szymanski Tarrant Tierney Tolland Tuttle Underwood Vandenberg Vaccaro Wadsworth Wainwright Walden
      Waverly Weatherford Westbrook Whitcomb Wickham Winthrop Yost Zielinski`)
  },
  SWE: {
    first: w(`Erik Viktor Oskar Elias Rasmus Lucas Jonas Anton Filip Hampus Axel Pontus Jonatan Emil Hugo Isak Albin Adrian
      Alexander Alvin Anders Andreas Arvid August Calle Carl Christoffer Daniel David Edvin Felix Fredrik Gustav
      Hannes Henrik Herman Jakob Jesper Joakim Johan John Kalle Karl Kevin Leo Linus Loke Love Ludvig Malte
      Marcus Martin Mattias Max Melker Melvin Mikael Milton Nils Noel Olle Oliver Otto Robin Samuel Sebastian
      Simon Theodor Tim Tobias Vidar Viggo Vilgot Wilmer`),
    last: w(`Lindroos Bergqvist Ahlberg Nystrom Wallin Fogelberg Agren Ekroth Falk Grahn Jernberg Kallstrom Moberg Norling
      Sandell Wahlgren Almgren Almqvist Beckman Bergenholtz Berglind Bjorck Bjorkman Blomberg Blomqvist Bolander
      Borgstrom Cederberg Cederholm Dahlgren Dalman Edberg Edlund Ekberg Eklof Ekstrand Engberg Engdahl Engqvist
      Enstrand Fagerlund Fahlgren Fjellstrom Forsell Forslund Fransson Fredholm Friberg Frisk Gidlund Granat
      Granstrom Gronberg Gronlund Hagberg Hallberg Hallgren Hammarberg Hammarstrom Hedin Hellgren Hellstrom
      Holmgren Hultgren Hultman Isaksson Kihlberg Kvist Landgren Lagerqvist Levin Lindblad Lindeberg Lindgard
      Lindstrand Ljungberg Ljunggren Lofgren Lofqvist Lonnberg Lundberg Lundblad Lundin Malmberg Malmgren
      Mattsson Melin Molander Mossberg Nordahl Nordgren Nordin Norrman Oberg Odelberg Ohman Palmgren Palmqvist
      Rehnberg Rosenlund Rydberg Ryden Sahlberg Sandgren Selin Sjoberg Sjodin Sjogren Sjolund Sjostrand Skoglund
      Soderlund Soderqvist Stenmark Strandberg Svensson Thornberg Ullberg Wallgren Wernersson Westberg
      Westerlund Westin Wiklund Winberg Ytterberg Akerlund Astrom Oqvist`)
  },
  FIN: {
    first: w(`Mikko Juuso Aleksi Eetu Kaapo Joonas Lauri Niko Topi Urho Teemu Joel Patrik Veeti Onni Aapo Aaro Antti Arttu
      Atte Eeli Eemeli Eero Elias Elmeri Emil Henri Henrik Iiro Ilari Jaakko Jami Jani Janne Jere Jesse Joni
      Joona Juho Jussi Kalle Karri Kasper Konsta Lassi Leevi Lenni Luka Markus Matias Miika Mikael Miro Miska
      Niilo Niklas Oliver Oskari Otto Olli Paavo Petteri Rasmus Robin Roni Roope Saku Sami Samuel Santeri Santtu
      Severi Tatu Tuomas Valtteri Veikka Verneri Ville Vili Waltteri`),
    last: w(`Hakkarainen Rautio Vuorela Kaartinen Niemela Jarvinen Kivela Lahti Peltola Toivonen Vartiainen Ylonen Aalto
      Ahola Airaksinen Alanko Autio Eerola Eskola Forsman Haapala Haavisto Hakala Halme Halonen Hamalainen
      Hannula Hautala Heikkinen Heino Heinonen Hiltunen Hirvonen Honkanen Huhtala Huttunen Hyvarinen Jaakkola
      Jantunen Jokela Juntunen Jussila Kaikkonen Kallio Kangas Kankaanpaa Karjalainen Karppinen Karvonen
      Kauppinen Keranen Kettunen Kinnunen Kiviniemi Kokkonen Kolehmainen Komulainen Korpela Korhonen Koskela
      Kujala Kukkonen Laakso Lampinen Latvala Lehto Lehtola Leinonen Leppanen Liimatainen Lindroth Luoma Makela
      Makinen Makitalo Malinen Mannila Mattila Miettinen Moilanen Mustonen Myllymaki Nevala Nissinen Nurmi
      Nyholm Ojala Oksanen Paavola Partanen Pekkala Pelkonen Pietila Pohjola Raitanen Rantala Repo Riihimaki
      Rissanen Ruuskanen Saarinen Saastamoinen Salonen Savolainen Seppanen Sihvonen Sillanpaa Soininen Suominen
      Taipale Takala Tamminen Tanskanen Tenhunen Tiainen Tolonen Tuominen Tuomela Uusitalo Vainio Valkonen
      Vanhanen Vesala Viitanen Virta Vuori Ylitalo`)
  },
  RUS: {
    first: w(`Artemi Nikita Pavel Ilya Vadim Kirill Yegor Matvei Semyon Andrei Ivan Dmitri Vasili Maxim Alexander Alexei
      Anatoli Anton Arseni Artur Artyom Bogdan Daniil Danila David Denis Eduard Fyodor Georgi Gleb Grigori Igor
      Innokenti Konstantin Lev Leonid Makar Mark Mikhail Miron Nazar Nikolai Oleg Platon Roman Ruslan Savva
      Sergei Stanislav Stepan Timofei Timur Vitali Vladimir Vladislav Vyacheslav Yakov Yaroslav Yuri Zakhar`),
    last: w(`Vorobyov Seleznyov Gubarev Ryabinin Bragin Zhuravlev Panov Yermolaev Chernyshev Dorokhin Golubev Lebedev
      Panfilov Ryabov Zuev Abramov Agapov Akimov Aksyonov Anikin Arkhipov Astafyev Avdeyev Baranov Barsukov
      Baskakov Belousov Belyaev Biryukov Bobrov Bogdanov Bogomolov Borisov Bulatov Chistyakov Danilov Davydov
      Dementyev Demidenko Dolgov Drozdov Dyachenko Fadeyev Filippov Fomin Galkin Gerasimov Glazunov Gorbunov
      Gordeyev Grachyov Grishin Gromov Gudkov Gulyaev Ignatov Ilyin Isakov Kalugin Karasyov Karpov Kazantsev
      Khokhlov Kirsanov Kiselyov Klimov Kolesnikov Kondratyev Konovalov Kopylov Korablyov Korneyev Korotkov
      Krasnov Krylov Kudryavtsev Kulagin Kuzmin Lapshin Larin Lavrov Loginov Lukin Lukyanov Lvov Malinin Markin
      Maslov Matveyev Melnikov Moiseyev Muravyov Nazarenko Nekrasov Nikiforov Noskov Osipov Pakhomov Parshin
      Pastukhov Pestov Platonov Polyakov Ponomaryov Potapov Rodionov Rogov Rusakov Rybakov Safronov Samokhin
      Savelyev Sazonov Shubin Sitnikov Sobolev Solovyov Starikov Stolyarov Strelkov Subbotin Suvorov Sychyov
      Terentyev Tsvetkov Ulyanov Ustinov Utkin Vakhrushev Vinogradov Voronin Yefremov Yegorov Yudin Zakharov
      Zimin Zotov`)
  },
  BLR: {
    first: w(`Alexander Sergei Dmitri Andrei Vadim Artyom Yegor Ilya Kirill Maxim Mikita Uladzimir Pavel Roman Ruslan Stepan
      Timofei Vitali Yaroslav Danila Aliaksei Ivan Matvei Nikolai Gleb`),
    last: w(`Hlinsky Lapotko Starikevich Zhuk Astapovich Bondarenko Budkevich Dubovik Gavrilovich Harbachou Karpovich Kazak
      Klimovich Lashuk Levkovich Lukashevich Makarevich Marchuk Matsukevich Misiuk Novik Pavlovich Petrovich
      Rabkov Radkevich Romanovich Rudkovsky Savitsky Shevchuk Sidorenko Sinkevich Tarasevich Usik Vasilevich
      Yanchuk Yurkevich Zaluzhny Zelenko`)
  },
  CZE: {
    first: w(`Jakub Tomas David Dominik Lukas Martin Filip Radek Ondrej Vojtech Adam Ales Daniel Eduard Frantisek Hynek Ivan
      Jan Jaromir Jaroslav Jiri Josef Karel Krystof Libor Marek Matej Matous Matyas Michal Milan Miroslav
      Oldrich Oliver Pavel Petr Richard Robin Roman Rostislav Samuel Simon Stanislav Stepan Tadeas Vaclav Viktor
      Vit Vladimir Zdenek`),
    last: w(`Jelinek Riha Kubat Hruby Bartos Cermak Dolezal Havlicek Kratochvil Nemecek Vesely Adamec Ambroz Bartak Barta
      Benda Bilek Blaha Blazek Brabec Broz Bures Capek Chalupa Chmelar Cihak Danek Doubek Drabek Dusek Fiser
      Formanek Hanak Hanus Havelka Havranek Holecek Holub Horacek Hornik Hosek Hrdlicka Hrubes Janda Janecek
      Janousek Jirasek Jirka Kadlec Kalina Kasparek Kocian Kohout Kolarik Koubek Kouril Koutny Kovarik Krejcik
      Krupicka Kucera Kudrna Lacina Liska Machacek Machala Mach Maly Mares Masek Matejka Mikes Musil Navratil
      Novacek Ondracek Pechacek Pesek Petrik Pokorny Polacek Prochazka Rehak Rezek Ruzek Sedivy Skala Skoda
      Skrivanek Slama Slavik Smetana Smolik Soucek Sousek Stastka Stehlik Strnad Tesar Trnka Urban Vacek Vacula
      Valenta Vancura Vitek Vobornik Vondracek Vorel Zajicek Zak Zika Zima`)
  },
  SVK: {
    first: w(`Juraj Martin Peter Simon Adam Marek Dalibor Samuel Alex Andrej Boris Branislav Daniel David Denis Dominik Dusan
      Erik Filip Igor Ivan Jakub Jan Jozef Kristian Libor Lukas Marcel Marian Matej Matus Maros Maximilian
      Michal Milos Miroslav Oliver Patrik Pavol Radovan Richard Robert Roman Sebastian Stanislav Stefan Tomas
      Viktor Viliam Vladimir`),
    last: w(`Hudak Bucko Kristof Zeleznik Mracko Bohac Kollar Masaryk Sedlacek Zilka Adamcik Andrejko Antal Bajus Balog Barto
      Beno Bielik Blasko Bodnar Bohunicky Brezina Buchta Cagan Cibula Cizmar Danko Dolny Drobny Duda Durica
      Fabian Fedor Ferko Filo Fodor Gajdos Galik Gazdik Gregor Gula Hajduk Halas Hanzel Haluska Hornak Hrasko
      Hrivnak Huba Jancik Janosik Juhas Kacer Kalman Kanis Klement Kmet Koren Korbel Kosik Kovalcik Krajci
      Krizan Kubis Kubica Kuchar Kurucz Labuda Lesko Liptak Lukac Madar Majer Majernik Matuska Mihalik Mikula
      Mikus Molnar Murin Novosad Olejnik Ondrus Palko Pastor Pavlik Petras Pivka Pribula Repka Sabol Safarik
      Simko Sirotka Sokol Stanik Stefanik Suchy Svec Tkac Toth Truben Urbanik Valach Vasko Vrabel Zachar Zatko`)
  },
  SUI: {
    first: w(`Nico Timo Jonas Sven Luca Gaetan Andres Lian Adrian Alessio Andrin Benjamin Colin Damien Dario David Denis
      Dominic Elia Enzo Fabian Fabrice Flavio Florian Gian Gilles Jan Janis Joel Julian Kevin Lars Leandro Livio
      Lorenz Loris Louis Lukas Marco Mario Mathieu Mattia Michael Mike Nando Nils Noah Patrik Pascal Philipp
      Ramon Raphael Rico Robin Roman Samuel Sandro Severin Silvan Simon Tim Tobias Valentin Yannick`),
    last: w(`Burkhalter Gisler Imhof Zuber Fassler Baumgartner Aebi Furrer Zehnder Wyss Abegglen Achermann Aeschbacher
      Aeschlimann Affolter Amstutz Arnold Bachofner Balmer Baechler Berchtold Bieri Bigler Blatter Blaser
      Bohnenblust Bolliger Bossard Brandenberger Bruderer Brugger Bucher Burgener Burki Camenzind Cavigelli
      Christen Conte Dietschi Dubach Dubois Egger Egli Eichenberger Favre Fluckiger Flury Fontannaz Frei Frick
      Fuhrer Gasser Germann Gfeller Giger Gloor Graber Grieder Grossniklaus Gschwend Gubler Haldimann Haller
      Hauser Heiniger Herren Hess Hirt Hofstetter Huber Hug Hugi Iselin Jaggi Jenni Jost Kaeser Kohler Kunz
      Kuster Lanz Lehmann Leuenberger Liechti Luthi Mathys Maurer Meichtry Meister Merz Mettler Michel Minder
      Monney Nussbaum Odermatt Pfister Portmann Python Ramseier Reber Riedo Ritschard Roth
      Rothlisberger Ruegg Rufenacht Ryser Schaffner Schar Schenk Schlatter Schmid Schnyder Schwab Sigrist Sommer
      Sprunger Stadler Stalder Stauffer Studer Tanner Tobler Vogt Walser Wanner Wenger Widmer Wirz Wuthrich
      Zaugg Zbinden Zimmerli Zingg Zollinger`)
  },
  GER: {
    first: w(`Leon Tim Moritz Lukas Jonas Nico Marcel Julian Jannik Alexander Andreas Anton Bastian Ben Benedikt Christian
      Christoph Constantin Daniel David Dennis Dominik Elias Emil Erik Fabian Felix Finn Florian Frederik Hannes
      Jakob Jan Johannes Jonathan Justus Kai Kevin Kilian Korbinian Lars Lennart Leonhard Linus Louis Luis
      Manuel Marco Markus Matthias Max Maximilian Michael Niklas Noah Oliver Oskar Pascal Patrick Paul Philipp
      Raphael Robin Sebastian Simon Stefan Tobias Tom Valentin Vincent`),
    last: w(`Brandt Eckert Hoffmann Reimann Kuhnert Bachmann Fischbach Kettler Lindner Weidner Abel Ackermann Albrecht
      Altmann Arendt Auer Baier Bartsch Baumann Bayer Beckmann Behrens Berger Bergmann Biermann Bischoff Blank
      Bohm Borchert Breuer Brinkmann Buchholz Busch Conrad Daum Dietz Dorn Ebert Ehrhardt Eichner Engelhardt
      Erdmann Esser Feldmann Fink Fleischer Forster Franke Freitag Fricke Friedrich Fritsch Fuchs Funk Gebhardt
      Geiger Gerhardt Giese Glaser Gotz Graf Greiner Grimm Gunther Haas Hagen Hartmann Haupt Heckel Heinrich
      Heinze Held Hempel Henning Herbst Hermann Herzog Heuer Hille Horn Huth Jahn Jung Karl Kaspar Keil Kern
      Kirchner Klein Klemm Kohl Konig Kramer Kraus Kremer Kuhl Kunze Lang Lauer Lenz Lorenz Ludwig Lutz Marx
      Mayr Merkel Metzger Michels Mohr Moritz Neubauer Neumann Nickel Noll Nowak Ott Otto Raab Rauch Reich
      Reinhardt Reuter Ritter Rohde Sander Schade Schaller Scherer Schilling Schindler Schreiber Schulte
      Schumacher Schwarz Seifert Siebert Sommer Stark Steffen Stein Straub Strauss Thiel Ullrich Vetter Voigt
      Volk Wacker Walter Weigel Wenzel Werner Wieland Winter Witte Wolff Wulf Zeller Ziegler Zimmer`)
  },
  AUT: {
    first: w(`Alexander Andreas Benjamin Bernd Bernhard Christoph Clemens Daniel David Dominic Dominik Elias Fabian Felix
      Florian Georg Gregor Jakob Johannes Julian Kilian Konstantin Leon Lukas Manuel Marco Mario Markus Martin
      Mathias Maximilian Michael Moritz Nico Niklas Oliver Pascal Patrick Paul Peter Philipp Raphael Rene
      Sebastian Simon Stefan Thomas Tobias Valentin`),
    last: w(`Aigner Gruber Hofstatter Kogler Lackner Pichler Steinbauer Wallner Achleitner Angerer Auinger Bacher
      Brandstatter Brugger Dorfer Ebner Eder Egger Eibl Fellner Fuchsbichler Gasser Gassner Gschwandtner Haberl
      Haider Haslinger Hauser Hinterberger Hochreiter Holzinger Huemer Jager Kainz Kapeller 
      Kirchmayr Klammer Klinger Koller Kronberger Lechner Leitner Lindner Mairhofer Mayrhofer Mitterer
      Muhlbacher Neuhauser Oberhauser Obermaier Plank Pirker Pointner Prinz Rainer Reiter Riegler Schachner
      Schmidhuber Schwaiger Seidl Spitzer Stadlbauer Steindl Strobl Taferner Thaler Trattnig Tschernutter
      Unterweger Wieser Zauner Zechner`)
  },
  DEN: {
    first: w(`Oliver Nikolaj Frederik Lars Mathias Jesper Mads Rasmus Anders Andreas Anton Asger Benjamin Casper Christian
      Daniel Emil Felix Gustav Jakob Jeppe Joachim Jonas Julius Kasper Kristian Lasse Lucas Magnus Malte Marcus
      Mikkel Morten Nicklas Nicolai Oscar Patrick Peter Philip Sebastian Simon Soren Steffen Tobias Victor
      William`),
    last: w(`Poulsen Lindegaard Bach Ebbesen Clausen Eskildsen Holm Mortensen Riis Abildgaard Ahlmann Andresen Askov Bagger
      Bak Bendtsen Bertelsen Bisgaard Bjerre Bonde Borup Brandt Bruun Buhl Carstensen Dahl
      Dalgaard Damsgaard Danielsen Didriksen Dyhr Ejlersen Enevoldsen Fabricius Frandsen Friis Gade Gregersen
      Gron Hald Hauge Hedegaard Henningsen Hjorth Hojgaard Holst Hoyer Iversen Jacobsen Jeppesen Jespersen
      Jessen Jorgensen Juhl Justesen Kirk Kjeldsen Klausen Knudsen Kofoed Krogh Kruse Laursen Lauritsen Lassen
      Lorentzen Lykke Madsen Markussen Mathiesen Mikkelsen Munk Nissen Norregaard Nygaard Overgaard Paulsen
      Pedersen Petersen Ravn Rosendahl Schmidt Schou Simonsen Skov Sommer Sondergaard Steffensen Svane
      Therkelsen Thomsen Thygesen Toft Vestergaard Villadsen Winther Worm`)
  },
  NOR: {
    first: w(`Aleksander Anders Andreas Benjamin Christian Eirik Elias Emil Erik Espen Fredrik Hakon Halvor Henrik Isak Jakob
      Jonas Jorgen Kristian Kristoffer Lars Lukas Mads Magnus Marius Markus Martin Mathias Mats Mikkel Nicolai
      Noah Ole Oskar Patrick Petter Sander Sebastian Simen Sindre Sondre Stian Syver Thomas Tobias Trym Ulrik
      Vegard Vetle Viktor`),
    last: w(`Haugland Braten Myrvold Solheim Fjeldstad Lysgaard Stromsnes Aasland Vikhammer Grondahl Ekornes Tveit Aamodt Aas
      Alstad Amundsen Arnesen Bakke Bakken Berg Berntsen Bjerke Bjornstad Bredesen Brekke Bruland Dahle Dalen
      Eide Eliassen Engen Evensen Fossum Foss Gjerde Granli Gulbrandsen Haga Hagen Halvorsen Hammer Hauge Haugen
      Hegge Helgesen Henriksen Hovland Isaksen Jacobsen Johnsen Kleven Kristiansen Lien Lie Lunde Moen Monsen
      Myhre Nesset Nilsen Nordby Nygard Odegaard Paulsen Pettersen Ruud Rustad Sandvik Sether Skaar Skjelbred
      Solberg Sorlie Stensrud Strand Sveen Tangen Teigen Thorsen Torgersen Ulvund Vik Vold Wold`)
  },
  FRA: {
    first: w(`Adrien Alexandre Anthony Antoine Antonin Arthur Aurelien Baptiste Bastien Clement Corentin Damien Dylan Enzo
      Etienne Fabien Florian Gabriel Guillaume Hugo Jules Julien Kevin Leo Loic Louis Lucas Mathis Mathieu
      Maxime Nathan Nicolas Paul Pierre Quentin Remi Robin Romain Sacha Simon Thibault Theo Thomas Tom Tristan
      Valentin Victor Vincent Yohann`),
    last: w(`Bertrand Chauvel Delattre Fournel Garnier Lemaitre Marchal Perrin Vasseur Boisset Ternier Arnaud Aubert Barbier
      Baron Besson Blanchard Blondel Bonnard Bouvier Carpentier Chevalier Clerc Collet Colin Cordier Cousin
      Durand Faure Fabre Ferrand Gaillard Gerard Guerin Guichard Humbert Jacquet Joly Laporte Leclerc Legrand
      Lefevre Leroux Mallet Masson Mercier Millet Morel Moulin Olivier Pasquier Payet Petitjean Pons Renard
      Renaud Rey Riviere Royer Salmon Sauvage Tissot Valette Vidal`)
  },
  GBR: {
    first: w(`Aaron Adam Alfie Archie Ben Bradley Callum Cameron Charlie Connor Craig Daniel David Declan Ewan Finlay Fraser
      George Harry Harvey Jack Jake James Jamie Joe Jonathan Jordan Joshua Kieran Lewis Liam Logan Luke Matthew
      Max Nathan Oliver Oscar Owen Rhys Robert Ross Ryan Sam Scott Sean Stuart Thomas Toby Zack`),
    last: w(`Ashworth Brindley Catterall Fenwick Hepburn Lockwood Moffat Pennington Rawcliffe Strachan Thwaite Whitlock
      Allsop Ashdown Barraclough Bickerton Blyth Bramhall Brocklehurst Butterworth Carlisle Chilcott Clegg
      Copeland Crossley Cuthbert Dalziel Dewhurst Eccleston Entwistle Fairclough Fairley Farquhar Garside
      Gilchrist Goddard Greenhalgh Haigh Halliwell Hardcastle Hargrave Heywood Holroyd Hutchins Illingworth
      Jowett Kershaw Kirkby Lister Lonsdale Lumsden Mather Mellor Metcalfe Naismith Nuttall Ormerod Partington
      Pemberton Pilkington Pollock Ramsbottom Rennie Rigby Rushworth Sandiford Shackleton Sugden Tattersall
      Tomlinson Tunnicliffe Wadsworth Walmsley Waterhouse Wetherall Whittaker Winterbottom Wolstenholme Wragg`)
  },
  ITA: {
    first: w(`Alessandro Alessio Alex Andrea Antonio Christian Daniel Daniele Davide Diego Edoardo Elia Enrico Fabio Federico
      Filippo Francesco Gabriele Giacomo Gianluca Giorgio Giovanni Hannes Ivan Jakob Leonardo Lorenzo Luca
      Manuel Marco Mattia Matteo Max Michael Michele Nicola Pietro Raphael Riccardo Roberto Simone Stefano
      Thomas Tommaso Tobias`),
    last: w(`Bernardi Casagrande Dalmonte Fontana Gasser Lazzaro Moroder Rinaldi Senoner Tessaro Zanon Andergassen Bertoldi
      Bonetti Bortolotti Brunetti Caminada Cattaneo Cimadom Colombo Comploj Conci DalSasso Degasperi Demetz
      Donati Facchini Faggioni Ferrari Fontanella Frigo Galli Gander Giacomuzzi Giovannini Kostner Larcher
      Lorenzi Lunger Marchetti Mair Messner Morandell Morini Oberrauch Pace Palla Pancheri Pasini Pellegrini
      Perathoner Pircher Ploner Prader Rainer Ramoser Rigoni Rizzi Runggaldier Sartori Scandella
      Segafredo Spinell Stablum Stofner Tomasini Traversa Trivellato Valentini Vanzetta Vigl Vinatzer
      Zandegiacomo Zanatta Zanella`)
  },
  SVN: {
    first: w(`Aljaz Ales Aleksandar Andrej Anze Blaz Bostjan David Domen Erik Gal Gasper Gregor Jaka Jan Jure Kristjan Klemen
      Luka Lovro Marcel Mark Marko Matic Matija Matjaz Miha Mitja Nejc Nik Nace Patrik Primoz Robert Rok Tadej
      Tilen Tim Tomaz Uros Urban Urh Vid Zan Ziga`),
    last: w(`Kranjc Zupancic Hribar Vidmar Golob Rozman Kavcic Jerman Ambrozic Avsec Bajc Bizjak Blatnik Bozic Bregar Cerar
      Debevec Dolenc Erjavec Ferjan Gorenc Gregorc Grilc Hafner Hocevar Jamnik Jenko Jeras Kalan Kastelic Kern
      Kobal Kokalj Koren Kosir Kovac Kralj Lah Lavric Lesjak Majcen Marolt Medved Mlakar Mlinar Oblak Oman
      Pavlin Pecnik Petek Pintar Podobnik Potocnik Pregelj Prosen Ravnikar Remic Rupnik Sitar Skubic Smrekar
      Tavcar Tomsic Turk Udovic Urbancic Verbic Vovk Zagar Zajc Zorman Zore`)
  },
  AUS: {
    first: w(`Aiden Angus Bailey Ben Blake Brayden Brodie Bryce Callum Cameron Clancy Cooper Corey Darcy Declan Dylan Ethan
      Flynn Hamish Harrison Hayden Heath Jack Jarrah Jarrod Jayden Joel Jordan Joshua Kai Kane Lachlan Liam
      Lochie Luke Mitchell Nathan Noah Oscar Patrick Riley Ryan Sam Shaun Tarkyn Thomas Toby Tyson Will Zac`),
    last: w(`Ashcroft Bramwell Cullinan Dempster Fitzroy Harrold McAllister Penrose Tilbury Wakefield Alderton Bancroft
      Beaufort Bellingham Billings Blackburn Brereton Brisbane Cadwell Coleraine Corrigan Cowdrey Creswick
      Denham Dunstable Eastwick Fawkner Gellibrand Gilroy Goulburn Hallam Harcourt Hawkesworth Hindmarsh Hotham
      Jamieson Kingsford Langdon Lansdowne Leichhardt Lindeman Macarthur Mackellar Merriweather Mornington
      Muirhead Narracott Oxley Pemberley Phillip Quilty Redfern Rosewarne Sherbrooke Stirling
      Swanston Tarrant Thornleigh Torrens Tranter Tyrrell Warburton Wentworth Whitmarsh Wilmot Woolcott`)
  }
};

/** The surname on the back of the sweater. */
export const surnameOf = (name) => String(name || '').split(' ').slice(1).join(' ') || String(name || '');

// How many Canadians in a league come from French Canada.
const FRENCH = { QMJHL: 0.82, WHL: 0.04, BCHL: 0.05 };

/**
 * A name from this country. avoid is a set of surnames, full names or both
 * that are taken. league decides how French a Canadian is.
 */
export function drawName(nat, { league, avoid, rnd = Math.random } = {}) {
  const pool = NAMES[nat === 'CAN' && rnd() < (FRENCH[league] ?? 0.2) ? 'QUE' : nat] || NAMES.CAN;
  const one = (list) => list[Math.floor(rnd() * list.length)];
  let first; let last;
  for (let k = 0; k < 40; k++) {
    first = one(pool.first); last = one(pool.last);
    if (!avoid?.has(last) && !avoid?.has(`${first} ${last}`)) break;
  }
  return `${first} ${last}`;
}

/** A brother's name: the same surname, another first name from the same list. */
export function brotherName(name, nat, avoid) {
  const last = surnameOf(name);
  const pool = nat === 'CAN' && NAMES.QUE.last.includes(last) ? NAMES.QUE : NAMES[nat];
  for (let k = 0; k < 40; k++) {
    const out = `${pool.first[Math.floor(Math.random() * pool.first.length)]} ${last}`;
    if (!avoid.has(out)) return out;
  }
  return null;
}
