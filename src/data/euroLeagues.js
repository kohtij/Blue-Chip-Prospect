// THE REST OF EUROPE, AND AUSTRALIA.
//
// Every league below came in at once, from the list of leagues the game was
// missing: the second and third tiers in Sweden and Finland, the junior and
// under-18 tiers that feed them, Denmark, Norway, the Swiss League, DEL2, the
// Alps Hockey League, the Ligue Magnus, the EIHL, the VHL and the MHL, and the
// AIHL. Each one is a row in EXTRA_LEAGUES with its own teams, and data/teams.js
// folds them into LEAGUE_CONFIG, the opponent pools and the rest, so a league is
// added here and nowhere else.
//
// The crests come from the same logo pack as every other club in the game.
// Where a club's own junior crest exists it's used; otherwise the junior side
// carries the senior crest. A club's two colours were read off its crest.
//
// This file is generated from a spec and a logo match; edit the data here.

const T = '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/';
const LG = '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_leagues/';

// HockeyAllsvenskan
export const allsvTeams = [
  { id: 'AIK', place: 'Stockholm', name: 'AIK', bg: '#013155', color: '#69722C', logo: T + 'aik.png' },
  { id: 'ALM', place: 'Uppsala', name: 'Almtuna IS', bg: '#DC002E', color: '#FCE600', rival: 'VIK', logo: T + 'almtuna_is.png' },
  { id: 'BIK', place: 'Karlskoga', name: 'BIK Karlskoga', bg: '#1A6BB0', color: '#FFFFFF', logo: T + 'bik_karlskoga.png' },
  { id: 'IKO', place: 'Oskarshamn', name: 'IK Oskarshamn', bg: '#1F5287', color: '#949FB8', rival: 'KHC', logo: T + 'ik_oskarshamn.png' },
  { id: 'KHC', place: 'Kalmar', name: 'Kalmar HC', bg: '#E0032D', color: '#C88368', rival: 'NYB', logo: T + 'kalmar_hc.png' },
  { id: 'LIF', place: 'Leksand', name: 'Leksands IF', bg: '#232F64', color: '#FFFFFF', rival: 'MORA', logo: T + 'leksands_if.png' },
  { id: 'MODO', place: 'Örnsköldsvik', name: 'MoDo Hockey', bg: '#E5292E', color: '#4A3B34', rival: 'OIK', logo: T + 'modo_hockey.png' },
  { id: 'MORA', place: 'Mora', name: 'Mora IK', bg: '#E41518', color: '#EC9E0B', rival: 'LIF', logo: T + 'mora_ik.png' },
  { id: 'NYB', place: 'Nybro', name: 'Nybro Vikings', bg: '#3F1616', color: '#B34141', rival: 'KHC', logo: T + 'nybro_vikings_if.png' },
  { id: 'SSK', place: 'Södertälje', name: 'Södertälje SK', bg: '#B69F68', color: '#1666B0', rival: 'AIK', logo: T + 's%C3%B6dert%C3%A4lje_sk.png' },
  { id: 'VIM', place: 'Vimmerby', name: 'Vimmerby HC', bg: '#4D361C', color: '#FFFFFF', rival: 'IKO', logo: T + 'vimmerby_hc.png' },
  { id: 'VRH', place: 'Visby', name: 'Visby/Roma HK', bg: '#866C2A', color: '#B6ADAF', logo: T + 'visby_roma_hk.png' },
  { id: 'VIK', place: 'Västerås', name: 'Västerås IK', bg: '#000000', color: '#F2D200', rival: 'ALM', logo: T + 'vik_v%C3%A4ster%C3%A5s_hk.png' },
  { id: 'OIK', place: 'Östersund', name: 'Östersunds IK', bg: '#FFFF01', color: '#0B2011', rival: 'MODO', logo: T + '%C3%B6stersunds_ik.png' }
];

// Hockeyettan
export const ettanTeams = [
  { id: 'ASP', place: 'Haparanda', name: 'Asplöven HC', bg: '#232021', color: '#EA1A20', conf: 'North', logo: T + 'aspl%C3%B6ven_hc.png' },
  { id: 'BOD', place: 'Boden', name: 'Bodens HF', bg: '#000000', color: '#70696A', rival: 'PHC', conf: 'North', logo: T + 'bodens_hf.png' },
  { id: 'BHF', place: 'Borlänge', name: 'Borlänge HF', bg: '#2D2135', color: '#EEE5C8', conf: 'North', logo: T + 'borl%C3%A4nge_hf.png' },
  { id: 'ESK', place: 'Enköping', name: 'Enköpings SK', bg: '#205F30', color: '#7B9E75', conf: 'North', logo: T + 'enk%C3%B6pings_sk.png' },
  { id: 'HHC', place: 'Hudiksvall', name: 'Hudiksvalls HC', bg: '#C20210', color: '#572927', conf: 'North', logo: T + 'hudiksvalls_hc.png' },
  { id: 'JHC', place: 'Järfälla', name: 'Järfälla HC', bg: '#E30043', color: '#6E5891', conf: 'North', logo: T + 'j%C3%A4rf%C3%A4lla_hc.png' },
  { id: 'KLX', place: 'Kalix', name: 'Kalix HC', bg: '#D01518', color: '#FFFFFF', rival: 'BOD', conf: 'North', logo: T + 'kalix_hc.png' },
  { id: 'KIR', place: 'Kiruna', name: 'Kiruna IF', bg: '#536886', color: '#FFFFFF', conf: 'North', logo: T + 'kiruna_if.png' },
  { id: 'LLV', place: 'Lindesberg', name: 'Lindlövens IF', bg: '#CFB7A7', color: '#FFFFFF', conf: 'North', logo: T + 'lindl%C3%B6vens_if.png' },
  { id: 'NIK', place: 'Norrtälje', name: 'Norrtälje IK', bg: '#C00A0B', color: '#F5C21A', conf: 'North', logo: '/img/crests/norrtalje_ik.png' },
  { id: 'PHC', place: 'Piteå', name: 'Piteå HC', bg: '#2C2021', color: '#FFFFFF', rival: 'BOD', conf: 'North', logo: T + 'pite%C3%A5_hc.png' },
  { id: 'SOL', place: 'Sollentuna', name: 'Sollentuna HC', bg: '#6E1929', color: '#C59398', conf: 'North', logo: T + 'sollentuna_hc.png' },
  { id: 'STB', place: 'Gävle', name: 'Strömsbro IF', bg: '#000000', color: '#E4540C', conf: 'North', logo: T + 'str%C3%B6msbro_if.png' },
  { id: 'SUN', place: 'Sundsvall', name: 'IF Sundsvall Hockey', bg: '#B5A253', color: '#6A6A5F', conf: 'North', logo: T + 'if_sundsvall.png' },
  { id: 'SUR', place: 'Surahammar', name: 'Surahammars IF', bg: '#0030E0', color: '#FFFFFF', conf: 'North', logo: T + 'surahammars_if.png' },
  { id: 'VLT', place: 'Vallentuna', name: 'Vallentuna Hockey', bg: '#242021', color: '#A92427', conf: 'North', logo: T + 'vallentuna_bk.png' },
  { id: 'VAS', place: 'Upplands Väsby', name: 'Väsby IK', bg: '#1E734B', color: '#FFFFFF', conf: 'North', logo: T + 'v%C3%A4sby_ik.png' },
  { id: 'WHC', place: 'Märsta', name: 'Wings HC Arlanda', bg: '#031A50', color: '#9D976C', conf: 'North', logo: T + 'wings_hc_arlanda.png' },
  { id: 'OHF', place: 'Örnsköldsvik', name: 'Örnsköldsvik HF', bg: '#9097AA', color: '#25395F', conf: 'North', logo: T + '%C3%B6rnsk%C3%B6ldsvik_hf.png' },
  { id: 'BVH', place: 'Vetlanda', name: 'Boro/Vetlanda HC', bg: '#453580', color: '#FFFFFF', conf: 'South', logo: T + 'boro_vetlanda.png' },
  { id: 'BOR', place: 'Borås', name: 'Borås HC', bg: '#12295A', color: '#A0A8B4', conf: 'South', logo: T + 'bor%C3%A5s_hc.png' },
  { id: 'DAL', place: 'Jönköping', name: 'HC Dalen', bg: '#151218', color: '#D43C1A', conf: 'South', logo: T + 'hc_dalen_j20.png' },
  { id: 'GRU', place: 'Grums', name: 'Grums IK', bg: '#303591', color: '#A18A6B', conf: 'South', logo: T + 'grums_ik.png' },
  { id: 'GRA', place: 'Grästorp', name: 'Grästorps IK', bg: '#1C1819', color: '#ED1A24', conf: 'South', logo: T + 'gr%C3%A4storps_ik.png' },
  { id: 'VHA', place: 'Norrköping', name: 'HC Vita Hästen', bg: '#C31F26', color: '#EFEDED', conf: 'South', logo: T + 'hc_vita_h%C3%A4sten.png' },
  { id: 'HAL', place: 'Halmstad', name: 'Halmstad Hammers', bg: '#2E3646', color: '#68606A', conf: 'South', logo: T + 'halmstad_hammers_hc.png' },
  { id: 'HAN', place: 'Tyresö', name: 'Hanvikens SK', bg: '#FDF002', color: '#E52B38', conf: 'South', logo: T + 'tyres%C3%B6_hanviken.png' },
  { id: 'HUD', place: 'Huddinge', name: 'Huddinge IK', bg: '#242A76', color: '#C194A6', conf: 'South', logo: T + 'huddinge_ik.png' },
  { id: 'KHK', place: 'Karlskrona', name: 'Karlskrona HK', bg: '#E26A24', color: '#47362F', conf: 'South', logo: T + 'karlskrona_hk.png' },
  { id: 'KUN', place: 'Kungälv', name: 'Kungälvs IK', bg: '#FB2222', color: '#312B2B', conf: 'South', logo: T + 'kung%C3%A4lvs_ik.png' },
  { id: 'MAR', place: 'Mariestad', name: 'Mariestad BoIS', bg: '#DA241D', color: '#B0AA10', conf: 'South', logo: T + 'mariestad_bois.png' },
  { id: 'MJO', place: 'Mjölby', name: 'Mjölby HC', bg: '#100E0E', color: '#9E3839', conf: 'South', logo: T + 'mj%C3%B6lby_hc.png' },
  { id: 'MRM', place: 'Mörrum', name: 'Mörrums GoIS', bg: '#3A2C55', color: '#FFFFFF', conf: 'South', logo: T + 'm%C3%B6rrums_gois.png' },
  { id: 'NSK', place: 'Nyköping', name: 'Nyköpings SK', bg: '#060202', color: '#B71106', conf: 'South', logo: T + 'nyk%C3%B6pings_sk.png' },
  { id: 'TAIF', place: 'Tingsryd', name: 'Tingsryds AIF', bg: '#75A093', color: '#FFFFFF', conf: 'South', logo: T + 'tingsryds_aif.png' },
  { id: 'TRA', place: 'Tranås', name: 'Tranås AIF', bg: '#040204', color: '#D8D9D8', conf: 'South', logo: T + 'tran%C3%A5s_aif.png' },
  { id: 'TRO', place: 'Ljungby', name: 'IF Troja-Ljungby', bg: '#DC3135', color: '#FFFFFF', conf: 'South', logo: T + 'if_troja-ljungby.png' },
  { id: 'TYR', place: 'Tyringe', name: 'Tyringe SoSS', bg: '#C8081A', color: '#102C71', conf: 'South', logo: T + 'tyringe_soss.png' },
  { id: 'VVIK', place: 'Västervik', name: 'Västerviks IK', bg: '#E91F27', color: '#F6CAC3', conf: 'South', logo: T + 'v%C3%A4sterviks_ik.png' }
];

// U18 Nationell
export const j18Teams = [
  { id: 'LHF-J18', place: 'Luleå', name: 'Luleå HF J18', bg: '#000000', color: '#D7070F', conf: 'North', seniorId: 'LHF', logo: T + 'lule%C3%A5_hf_j18.png' },
  { id: 'SAIK-J18', place: 'Skellefteå', name: 'Skellefteå AIK J18', bg: '#FFB10F', color: '#AA790E', conf: 'North', seniorId: 'SAIK', logo: T + 'skellefte%C3%A5_aik_j18.png' },
  { id: 'BJO-J18', place: 'Umeå', name: 'IF Björklöven J18', bg: '#17663D', color: '#87A858', conf: 'North', seniorId: 'BJO', logo: T + 'if_bj%C3%B6rkl%C3%B6ven_j18.png' },
  { id: 'TIK-J18', place: 'Timrå', name: 'Timrå IK J18', bg: '#893953', color: '#FFFFFF', conf: 'North', seniorId: 'TIK', logo: T + 'timr%C3%A5_ik_j18.png' },
  { id: 'MODO-J18', place: 'Örnsköldsvik', name: 'MoDo Hockey J18', bg: '#48372F', color: '#B4BEB3', conf: 'North', seniorId: 'MODO', logo: T + 'modo_hockey_j18.png' },
  { id: 'OIK-J18', place: 'Östersund', name: 'Östersunds IK J18', bg: '#FFFF01', color: '#0B2011', conf: 'North', seniorId: 'OIK', logo: T + '%C3%B6stersunds_ik_j18.png' },
  { id: 'BIF-J18', place: 'Gävle', name: 'Brynäs IF J18', bg: '#CCB337', color: '#060405', conf: 'North', seniorId: 'BIF', logo: T + 'bryn%C3%A4s_if_j18.png' },
  { id: 'LIF-J18', place: 'Leksand', name: 'Leksands IF J18', bg: '#054392', color: '#FFFFFF', conf: 'North', seniorId: 'LIF', logo: T + 'leksands_if_j18.png' },
  { id: 'MORA-J18', place: 'Mora', name: 'Mora IK J18', bg: '#349523', color: '#E70000', conf: 'North', seniorId: 'MORA', logo: T + 'mora_ik_j18.png' },
  { id: 'AIK-J18', place: 'Stockholm', name: 'AIK J18', bg: '#737430', color: '#013155', conf: 'North', seniorId: 'AIK', logo: T + 'aik_j18.png' },
  { id: 'DIF-J18', place: 'Stockholm', name: 'Djurgårdens IF J18', bg: '#9A8A53', color: '#2A64AB', conf: 'North', seniorId: 'DIF', logo: T + 'djurg%C3%A5rdens_if_j18.png' },
  { id: 'SSK-J18', place: 'Södertälje', name: 'Södertälje SK J18', bg: '#002653', color: '#016FBB', conf: 'North', seniorId: 'SSK', logo: T + 's%C3%B6dert%C3%A4lje_sk_j18.png' },
  { id: 'ALM-J18', place: 'Uppsala', name: 'Almtuna IS J18', bg: '#DC002D', color: '#FDEA00', conf: 'North', seniorId: 'ALM', logo: T + 'almtuna_is_j18.png' },
  { id: 'FBK-J18', place: 'Karlstad', name: 'Färjestad BK J18', bg: '#009C5F', color: '#FDD324', conf: 'South', seniorId: 'FBK', logo: T + 'f%C3%A4rjestads_bk_j18.png' },
  { id: 'FHC-J18', place: 'Gothenburg', name: 'Frölunda HC J18', bg: '#0D1712', color: '#586B5B', conf: 'South', seniorId: 'FHC', logo: T + 'fr%C3%B6lunda_hc_j18.png' },
  { id: 'HV71-J18', place: 'Jönköping', name: 'HV71 J18', bg: '#F2D643', color: '#02367A', conf: 'South', seniorId: 'HV71', logo: T + 'hv71_j18.png' },
  { id: 'LHC-J18', place: 'Linköping', name: 'Linköping HC J18', bg: '#742049', color: '#DBDADE', conf: 'South', seniorId: 'LHC', logo: T + 'link%C3%B6ping_hc_j18.png' },
  { id: 'VHK-J18', place: 'Växjö', name: 'Växjö Lakers J18', bg: '#EA7337', color: '#D2A46B', conf: 'South', seniorId: 'VHK', logo: T + 'v%C3%A4xj%C3%B6_lakers_hc_j18.png' },
  { id: 'RBK-J18', place: 'Ängelholm', name: 'Rögle BK J18', bg: '#00C700', color: '#FFFFFF', conf: 'South', seniorId: 'RBK', logo: T + 'r%C3%B6gle_bk_j18.png' },
  { id: 'MIF-J18', place: 'Malmö', name: 'Malmö Redhawks J18', bg: '#EB0000', color: '#020000', conf: 'South', seniorId: 'MIF', logo: T + 'if_malm%C3%B6_redhawks_j18.png' },
  { id: 'OHK-J18', place: 'Örebro', name: 'Örebro HK J18', bg: '#DE1633', color: '#342528', conf: 'South', seniorId: 'OHK', logo: T + '%C3%B6rebro_hk_j18.png' },
  { id: 'IKO-J18', place: 'Oskarshamn', name: 'IK Oskarshamn J18', bg: '#01478B', color: '#E71B30', conf: 'South', seniorId: 'IKO', logo: T + 'ik_oskarshamn_j18.png' },
  { id: 'VIK-J18', place: 'Västerås', name: 'Västerås IK J18', bg: '#000000', color: '#FEDE00', conf: 'South', seniorId: 'VIK', logo: T + 'v%C3%A4ster%C3%A5s_j18.png' },
  { id: 'BIK-J18', place: 'Karlskoga', name: 'BIK Karlskoga J18', bg: '#086AB5', color: '#FFFFFF', conf: 'South', seniorId: 'BIK', logo: T + 'bik_karlskoga_j18.png' }
];

// Mestis
export const mestisTeams = [
  { id: 'HER', place: 'Kokkola', name: 'Hermes', bg: '#0A1857', color: '#757C9E', logo: T + 'kokkola_hermes.png' },
  { id: 'IPK', place: 'Iisalmi', name: 'IPK', bg: '#070709', color: '#FFFFFF', rival: 'JOKP', logo: T + 'iisalmi_ipk.png' },
  { id: 'JOKP', place: 'Joensuu', name: 'JoKP', bg: '#981723', color: '#FFFFFF', rival: 'IPK', logo: T + 'joensuu_jokipojat.png' },
  { id: 'KET', place: 'Imatra', name: 'Ketterä', bg: '#F70000', color: '#FFFFFF', logo: T + 'imatra_ketter%C3%A4.png' },
  { id: 'KEU', place: 'Keuruu', name: 'KeuPa HT', bg: '#114E78', color: '#E80309', logo: T + 'keuruu_keupa_ht.png' },
  { id: 'KVA', place: 'Vantaa', name: 'Kiekko-Vantaa', bg: '#231E1F', color: '#5D799D', logo: T + 'kiekko-vantaa.png' },
  { id: 'PYR', place: 'Nokia', name: 'Pyry', bg: '#242021', color: '#EF2F24', logo: T + 'nokia_pyry.png' },
  { id: 'ROK', place: 'Rovaniemi', name: 'RoKi', bg: '#0F141F', color: '#FEFFFE', logo: T + 'rovaniemi_roki.png' },
  { id: 'TUTO', place: 'Turku', name: 'TUTO Hockey', bg: '#054194', color: '#D4061C', logo: T + 'turku_tuto.png' }
];

// Suomi-sarja
export const suomiTeams = [
  { id: 'SAPK', place: 'Savonlinna', name: 'SaPKo', bg: '#D20323', color: '#FFFFFF', logo: T + 'savonlinna_sapko.png' },
  { id: 'SKI', place: 'Seinäjoki', name: 'S-Kiekko', bg: '#0073BD', color: '#57262F', logo: T + 'sein%C3%A4joki_s-kiekko.png' },
  { id: 'MUIK', place: 'Nykarleby', name: 'Muik Hockey', bg: '#00153D', color: '#6C6E87', logo: T + 'nykarleby_muik_hockey.png' },
  { id: 'LAS', place: 'Oulu', name: 'Laser HT', bg: '#D00A36', color: '#C3C2D0', logo: T + 'oulu_laser_ht.png' },
  { id: 'HUN', place: 'Porvoo', name: 'Hunters', bg: '#EA2C28', color: '#7B6B77', logo: T + 'porvoo_hunters.png' },
  { id: 'VIR', place: 'Lapua', name: 'Virkiä', bg: '#00569C', color: '#FFFFFF', logo: T + 'lapua_virki%C3%A4.png' },
  { id: 'JHT', place: 'Kalajoki', name: 'JHT', bg: '#CF2016', color: '#C2C1C7', logo: T + 'kalajoki_jht.png' },
  { id: 'RAA', place: 'Raahe', name: 'Raahe-Kiekko', bg: '#D71920', color: '#C4AFAC', logo: T + 'raahe-kiekko.png' },
  { id: 'URH', place: 'Kotka', name: 'Urho', bg: '#1D469C', color: '#FFFFFF', logo: T + 'suolahti_urho.png' },
  { id: 'RIE', place: 'Jyväskylä', name: 'Riemu', bg: '#091218', color: '#488993', logo: T + 'jyv%C3%A4skyl%C3%A4_riemu.png' },
  { id: 'LEKI', place: 'Lempäälä', name: 'LeKi', bg: '#223E5B', color: '#7392B4', logo: T + 'lemp%C3%A4%C3%A4l%C3%A4_leki.png' },
  { id: 'KOOV', place: 'Tampere', name: 'KOOVEE', bg: '#FDB019', color: '#EF3352', logo: T + 'tampere_koovee.png' }
];

// U20 Mestis
export const u20mTeams = [
  { id: 'AKH-U20M', place: 'Espoo', name: 'Kiekko-Espoo U20', bg: '#003DA5', color: '#F7AD0E', seniorId: 'AKH', logo: T + 'kiekko-espoo_a.png' },
  { id: 'KVA-U20M', place: 'Vantaa', name: 'Kiekko-Vantaa U20', bg: '#201C1C', color: '#B6A186', seniorId: 'KVA', logo: T + 'kiekko-vantaa_a.png' },
  { id: 'TUTO-U20M', place: 'Turku', name: 'TUTO Hockey U20', bg: '#3D48A2', color: '#DB1A21', seniorId: 'TUTO', logo: T + 'turku_tuto_2_a.png' },
  { id: 'JOKP-U20M', place: 'Joensuu', name: 'JoKP U20', bg: '#391C1F', color: '#FFFFFF', seniorId: 'JOKP', logo: T + 'joensuu_jokipojat_a.png' },
  { id: 'IPK-U20M', place: 'Iisalmi', name: 'IPK U20', bg: '#070709', color: '#FFFFFF', seniorId: 'IPK', logo: T + 'iisalmi_ipk.png' },
  { id: 'KET-U20M', place: 'Imatra', name: 'Ketterä U20', bg: '#F70000', color: '#FFFFFF', seniorId: 'KET', logo: T + 'imatra_ketter%C3%A4_a.png' },
  { id: 'KJT-U20M', place: 'Järvenpää', name: 'KJT Haukat U20', bg: '#10133D', color: '#F55F3F', seniorId: 'KJT', logo: T + 'j%C3%A4rvenp%C3%A4%C3%A4_kjt-haukat_a.png' },
  { id: 'SAPK-U20M', place: 'Savonlinna', name: 'SaPKo U20', bg: '#BA303A', color: '#FFFFFF', seniorId: 'SAPK', logo: T + 'savonlinna_sapko_a.png' },
  { id: 'HER-U20M', place: 'Kokkola', name: 'Hermes U20', bg: '#0A1857', color: '#717799', seniorId: 'HER', logo: T + 'kokkola_hermes_a.png' },
  { id: 'JYPA-U20M', place: 'Jyväskylä', name: 'JYP-Akatemia U20', bg: '#ED1C24', color: '#716A6C', seniorId: 'JYPA', logo: T + 'jyv%C3%A4skyl%C3%A4_jyp_a.png' },
  { id: 'VIIK-U20M', place: 'Vaasa', name: 'Viikingit U20', bg: '#0000E6', color: '#FE0102', seniorId: 'VIIK', logo: T + 'helsinki_viikingit_a.png' },
  { id: 'LAS-U20M', place: 'Oulu', name: 'Laser HT U20', bg: '#2E2F60', color: '#BE4B42', seniorId: 'LAS', logo: T + 'oulu_kiekko-laser_kkp_a.png' },
  { id: 'KOOV-U20M', place: 'Tampere', name: 'KOOVEE U20', bg: '#525442', color: '#D52B0F', seniorId: 'KOOV', logo: T + 'tampere_koovee_a.png' },
  { id: 'LEKI-U20M', place: 'Lempäälä', name: 'LeKi U20', bg: '#29405B', color: '#7992B2', seniorId: 'LEKI', logo: T + 'lemp%C3%A4%C3%A4l%C3%A4_leki_a.png' }
];

// U18 SM-sarja
export const u18Teams = [
  { id: 'TAP-U18', place: 'Tampere', name: 'Tappara U18', bg: '#0C2576', color: '#D45F21', seniorId: 'TAP', logo: T + 'tampere_tappara_b.png' },
  { id: 'ILK-U18', place: 'Tampere', name: 'Ilves U18', bg: '#FACF0E', color: '#2F2B24', seniorId: 'ILK', logo: T + 'tampere_ilves_b.png' },
  { id: 'HIFK-U18', place: 'Helsinki', name: 'HIFK U18', bg: '#082F76', color: '#DC1F30', seniorId: 'HIFK', logo: T + 'helsinki_hifk_b.png' },
  { id: 'JOK-U18', place: 'Helsinki', name: 'Jokerit U18', bg: '#C8102E', color: '#FFDD00', seniorId: 'JOK', logo: T + 'helsinki_jokerit_b.png' },
  { id: 'KAR-U18', place: 'Oulu', name: 'Kärpät U18', bg: '#131A1C', color: '#838162', seniorId: 'KAR', logo: T + 'oulu_k%C3%A4rp%C3%A4t_b.png' },
  { id: 'TPS-U18', place: 'Turku', name: 'TPS U18', bg: '#000000', color: '#969696', seniorId: 'TPS', logo: T + 'turku_tps_b.png' },
  { id: 'LUK-U18', place: 'Rauma', name: 'Lukko U18', bg: '#0055A5', color: '#FFFFFF', seniorId: 'LUK', logo: T + 'rauma_lukko_b.png' },
  { id: 'KAL-U18', place: 'Kuopio', name: 'KalPa U18', bg: '#DBA968', color: '#1D1D1B', seniorId: 'KAL', logo: T + 'kuopio_kalpa_b.png' },
  { id: 'PEL-U18', place: 'Lahti', name: 'Pelicans U18', bg: '#52C1EB', color: '#2F3B52', seniorId: 'PEL', logo: T + 'lahti_pelicans_b.png' },
  { id: 'KOO-U18', place: 'Kouvola', name: 'KooKoo U18', bg: '#B25E2A', color: '#231F20', seniorId: 'KOO', logo: T + 'kouvola_kookoo_b.png' },
  { id: 'HPK-U18', place: 'Hämeenlinna', name: 'HPK U18', bg: '#000000', color: '#D07338', seniorId: 'HPK', logo: T + 'h%C3%A4meenlinna_hpk_b.png' },
  { id: 'JYP-U18', place: 'Jyväskylä', name: 'JYP U18', bg: '#ED1C24', color: '#716A6C', seniorId: 'JYP', logo: T + 'jyv%C3%A4skyl%C3%A4_jyp_b.png' },
  { id: 'SAI-U18', place: 'Lappeenranta', name: 'SaiPa U18', bg: '#FFF700', color: '#131312', seniorId: 'SAI', logo: T + 'lappeenranta_saipa_b.png' },
  { id: 'JUK-U18', place: 'Mikkeli', name: 'Jukurit U18', bg: '#003471', color: '#FEFEFF', seniorId: 'JUK', logo: T + 'mikkeli_jukurit_b.png' },
  { id: 'SPO-U18', place: 'Vaasa', name: 'Vaasan Sport U18', bg: '#201E21', color: '#FFFFFF', seniorId: 'SPO', logo: T + 'vaasa_sport_b.png' },
  { id: 'ASS-U18', place: 'Pori', name: 'Ässät U18', bg: '#D81A33', color: '#181D1F', seniorId: 'ASS', logo: T + 'pori_%C3%A4ss%C3%A4t_b.png' },
  { id: 'AKH-U18', place: 'Espoo', name: 'Kiekko-Espoo U18', bg: '#003DA5', color: '#F7AD0E', seniorId: 'AKH', logo: T + 'kiekko-espoo_b.png' }
];

// U18 Mestis
export const u18mTeams = [
  { id: 'HER-U18M', place: 'Kokkola', name: 'Hermes U18', bg: '#0A1857', color: '#717799', seniorId: 'HER', logo: T + 'kokkola_hermes_b.png' },
  { id: 'IPK-U18M', place: 'Iisalmi', name: 'IPK U18', bg: '#070709', color: '#FFFFFF', seniorId: 'IPK', logo: T + 'iisalmi_ipk.png' },
  { id: 'JOKP-U18M', place: 'Joensuu', name: 'JoKP U18', bg: '#88162A', color: '#444246', seniorId: 'JOKP', logo: T + 'joensuu_jokipojat_b.png' },
  { id: 'KET-U18M', place: 'Imatra', name: 'Ketterä U18', bg: '#F70000', color: '#FFFFFF', seniorId: 'KET', logo: T + 'imatra_ketter%C3%A4.png' },
  { id: 'KEU-U18M', place: 'Keuruu', name: 'KeuPa HT U18', bg: '#114E78', color: '#E80309', seniorId: 'KEU', logo: T + 'keuruu_keupa_ht.png' },
  { id: 'KVA-U18M', place: 'Vantaa', name: 'Kiekko-Vantaa U18', bg: '#201C1C', color: '#B6A186', seniorId: 'KVA', logo: T + 'kiekko-vantaa_b.png' },
  { id: 'ROK-U18M', place: 'Rovaniemi', name: 'RoKi U18', bg: '#0A0F17', color: '#FFFFFF', seniorId: 'ROK', logo: T + 'rovaniemi_roki_b.png' },
  { id: 'TUTO-U18M', place: 'Turku', name: 'TUTO Hockey U18', bg: '#3D48A2', color: '#DB1A21', seniorId: 'TUTO', logo: T + 'turku_tuto_b.png' },
  { id: 'SAPK-U18M', place: 'Savonlinna', name: 'SaPKo U18', bg: '#BA303A', color: '#FFFFFF', seniorId: 'SAPK', logo: T + 'savonlinna_sapko_b.png' },
  { id: 'LAS-U18M', place: 'Oulu', name: 'Laser HT U18', bg: '#2E2F60', color: '#BE4B42', seniorId: 'LAS', logo: T + 'oulu_kiekko-laser_kkp_b.png' },
  { id: 'KOOV-U18M', place: 'Tampere', name: 'KOOVEE U18', bg: '#525442', color: '#D52B0F', seniorId: 'KOOV', logo: T + 'tampere_koovee_b.png' },
  { id: 'LEKI-U18M', place: 'Lempäälä', name: 'LeKi U18', bg: '#29405B', color: '#7992B2', seniorId: 'LEKI', logo: T + 'lemp%C3%A4%C3%A4l%C3%A4_leki_b.png' }
];

// Metal Ligaen
export const metalTeams = [
  { id: 'AAL', place: 'Aalborg', name: 'Aalborg Pirates', bg: '#061C32', color: '#861D2F', rival: 'FWH', logo: T + 'aalborg_pirates.png' },
  { id: 'ESB', place: 'Esbjerg', name: 'Esbjerg Energy', bg: '#222F50', color: '#FFCA34', rival: 'SON', logo: T + 'esbjerg_energy.png' },
  { id: 'FWH', place: 'Frederikshavn', name: 'Frederikshavn White Hawks', bg: '#2E232A', color: '#976542', rival: 'AAL', logo: T + 'frederikshavn_white_hawks.png' },
  { id: 'HLV', place: 'Herlev', name: 'Herlev Eagles', bg: '#231F20', color: '#CAB047', rival: 'RUN', logo: T + 'herlev_eagles.png' },
  { id: 'HBF', place: 'Herning', name: 'Herning Blue Fox', bg: '#0B2A4F', color: '#0C549C', rival: 'ESB', logo: T + 'herning_blue_fox.png' },
  { id: 'ODB', place: 'Odense', name: 'Odense Bulldogs', bg: '#16301F', color: '#B76A33', logo: T + 'odense_bulldogs.png' },
  { id: 'RMB', place: 'Rødovre', name: 'Rødovre Mighty Bulls', bg: '#110B13', color: '#6D5559', rival: 'HLV', logo: T + 'r%C3%B8dovre_mighty_bulls.png' },
  { id: 'RUN', place: 'Hørsholm', name: 'Rungsted Seier Capital', bg: '#034284', color: '#B32D48', rival: 'HLV', logo: T + 'rungsted_ishockey.png' },
  { id: 'SON', place: 'Vojens', name: 'SønderjyskE', bg: '#374484', color: '#FFFFFF', rival: 'ESB', logo: T + 's%C3%B8nderjyske_ishockey.png' }
];

// Danish 1st Division
export const den1Teams = [
  { id: 'AAL-D1', place: 'Aalborg', name: 'Aalborg IK', bg: '#DA251D', color: '#FFFFFF', logo: T + 'aalborg_ik.png' },
  { id: 'ESB-D1', place: 'Esbjerg', name: 'Esbjerg IK', bg: '#0049FF', color: '#FDFEE7', logo: T + 'esbjerg_ik.png' },
  { id: 'FWH-D1', place: 'Frederikshavn', name: 'Frederikshavn IK', bg: '#2E232A', color: '#976542', logo: T + 'frederikshavn_ik.png' },
  { id: 'GEN-D1', place: 'Gentofte', name: 'Gentofte Stars', bg: '#FF4B00', color: '#B7A09C', logo: T + 'gentofte_stars.png' },
  { id: 'HLV-D1', place: 'Herlev', name: 'Herlev IK', bg: '#231F20', color: '#CAB047', logo: T + 'herlev_eagles.png' },
  { id: 'HBF-D1', place: 'Herning', name: 'Herning IK', bg: '#060638', color: '#FDCC0B', logo: T + 'herning_ik.png' },
  { id: 'HVI-D1', place: 'Hvidovre', name: 'Hvidovre IK', bg: '#005596', color: '#718BB5', logo: T + 'hvidovre_ik.png' },
  { id: 'ODB-D1', place: 'Odense', name: 'Odense IK', bg: '#E90328', color: '#019D36', logo: T + 'odense_ik.png' },
  { id: 'RMB-D1', place: 'Rødovre', name: 'Rødovre SIK', bg: '#C5B0B2', color: '#D10F19', logo: T + 'r%C3%B8dovre_sik.png' },
  { id: 'RUN-D1', place: 'Hørsholm', name: 'Rungsted IK', bg: '#034284', color: '#B32D48', logo: T + 'rungsted_ishockey.png' }
];

// Denmark U20
export const denu20Teams = [
  { id: 'AAL-DK20', place: 'Aalborg', name: 'Aalborg IK U20', bg: '#EC1B23', color: '#FFFFFF', seniorId: 'AAL', logo: T + 'aalborg_ik_u20.png' },
  { id: 'ESB-DK20', place: 'Esbjerg', name: 'Esbjerg IK U20', bg: '#0246FF', color: '#F2FD45', seniorId: 'ESB', logo: T + 'esbjerg_ik_u20.png' },
  { id: 'FWH-DK20', place: 'Frederikshavn', name: 'Frederikshavn IK U20', bg: '#2C2227', color: '#956644', seniorId: 'FWH', logo: T + 'frederikshavn_ik_u20.png' },
  { id: 'GEN-DK20', place: 'Gentofte', name: 'Gentofte Stars U20', bg: '#002A5F', color: '#A26E2B', seniorId: 'GEN', logo: T + 'gentofte_stars_u20.png' },
  { id: 'HLV-DK20', place: 'Herlev', name: 'Herlev IK U20', bg: '#010725', color: '#FECB01', seniorId: 'HLV', logo: T + 'herlev_ik_u20.png' },
  { id: 'HBF-DK20', place: 'Herning', name: 'Herning IK U20', bg: '#FECB02', color: '#1E1A34', seniorId: 'HBF', logo: T + 'herning_ik_u20.png' },
  { id: 'HVI-DK20', place: 'Hvidovre', name: 'Hvidovre IK U20', bg: '#005696', color: '#898AB1', seniorId: 'HVI', logo: T + 'hvidovre_ik_u20.png' },
  { id: 'ODB-DK20', place: 'Odense', name: 'Odense IK U20', bg: '#019D37', color: '#E30427', seniorId: 'ODB', logo: T + 'odense_ik_u20.png' },
  { id: 'RMB-DK20', place: 'Rødovre', name: 'Rødovre SIK U20', bg: '#A62124', color: '#C9BDBD', seniorId: 'RMB', logo: T + 'r%C3%B8dovre_sik_u20.png' },
  { id: 'RUN-DK20', place: 'Hørsholm', name: 'Rungsted IK U20', bg: '#2C79B7', color: '#FFFFFF', seniorId: 'RUN', logo: T + 'rungsted_ik_u20.png' },
  { id: 'SON-DK20', place: 'Vojens', name: 'SønderjyskE U20', bg: '#374484', color: '#FFFFFF', seniorId: 'SON', logo: T + 's%C3%B8nderjyske_ishockey.png' }
];

// Denmark U18
export const denu18Teams = [
  { id: 'AAL-DK18', place: 'Aalborg', name: 'Aalborg IK U18', bg: '#EC1B23', color: '#FFFFFF', seniorId: 'AAL', logo: T + 'aalborg_ik_u17.png' },
  { id: 'ESB-DK18', place: 'Esbjerg', name: 'Esbjerg IK U18', bg: '#0246FF', color: '#F2FD45', seniorId: 'ESB', logo: T + 'esbjerg_ik_u17.png' },
  { id: 'FWH-DK18', place: 'Frederikshavn', name: 'Frederikshavn IK U18', bg: '#2C2227', color: '#956644', seniorId: 'FWH', logo: T + 'frederikshavn_ik_u17.png' },
  { id: 'GEN-DK18', place: 'Gentofte', name: 'Gentofte Stars U18', bg: '#002A5F', color: '#A26E2B', seniorId: 'GEN', logo: T + 'gentofte_stars_u17.png' },
  { id: 'HLV-DK18', place: 'Herlev', name: 'Herlev IK U18', bg: '#010725', color: '#FECB01', seniorId: 'HLV', logo: T + 'herlev_ik_u17.png' },
  { id: 'HBF-DK18', place: 'Herning', name: 'Herning IK U18', bg: '#FECB02', color: '#1E1A34', seniorId: 'HBF', logo: T + 'herning_ik_u17.png' },
  { id: 'HVI-DK18', place: 'Hvidovre', name: 'Hvidovre IK U18', bg: '#005696', color: '#898AB1', seniorId: 'HVI', logo: T + 'hvidovre_ik_u17.png' },
  { id: 'ODB-DK18', place: 'Odense', name: 'Odense IK U18', bg: '#019F37', color: '#E90328', seniorId: 'ODB', logo: T + 'odense_ik_u18.png' },
  { id: 'RMB-DK18', place: 'Rødovre', name: 'Rødovre SIK U18', bg: '#A62124', color: '#C9BDBD', seniorId: 'RMB', logo: T + 'r%C3%B8dovre_sik_u17.png' },
  { id: 'RUN-DK18', place: 'Hørsholm', name: 'Rungsted IK U18', bg: '#2C79B7', color: '#FFFFFF', seniorId: 'RUN', logo: T + 'rungsted_ik_u17.png' },
  { id: 'SON-DK18', place: 'Vojens', name: 'SønderjyskE U18', bg: '#374484', color: '#FFFFFF', seniorId: 'SON', logo: T + 's%C3%B8nderjyske_ishockey.png' }
];

// EliteHockey Ligaen
export const ehlTeams = [
  { id: 'FRA', place: 'Asker', name: 'Frisk Asker', bg: '#272322', color: '#B3A494', rival: 'STJ', logo: T + 'frisk_asker_hockey.png' },
  { id: 'LIK', place: 'Lillehammer', name: 'Lillehammer IK', bg: '#054B88', color: '#FFFFFF', rival: 'STO', logo: T + 'lillehammer_ik.png' },
  { id: 'LOR', place: 'Lørenskog', name: 'Lørenskog IK', bg: '#243C71', color: '#FFFFFF', rival: 'VIF', logo: T + 'l%C3%B8renskog_ik.png' },
  { id: 'NAR', place: 'Narvik', name: 'Narvik IK', bg: '#0E365A', color: '#407CA2', logo: T + 'narvik_hockey.png' },
  { id: 'NID', place: 'Trondheim', name: 'Nidaros Hockey', bg: '#221E20', color: '#4D6E79', logo: T + 'nidaros_hockey.png' },
  { id: 'SPA', place: 'Sarpsborg', name: 'Sparta Sarpsborg', bg: '#05365D', color: '#D7B76E', rival: 'STJ', logo: T + 'sparta_sarpsborg.png' },
  { id: 'STV', place: 'Stavanger', name: 'Stavanger Oilers', bg: '#0D0606', color: '#5B4E1B', rival: 'STO', logo: T + 'stavanger_oilers.png' },
  { id: 'STJ', place: 'Fredrikstad', name: 'Stjernen', bg: '#CB2127', color: '#FFFFFF', rival: 'SPA', logo: T + 'stjernen_hockey.png' },
  { id: 'STO', place: 'Hamar', name: 'Storhamar', bg: '#22985D', color: '#95908F', rival: 'LIK', logo: T + 'storhamar_hockey.png' },
  { id: 'VIF', place: 'Oslo', name: 'Vålerenga', bg: '#262989', color: '#C29BB4', rival: 'LOR', logo: T + 'v%C3%A5lerenga_if.png' }
];

// HockeyLiga1
export const nor1Teams = [
  { id: 'COM', place: 'Halden', name: 'Comet Halden', bg: '#FFEC5B', color: '#00A762', logo: T + 'halden_comet.png' },
  { id: 'FUR', place: 'Oslo', name: 'Furuset', bg: '#00458C', color: '#8FA1B5', logo: T + 'furuset.png' },
  { id: 'GRU', place: 'Oslo', name: 'Grüner', bg: '#342B7C', color: '#F6E1B2', logo: T + 'gr%C3%BCner.png' },
  { id: 'HAS', place: 'Oslo', name: 'Hasle-Løren', bg: '#01498E', color: '#FEFFFE', logo: T + 'hasle_l%C3%B8ren.png' },
  { id: 'JUT', place: 'Bærum', name: 'Jutul', bg: '#1A7351', color: '#D0373E', logo: '/img/crests/jutul.png' },
  { id: 'MAN', place: 'Oslo', name: 'Manglerud Star', bg: '#F9E21E', color: '#14894D', logo: T + 'manglerud_star.png' },
  { id: 'RIN', place: 'Hønefoss', name: 'Ringerike Panthers', bg: '#1A181A', color: '#8D8A7D', logo: T + 'ringerike_ihk_panthers.png' },
  { id: 'SKI', place: 'Ski', name: 'Ski IL', bg: '#0E4385', color: '#FFCD0A', logo: '/img/crests/ski_il.png' },
  { id: 'TON', place: 'Tønsberg', name: 'Tønsberg Vikings', bg: '#AB827E', color: '#3B3735', logo: T + 't%C3%B8nsberg_vikings.png' },
  { id: 'KON', place: 'Kongsvinger', name: 'Kongsvinger Knights', bg: '#3A1E21', color: '#E1212C', logo: T + 'kongsvinger_knights.png' }
];

// Norway U20
export const noru20Teams = [
  { id: 'FRA-NO20', place: 'Asker', name: 'Frisk Asker U20', bg: '#272322', color: '#B3A494', seniorId: 'FRA', logo: T + 'frisk_asker_u20.png' },
  { id: 'LIK-NO20', place: 'Lillehammer', name: 'Lillehammer IK U20', bg: '#355E93', color: '#FFFFFF', seniorId: 'LIK', logo: T + 'lillehammer_ik_u20.png' },
  { id: 'LOR-NO20', place: 'Lørenskog', name: 'Lørenskog IK U20', bg: '#253A6F', color: '#FFFFFF', seniorId: 'LOR', logo: T + 'l%C3%B8renskog_ik_u20.png' },
  { id: 'NID-NO20', place: 'Trondheim', name: 'Nidaros Hockey U20', bg: '#221E20', color: '#4D6E79', seniorId: 'NID', logo: T + 'nidaros_hockey.png' },
  { id: 'SPA-NO20', place: 'Sarpsborg', name: 'Sparta Sarpsborg U20', bg: '#897C65', color: '#161C27', seniorId: 'SPA', logo: T + 'sparta_sarpsborg_u20.png' },
  { id: 'STV-NO20', place: 'Stavanger', name: 'Stavanger Oilers U20', bg: '#1B1C20', color: '#D7B906', seniorId: 'STV', logo: T + 'stavanger_oilers_u20.png' },
  { id: 'STJ-NO20', place: 'Fredrikstad', name: 'Stjernen U20', bg: '#CD2128', color: '#FFFFFF', seniorId: 'STJ', logo: T + 'stjernen_hockey_u20.png' },
  { id: 'STO-NO20', place: 'Hamar', name: 'Storhamar U20', bg: '#326533', color: '#B43734', seniorId: 'STO', logo: T + 'storhamar_u20.png' },
  { id: 'VIF-NO20', place: 'Oslo', name: 'Vålerenga U20', bg: '#262989', color: '#C29BB4', seniorId: 'VIF', logo: T + 'v%C3%A5lerenga_if_u20.png' },
  { id: 'MAN-NO20', place: 'Oslo', name: 'Manglerud Star U20', bg: '#009C59', color: '#FFFFFF', seniorId: 'MAN', logo: T + 'manglerud_star_u20.png' },
  { id: 'FUR-NO20', place: 'Oslo', name: 'Furuset U20', bg: '#00458C', color: '#8FA1B5', seniorId: 'FUR', logo: T + 'furuset.png' }
];

// Norway U18
export const noru18Teams = [
  { id: 'FRA-NO18', place: 'Asker', name: 'Frisk Asker U18', bg: '#928576', color: '#161419', seniorId: 'FRA', logo: T + 'if_frisk_asker_tigers_u18.png' },
  { id: 'LIK-NO18', place: 'Lillehammer', name: 'Lillehammer IK U18', bg: '#355E93', color: '#FFFFFF', seniorId: 'LIK', logo: T + 'lillehammer_ik_u18.png' },
  { id: 'LOR-NO18', place: 'Lørenskog', name: 'Lørenskog IK U18', bg: '#253A6F', color: '#FFFFFF', seniorId: 'LOR', logo: T + 'l%C3%B8renskog_ik_u18.png' },
  { id: 'NID-NO18', place: 'Trondheim', name: 'Nidaros Hockey U18', bg: '#221E20', color: '#4D6E79', seniorId: 'NID', logo: T + 'nidaros_hockey_u18.png' },
  { id: 'SPA-NO18', place: 'Sarpsborg', name: 'Sparta Sarpsborg U18', bg: '#05365D', color: '#D7B76E', seniorId: 'SPA', logo: T + 'sparta_sarpsborg_warriors_u18.png' },
  { id: 'STV-NO18', place: 'Stavanger', name: 'Stavanger Oilers U18', bg: '#1B1C20', color: '#D7B906', seniorId: 'STV', logo: T + 'stavanger_oilers_u18.png' },
  { id: 'STJ-NO18', place: 'Fredrikstad', name: 'Stjernen U18', bg: '#CD2128', color: '#FFFFFF', seniorId: 'STJ', logo: T + 'stjernen_hockey_u18.png' },
  { id: 'STO-NO18', place: 'Hamar', name: 'Storhamar U18', bg: '#22985D', color: '#95908F', seniorId: 'STO', logo: T + 'storhamar_dragons_u18.png' },
  { id: 'VIF-NO18', place: 'Oslo', name: 'Vålerenga U18', bg: '#262989', color: '#C29BB4', seniorId: 'VIF', logo: T + 'v%C3%A5lerenga_if_u18.png' },
  { id: 'MAN-NO18', place: 'Oslo', name: 'Manglerud Star U18', bg: '#009C59', color: '#FFFFFF', seniorId: 'MAN', logo: T + 'manglerud_star_u18.png' },
  { id: 'FUR-NO18', place: 'Oslo', name: 'Furuset U18', bg: '#00448B', color: '#9CA8B8', seniorId: 'FUR', logo: T + 'furuset_u18.png' }
];

// Swiss League
export const slTeams = [
  { id: 'OLT', place: 'Olten', name: 'EHC Olten', bg: '#22221D', color: '#B6BBB2', logo: T + 'ehc_olten.png' },
  { id: 'ARO', place: 'Arosa', name: 'EHC Arosa', bg: '#004CA0', color: '#9EA474', logo: T + 'ehc_arosa.png' },
  { id: 'GCK', place: 'Küsnacht', name: 'GCK Lions', bg: '#0163AC', color: '#FFFFFF', logo: T + 'gck_lions.png' },
  { id: 'BAS', place: 'Basel', name: 'EHC Basel', bg: '#000000', color: '#9A0D1B', logo: T + 'ehc_basel.png' },
  { id: 'WIN', place: 'Winterthur', name: 'EHC Winterthur', bg: '#E0162A', color: '#2A0A0D', logo: T + 'ehc_winterthur.png' },
  { id: 'BEL', place: 'Bellinzona', name: 'GDT Bellinzona Snakes', bg: '#EB8383', color: '#FFE6E6', logo: T + 'gdt_bellinzona.png' },
  { id: 'LCF', place: 'La Chaux-de-Fonds', name: 'HC La Chaux-de-Fonds', bg: '#0C3F75', color: '#BEB18C', logo: T + 'hc_la_chaux-de-fonds.png' },
  { id: 'SIE', place: 'Sierre', name: 'HC Sierre', bg: '#FFFF01', color: '#FD1812', rival: 'VIS', logo: T + 'hc_sierre.png' },
  { id: 'VIS', place: 'Visp', name: 'EHC Visp', bg: '#C40B0D', color: '#3F1613', rival: 'SIE', logo: T + 'ehc_visp.png' },
  { id: 'CHU', place: 'Chur', name: 'EHC Chur', bg: '#FF0505', color: '#050505', logo: T + 'ehc_chur.png' }
];

// DEL2
export const del2Teams = [
  { id: 'DEG', place: 'Düsseldorf', name: 'Düsseldorfer EG', bg: '#DE242C', color: '#FFFFFF', rival: 'KEV', logo: T + 'd%C3%BCsseldorfer_eg.png' },
  { id: 'LAN', place: 'Landshut', name: 'EV Landshut', bg: '#D41614', color: '#FFFFFF', logo: T + 'ev_landshut.png' },
  { id: 'REG', place: 'Regensburg', name: 'Eisbären Regensburg', bg: '#2C1E1F', color: '#A39E9E', logo: T + 'regensburg_eisb%C3%A4ren.png' },
  { id: 'KAS', place: 'Kassel', name: 'Kassel Huskies', bg: '#091D3A', color: '#9D9293', rival: 'BNA', logo: T + 'ec_kassel_huskies.png' },
  { id: 'DRE', place: 'Dresden', name: 'Dresdner Eislöwen', bg: '#0C8FE8', color: '#000000', rival: 'LAU', logo: T + 'dresdner_eisl%C3%B6wen.png' },
  { id: 'ROS', place: 'Rosenheim', name: 'Starbulls Rosenheim', bg: '#0D0B0C', color: '#3D524E', logo: T + 'rosenheim_starbulls.png' },
  { id: 'LAU', place: 'Weißwasser', name: 'Lausitzer Füchse', bg: '#C59F80', color: '#D2071F', rival: 'DRE', logo: T + 'lausitzer_f%C3%BCchse.png' },
  { id: 'WEI', place: 'Weiden', name: 'Blue Devils Weiden', bg: '#ADBDCE', color: '#4E2142', logo: T + 'weiden_blue_devils.png' },
  { id: 'MEM', place: 'Memmingen', name: 'ECDC Memmingen', bg: '#E20510', color: '#650607', logo: T + 'ecdc_memmingen_indians.png' },
  { id: 'RAV', place: 'Ravensburg', name: 'Ravensburg Towerstars', bg: '#184086', color: '#D21416', logo: T + 'ravensburg_towerstars.png' },
  { id: 'CRI', place: 'Crimmitschau', name: 'Eispiraten Crimmitschau', bg: '#CC322D', color: '#202021', logo: T + 'crimmitschau_eispiraten.png' },
  { id: 'FRE', place: 'Freiburg', name: 'EHC Freiburg', bg: '#1A2033', color: '#5D5061', logo: T + 'ehc_freiburg_w%C3%B6lfe.png' },
  { id: 'BIE', place: 'Bietigheim', name: 'Bietigheim Steelers', bg: '#1B7959', color: '#7D7D7D', logo: T + 'bietigheim_steelers.png' },
  { id: 'BNA', place: 'Bad Nauheim', name: 'EC Bad Nauheim', bg: '#1A1A18', color: '#C9B5B5', rival: 'KAS', logo: T + 'ec_bad_nauheim.png' }
];

// Alps Hockey League
export const alpsTeams = [
  { id: 'KIT', place: 'Kitzbühel', name: 'EC Die Adler Kitzbühel', bg: '#005397', color: '#FFF607', logo: T + 'ec_kitzb%C3%BChel.png' },
  { id: 'KACF', place: 'Klagenfurt', name: 'EC-KAC Future Team', bg: '#B9242E', color: '#FFFFFF', logo: T + 'ec-kac_ii.png' },
  { id: 'ZEL', place: 'Zell am See', name: 'EK Die Zeller Eisbären', bg: '#0C2454', color: '#FFE100', logo: T + 'ek_zeller_eisb%C3%A4ren.png' },
  { id: 'ASI', place: 'Asiago', name: 'Asiago Hockey', bg: '#4A3C27', color: '#C58A32', logo: T + 'asiago_hockey.png' },
  { id: 'GHE', place: 'Ortisei', name: 'HC Gherdëina', bg: '#F2060F', color: '#2E3B6B', logo: T + 'hc_gherd%C3%ABina.png' },
  { id: 'MER', place: 'Merano', name: 'HC Meran/o', bg: '#CFC093', color: '#302D2D', logo: T + 'hc_meran.png' },
  { id: 'JES', place: 'Jesenice', name: 'HDD Jesenice', bg: '#FFFFFF', color: '#000000', logo: T + 'hk_jesenice.png' },
  { id: 'UNT', place: 'Neumarkt', name: 'Hockey Unterland Cavaliers', bg: '#46607A', color: '#0C2454', logo: T + 'hc_unterland.png' },
  { id: 'SIS', place: 'Sisak', name: 'KHL Sisak', bg: '#204E48', color: '#24A48A', logo: T + 'khl_sisak.png' },
  { id: 'RBJ', place: 'Salzburg', name: 'Red Bull Hockey Juniors', bg: '#8E637F', color: '#AD1546', logo: T + 'red_bull_hockey_juniors.png' },
  { id: 'RIT', place: 'Ritten', name: 'Rittner Buam', bg: '#5E1010', color: '#FFFFFF', logo: T + 'rittner_buam.png' },
  { id: 'COR', place: 'Cortina', name: 'SG Cortina', bg: '#32336D', color: '#EFCD3A', logo: T + 'sg_cortina.png' },
  { id: 'WIP', place: 'Sterzing', name: 'Wipptal Broncos', bg: '#0A3D7B', color: '#021524', logo: T + 'wsv_sterzing_broncos.png' }
];

// Ligue Magnus
export const magnusTeams = [
  { id: 'AMI', place: 'Amiens', name: 'Gothiques d’Amiens', bg: '#2A2E35', color: '#E40C0C', logo: T + 'amiens_gothiques.png' },
  { id: 'ANG', place: 'Angers', name: 'Ducs d’Angers', bg: '#141434', color: '#69606F', logo: T + 'angers_ducs.png' },
  { id: 'ANT', place: 'Anglet', name: 'Hormadi d’Anglet', bg: '#050708', color: '#CFD0D1', rival: 'BDX', logo: T + 'anglet_hormadi.png' },
  { id: 'BDX', place: 'Bordeaux', name: 'Boxers de Bordeaux', bg: '#23201E', color: '#8B8B8A', rival: 'ANT', logo: T + 'bordeaux_boxers.png' },
  { id: 'BRI', place: 'Briançon', name: 'Diables Rouges de Briançon', bg: '#412022', color: '#DF2027', rival: 'GAP', logo: T + 'brian%C3%A7on_diables_rouges.png' },
  { id: 'CER', place: 'Cergy-Pontoise', name: 'Jokers de Cergy-Pontoise', bg: '#36331E', color: '#779883', logo: T + 'cergy-pontoise_jokers.png' },
  { id: 'CHA', place: 'Chamonix', name: 'Pionniers de Chamonix', bg: '#172246', color: '#FFFFFF', logo: T + 'chamonix_chamois.png' },
  { id: 'GAP', place: 'Gap', name: 'Rapaces de Gap', bg: '#242122', color: '#505A62', rival: 'BRI', logo: T + 'gap_rapaces.png' },
  { id: 'GRE', place: 'Grenoble', name: 'Brûleurs de Loups de Grenoble', bg: '#0E151B', color: '#D48B2F', rival: 'ROU', logo: T + 'grenoble_br%C3%BBleurs_de_loups.png' },
  { id: 'MAR', place: 'Marseille', name: 'Spartiates de Marseille', bg: '#01010A', color: '#D5DCE0', rival: 'NIC', logo: T + 'marseille_spartiates.png' },
  { id: 'NIC', place: 'Nice', name: 'Aigles de Nice', bg: '#1D1F1D', color: '#A7857D', rival: 'MAR', logo: T + 'nice_aigles.png' },
  { id: 'ROU', place: 'Rouen', name: 'Dragons de Rouen', bg: '#231F0F', color: '#B7A05A', rival: 'GRE', logo: T + 'rouen_dragons.png' }
];

// Elite Ice Hockey League
export const eihlTeams = [
  { id: 'BEL', city: 'Belfast', name: 'Giants', bg: '#154C57', color: '#FFFFFF', logo: T + 'belfast_giants.png' },
  { id: 'CAR', city: 'Cardiff', name: 'Devils', bg: '#1A0607', color: '#A21B23', logo: T + 'cardiff_devils.png' },
  { id: 'COV', city: 'Coventry', name: 'Blaze', bg: '#153452', color: '#849BAE', logo: T + 'coventry_blaze.png' },
  { id: 'DUN', city: 'Dundee', name: 'Stars', bg: '#002B55', color: '#FFFFFF', rival: 'FIF', logo: T + 'dundee_stars.png' },
  { id: 'FIF', city: 'Fife', name: 'Flyers', bg: '#2F4A91', color: '#FFFFFF', rival: 'DUN', logo: T + 'fife_flyers.png' },
  { id: 'GLA', city: 'Glasgow', name: 'Clan', bg: '#07050D', color: '#3E335E', rival: 'FIF', logo: T + 'glasgow_clan.png' },
  { id: 'GUI', city: 'Guildford', name: 'Flames', bg: '#580E25', color: '#95786D', logo: T + 'guildford_flames.png' },
  { id: 'MAN', city: 'Manchester', name: 'Storm', bg: '#54246C', color: '#FFE100', rival: 'SHE', logo: T + 'manchester_storm.png' },
  { id: 'NOT', city: 'Nottingham', name: 'Panthers', bg: '#201B18', color: '#575D58', rival: 'SHE', logo: T + 'nottingham_panthers.png' },
  { id: 'SHE', city: 'Sheffield', name: 'Steelers', bg: '#1F1E1D', color: '#989190', rival: 'NOT', logo: T + 'sheffield_steelers.png' }
];

// Supreme Hockey League
export const vhlTeams = [
  { id: 'DSP', place: 'St. Petersburg', name: 'Dynamo St. Petersburg', bg: '#1B3C72', color: '#91A1BA', rival: 'SKAN', logo: T + 'st__petersburg_dynamo.png' },
  { id: 'SKAN', place: 'St. Petersburg', name: 'SKA-Neva', bg: '#D76447', color: '#FFFFFF', rival: 'DSP', logo: T + 'st__petersburg_ska-neva.png' },
  { id: 'KHV', place: 'Voskresensk', name: 'Khimik Voskresensk', bg: '#0193DF', color: '#FCF800', logo: T + 'mhc_khimik_voskresensk.png' },
  { id: 'RYA', place: 'Ryazan', name: 'HC Ryazan', bg: '#09254E', color: '#60809E', logo: T + 'hk_ryazan.png' },
  { id: 'RUB', place: 'Tyumen', name: 'Rubin Tyumen', bg: '#1C1D1B', color: '#AE1740', logo: T + 'tyumen_rubin.png' },
  { id: 'TOG', place: 'Nizhny Novgorod', name: 'Torpedo-Gorky Nizhny Novgorod', bg: '#233C70', color: '#CE112E', logo: T + 'nizhny_novgorod_torpedo-gorky.png' },
  { id: 'NEF', place: 'Almetyevsk', name: 'Neftyanik Almetyevsk', bg: '#141213', color: '#FFFFFF', logo: T + 'almetievsk_neftyanik.png' },
  { id: 'YUG', place: 'Khanty-Mansiysk', name: 'Yugra Khanty-Mansiysk', bg: '#051635', color: '#134379', logo: T + 'khanty-mansiysk_yugra.png' },
  { id: 'ZVE', place: 'Moscow', name: 'Zvezda Moscow', bg: '#CF9EAB', color: '#834462', logo: T + 'zvezda.png' },
  { id: 'IZH', place: 'Izhevsk', name: 'Izhstal Izhevsk', bg: '#E8232B', color: '#443088', logo: T + 'izhevsk_izhstal.png' },
  { id: 'MOL', place: 'Perm', name: 'Molot Perm', bg: '#000000', color: '#2F2F2F', logo: T + 'perm_molot.png' },
  { id: 'DIZ', place: 'Penza', name: 'Dizel Penza', bg: '#000000', color: '#FDD427', logo: T + 'penza_dizel.png' },
  { id: 'BUR', place: 'Voronezh', name: 'Buran Voronezh', bg: '#0D3669', color: '#99ACC7', logo: T + 'voronezh_buran.png' },
  { id: 'GOR', place: 'Verkhnyaya Pyshma', name: 'Gornyak-UGMK', bg: '#0C0C0E', color: '#FFFFFF', logo: T + 'ugmk_gornyak.png' },
  { id: 'MNK', place: 'Novokuznetsk', name: 'Metallurg Novokuznetsk', bg: '#000000', color: '#B31F24', logo: T + 'novokuznetsk_metallurg.png' },
  { id: 'TOR', place: 'Neftekamsk', name: 'Toros Neftekamsk', bg: '#8EABD1', color: '#FCFEFC', logo: T + 'neftekamsk_toros.png' },
  { id: 'SOK', place: 'Krasnoyarsk', name: 'Sokol Krasnoyarsk', bg: '#2E2643', color: '#9F98A3', logo: T + 'krasnoyarsk_sokol.png' },
  { id: 'CHM', place: 'Chelyabinsk', name: 'Chelmet Chelyabinsk', bg: '#FFFFFF', color: '#000000', logo: T + 'chelyabinsk_chelmet.png' },
  { id: 'BAR', place: 'Kazan', name: 'Bars Kazan', bg: '#317C3F', color: '#978584', logo: T + 'kazan_bars.png' },
  { id: 'ZAU', place: 'Kurgan', name: 'Zauralie Kurgan', bg: '#9DA9B4', color: '#051E42', logo: T + 'kurgan_zauralie.png' },
  { id: 'ROS', place: 'Rostov', name: 'HC Rostov', bg: '#BEA5A5', color: '#332928', logo: T + 'hk_rostov.png' },
  { id: 'KRS', place: 'Moscow', name: 'Krylya Sovetov Moscow', bg: '#142882', color: '#AC98B6', logo: T + 'moscow_mhk_krylia_sovetov.png' },
  { id: 'YER', place: 'Angarsk', name: 'Yermak Angarsk', bg: '#1B1A19', color: '#B2B2B0', logo: T + 'angarsk_yermak.png' },
  { id: 'OMK', place: 'Omsk', name: 'Omskie Krylia', bg: '#1A0A02', color: '#BEAF9B', logo: T + 'omskie_krylia.png' },
  { id: 'TAM', place: 'Tambov', name: 'HC Tambov', bg: '#050505', color: '#898989', logo: T + 'hk_tambov.png' },
  { id: 'AKM', place: 'Tula', name: 'AKM Tula', bg: '#1B2A52', color: '#A0959E', logo: T + 'tula_region_akm.png' }
];

// Junior Hockey League
export const mhlTeams = [
  { id: 'SKA-M', place: 'St. Petersburg', name: 'SKA-1946', bg: '#DB2B3B', color: '#3D3362', conf: 'West', seniorId: 'SKA', logo: T + 'st__petersburg_ska-1946.png' },
  { id: 'CSKA-M', place: 'Moscow', name: 'Krasnaya Armiya', bg: '#9E6173', color: '#D4222D', conf: 'West', seniorId: 'CSKA', logo: T + 'moscow_krasnaya_armiya.png' },
  { id: 'LOK-M', place: 'Yaroslavl', name: 'Loko Yaroslavl', bg: '#1C3064', color: '#FFFFFF', conf: 'West', seniorId: 'LOK', logo: T + 'yaroslavl_loko.png' },
  { id: 'DYN-M', place: 'Moscow', name: 'MHC Dynamo Moscow', bg: '#002659', color: '#DDDEE1', conf: 'West', seniorId: 'DYN', logo: T + 'moscow_mhk_dynamo.png' },
  { id: 'SPA-M', place: 'Moscow', name: 'MHC Spartak Moscow', bg: '#EE3125', color: '#FFFFFF', conf: 'West', seniorId: 'SPA', logo: T + 'moscow_mhk_spartak.png' },
  { id: 'VIT-M', place: 'Chekhov', name: 'Russkie Vityazi', bg: '#CEA474', color: '#C91E29', conf: 'West', logo: T + 'podolsk_russkie_vityazi.png' },
  { id: 'ALM-M', place: 'Cherepovets', name: 'Almaz Cherepovets', bg: '#2A2E35', color: '#FFE600', conf: 'West', seniorId: 'SEV', logo: T + 'cherepovets_almaz.png' },
  { id: 'ATL-M', place: 'Mytishchi', name: 'Atlant Mytishchi', bg: '#052442', color: '#767E81', conf: 'West', logo: T + 'mytishchi_atlant.png' },
  { id: 'CHA-M', place: 'Nizhny Novgorod', name: 'Chaika Nizhny Novgorod', bg: '#B6A3B5', color: '#D3343A', conf: 'West', seniorId: 'TOR', logo: T + 'nizhny_novgorod_chaika.png' },
  { id: 'KAP-M', place: 'Stupino', name: 'Kapitan Stupino', bg: '#ED1D21', color: '#57699E', conf: 'West', logo: T + 'stupino_kapitan.png' },
  { id: 'SKV-M', place: 'St. Petersburg', name: 'SKA-Varyagi', bg: '#14467A', color: '#798DA9', conf: 'West', logo: T + 'ska-varyagi.png' },
  { id: 'L76-M', place: 'Yaroslavl', name: 'Loko-76 Yaroslavl', bg: '#C1ACBF', color: '#FFFFFF', conf: 'West', logo: T + 'yaroslavl_loko-76.png' },
  { id: 'KRS-M', place: 'Moscow', name: 'Krylya Sovetov Moscow', bg: '#142882', color: '#AC98B6', conf: 'West', logo: T + 'moscow_mhk_krylia_sovetov.png' },
  { id: 'SHI-M', place: 'Bobruisk', name: 'Dinamo-Shinnik Bobruisk', bg: '#C8DCE7', color: '#363D73', conf: 'West', logo: T + 'dinamo_shinnik.png' },
  { id: 'IRB-M', place: 'Kazan', name: 'Irbis Kazan', bg: '#DE251D', color: '#046346', conf: 'East', seniorId: 'AKB', logo: T + 'kazan_irbis.png' },
  { id: 'REA-M', place: 'Nizhnekamsk', name: 'Reaktor Nizhnekamsk', bg: '#4A438F', color: '#D4D2E2', conf: 'East', seniorId: 'NEF', logo: T + 'nizhnekamsk_reaktor.png' },
  { id: 'TOL-M', place: 'Ufa', name: 'Tolpar Ufa', bg: '#28146F', color: '#4EA3A0', conf: 'East', seniorId: 'SAL', logo: T + 'ufa_tolpar.png' },
  { id: 'STF-M', place: 'Magnitogorsk', name: 'Stalnye Lisy Magnitogorsk', bg: '#0E2040', color: '#C3995B', conf: 'East', seniorId: 'MET', logo: T + 'magnitogorsk_stalnye_lisy.png' },
  { id: 'AVT-M', place: 'Yekaterinburg', name: 'Avto Yekaterinburg', bg: '#000000', color: '#E50002', conf: 'East', seniorId: 'AVT', logo: T + 'yekaterinburg_avto.png' },
  { id: 'BEL-M', place: 'Chelyabinsk', name: 'Belye Medvedi Chelyabinsk', bg: '#000002', color: '#FFFFFF', conf: 'East', seniorId: 'TRA', logo: T + 'chelyabinsk_belye_medvedi.png' },
  { id: 'OMY-M', place: 'Omsk', name: 'Omskie Yastreby', bg: '#1C2226', color: '#C4B59E', conf: 'East', seniorId: 'AVA', logo: T + 'omskie_yastreby.png' },
  { id: 'SIB-M', place: 'Novosibirsk', name: 'Sibirskie Snaipery', bg: '#0C1E4E', color: '#9CB4CC', conf: 'East', seniorId: 'SIB', logo: T + 'novosibirsk_sibirskie_snaipery.png' },
  { id: 'KUZ-M', place: 'Novokuznetsk', name: 'Kuznetskie Medvedi', bg: '#C75418', color: '#070506', conf: 'East', logo: T + 'novokuznetsk_kuznetskie_medvedi.png' },
  { id: 'MAM-M', place: 'Khanty-Mansiysk', name: 'Mamonty Yugry', bg: '#181F1D', color: '#6A95A8', conf: 'East', logo: T + 'yugry_mamonty.png' },
  { id: 'LAD-M', place: 'Togliatti', name: 'Ladya Togliatti', bg: '#4F6D90', color: '#D0D7E0', conf: 'East', seniorId: 'LAD', logo: T + 'togliatti_ladia.png' },
  { id: 'TAY-M', place: 'Vladivostok', name: 'Taifun', bg: '#091E30', color: '#6499BF', conf: 'East', seniorId: 'ADM', logo: T + 'primorsky_krai_taifun.png' },
  { id: 'AMT-M', place: 'Khabarovsk', name: 'Amurskie Tigry', bg: '#161A23', color: '#C06C47', conf: 'East', seniorId: 'AMU', logo: T + 'khabarovsk_amurskie_tigry.png' },
  { id: 'TYU-M', place: 'Tyumen', name: 'Tyumensky Legion', bg: '#16100D', color: '#5F222F', conf: 'East', logo: T + 'tyumenski_legion.png' },
  { id: 'SPU-M', place: 'Almetyevsk', name: 'Sputnik Almetyevsk', bg: '#EE2026', color: '#601B23', conf: 'East', logo: T + 'almetievsk_sputnik.png' },
  { id: 'AKJ-M', place: 'Tula', name: 'AKM-Junior', bg: '#1B2A52', color: '#A0959E', conf: 'West', logo: T + 'akm_yunior.png' }
];

// Australian Ice Hockey League
export const aihlTeams = [
  { id: 'ADL', city: 'Adelaide', name: 'Adrenaline', bg: '#13233D', color: '#FFFFFF', logo: T + 'adelaide_adrenaline.png' },
  { id: 'BRI', city: 'Brisbane', name: 'Lightning', bg: '#1D1D1E', color: '#A6A6A7', logo: T + 'brisbane_lightning.png' },
  { id: 'CBR', city: 'Canberra', name: 'Brave', bg: '#000000', color: '#BC9B68', logo: '/img/crests/canberra_brave.png' },
  { id: 'CCR', city: 'Central Coast', name: 'Rhinos', bg: '#699FBB', color: '#274B6F', logo: T + 'central_coast_rhinos.png' },
  { id: 'MEI', city: 'Melbourne', name: 'Ice', bg: '#0D3B73', color: '#FFFFFF', rival: 'MEM', logo: T + 'melbourne_ice.png' },
  { id: 'MEM', city: 'Melbourne', name: 'Mustangs', bg: '#754F3E', color: '#B1A49E', rival: 'MEI', logo: T + 'melbourne_mustangs.png' },
  { id: 'NEW', city: 'Newcastle', name: 'Northstars', bg: '#242262', color: '#DF1D28', logo: T + 'newcastle_northstars.png' },
  { id: 'PER', city: 'Perth', name: 'Thunder', bg: '#05295F', color: '#FFFFFF', logo: T + 'perth_thunder.png' },
  { id: 'SYB', city: 'Sydney', name: 'Bears', bg: '#B9151A', color: '#FFFFFF', rival: 'SYI', logo: T + 'sydney_bears.png' },
  { id: 'SYI', city: 'Sydney', name: 'Ice Dogs', bg: '#1F203D', color: '#C0BFBB', rival: 'SYB', logo: T + 'sydney_ice_dogs.png' }
];

export const EXTRA_LEAGUES = {
  ALLSV: { abbr: 'Allsvenskan', name: 'HockeyAllsvenskan', label: 'HockeyAllsvenskan', country: 'SWE', tier: 2, kind: 'pro', games: 52, playoffSpots: 10, playoffFormat: 'shl-10', level: 13, cup: 'HockeyAllsvenskan Championship', logo: LG + 'hockeyallsvenskan.png', conferences: [], divisions: [], rounds: ["Eighth-Final", "Quarterfinal", "Semifinal", "Allsvenskan Final"], teams: allsvTeams },
  ETTAN: { abbr: 'Hockeyettan', name: 'Hockeyettan', label: 'Hockeyettan', country: 'SWE', tier: 3, kind: 'pro', games: 38, playoffSpots: 8, playoffFormat: 'ettan-8', level: 20, cup: 'Hockeyettan Championship', logo: LG + 'hockeyettan.png', conferences: ["North", "South"], divisions: [], rounds: ["Quarterfinal", "Semifinal", "Hockeyettan Final"], teams: ettanTeams },
  J18: { abbr: 'J18', name: 'U18 Nationell', label: 'U18 Nationell', country: 'SWE', tier: 0, kind: 'u18', games: 32, playoffSpots: 8, playoffFormat: 'j18-8', level: 24, cup: 'Swedish U18 Championship', parentJunior: 'J20', logo: LG + 'sweden_j18_elit.png', conferences: ["North", "South"], divisions: [], rounds: ["Quarterfinal", "Semifinal", "U18 SM Final"], teams: j18Teams },
  MESTIS: { abbr: 'Mestis', name: 'Mestis', label: 'Mestis', country: 'FIN', tier: 2, kind: 'pro', games: 48, playoffSpots: 8, playoffFormat: 'mestis-8', level: 15, cup: 'Mestis Championship', logo: LG + 'mestis.png', conferences: [], divisions: [], rounds: ["Quarterfinal", "Semifinal", "Mestis Final"], bronzeGame: true, teams: mestisTeams },
  SUOMI: { abbr: 'Suomi-sarja', name: 'Suomi-sarja', label: 'Suomi-sarja', country: 'FIN', tier: 3, kind: 'pro', games: 36, playoffSpots: 8, playoffFormat: 'mestis-8', level: 21, cup: 'Suomi-sarja Championship', logo: LG + 'suomi-sarja.png', conferences: [], divisions: [], rounds: ["Quarterfinal", "Semifinal", "Suomi-sarja Final"], teams: suomiTeams },
  U20M: { abbr: 'U20 Mestis', name: 'U20 Mestis', label: 'U20 Mestis', country: 'FIN', tier: 0, kind: 'junior', games: 40, playoffSpots: 8, playoffFormat: 'mestis-8', level: 19, cup: 'U20 Mestis Championship', parent: 'MESTIS', logo: LG + 'u20_mestis.png', conferences: [], divisions: [], rounds: ["Quarterfinal", "Semifinal", "U20 Mestis Final"], teams: u20mTeams },
  U18: { abbr: 'U18 SM', name: 'U18 SM-sarja', label: 'U18 SM-sarja', country: 'FIN', tier: 0, kind: 'u18', games: 36, playoffSpots: 8, playoffFormat: 'best-of-3-8', level: 24, cup: 'Finnish U18 Championship', parentJunior: 'U20', logo: LG + 'u18_sm-sarja.png', conferences: [], divisions: [], rounds: ["Quarterfinal", "Semifinal", "U18 SM Final"], bronzeGame: true, teams: u18Teams },
  U18M: { abbr: 'U18 Mestis', name: 'U18 Mestis', label: 'U18 Mestis', country: 'FIN', tier: 0, kind: 'u18', games: 32, playoffSpots: 8, playoffFormat: 'best-of-3-8', level: 26, cup: 'U18 Mestis Championship', parentJunior: 'U20M', logo: LG + 'u18_mestis.png', conferences: [], divisions: [], rounds: ["Quarterfinal", "Semifinal", "U18 Mestis Final"], teams: u18mTeams },
  METAL: { abbr: 'Metal Ligaen', name: 'Metal Ligaen', label: 'Metal Ligaen', country: 'DEN', tier: 1, kind: 'pro', games: 48, playoffSpots: 8, playoffFormat: 'best-of-7-8', level: 17, cup: 'Danish Championship', logo: LG + 'metal_ligaen.png', conferences: [], divisions: [], rounds: ["Quarterfinal", "Semifinal", "Metal Ligaen Final"], teams: metalTeams },
  DEN1: { abbr: '1. Division', name: 'Danish 1st Division', label: '1. Division', country: 'DEN', tier: 2, kind: 'pro', games: 30, playoffSpots: 8, playoffFormat: 'best-of-5-8', level: 24, cup: '1. Division Championship', logo: LG + 'danish_1__division.png', conferences: [], divisions: [], rounds: ["Quarterfinal", "Semifinal", "1. Division Final"], teams: den1Teams },
  DENU20: { abbr: 'U20', name: 'Denmark U20', label: 'Denmark U20', country: 'DEN', tier: 0, kind: 'junior', games: 28, playoffSpots: 8, playoffFormat: 'best-of-5-8', level: 21, cup: 'Danish U20 Championship', parent: 'METAL', logo: LG + 'denmark_u20.png', conferences: [], divisions: [], rounds: ["Quarterfinal", "Semifinal", "U20 Final"], teams: denu20Teams },
  DENU18: { abbr: 'U18', name: 'Denmark U18', label: 'Denmark U18', country: 'DEN', tier: 0, kind: 'u18', games: 24, playoffSpots: 8, playoffFormat: 'best-of-3-8', level: 26, cup: 'Danish U18 Championship', parentJunior: 'DENU20', logo: LG + 'denmark_u18.png', conferences: [], divisions: [], rounds: ["Quarterfinal", "Semifinal", "U18 Final"], teams: denu18Teams },
  EHL: { abbr: 'EHL', name: 'EliteHockey Ligaen', label: 'EHL', country: 'NOR', tier: 1, kind: 'pro', games: 45, playoffSpots: 8, playoffFormat: 'best-of-7-8', level: 18, cup: 'Kongepokal', logo: LG + 'elitehockey_ligaen.png', conferences: [], divisions: [], rounds: ["Quarterfinal", "Semifinal", "EHL Final"], teams: ehlTeams },
  NOR1: { abbr: 'HockeyLiga1', name: 'HockeyLiga1', label: 'HockeyLiga1', country: 'NOR', tier: 2, kind: 'pro', games: 36, playoffSpots: 8, playoffFormat: 'best-of-5-8', level: 24, cup: 'HockeyLiga1 Championship', logo: LG + 'norwegian_1_divisjon.png', conferences: [], divisions: [], rounds: ["Quarterfinal", "Semifinal", "HockeyLiga1 Final"], teams: nor1Teams },
  NORU20: { abbr: 'U20', name: 'Norway U20', label: 'Norway U20', country: 'NOR', tier: 0, kind: 'junior', games: 30, playoffSpots: 8, playoffFormat: 'best-of-5-8', level: 21, cup: 'Norwegian U20 Championship', parent: 'EHL', logo: LG + 'norwegian_u20_elite.png', conferences: [], divisions: [], rounds: ["Quarterfinal", "Semifinal", "U20 Final"], teams: noru20Teams },
  NORU18: { abbr: 'U18', name: 'Norway U18', label: 'Norway U18', country: 'NOR', tier: 0, kind: 'u18', games: 26, playoffSpots: 8, playoffFormat: 'best-of-3-8', level: 26, cup: 'Norwegian U18 Championship', parentJunior: 'NORU20', logo: LG + 'norway_u18.png', conferences: [], divisions: [], rounds: ["Quarterfinal", "Semifinal", "U18 Final"], teams: noru18Teams },
  SL: { abbr: 'SL', name: 'Swiss League', label: 'Swiss League', country: 'SUI', tier: 2, kind: 'pro', games: 48, playoffSpots: 8, playoffFormat: 'best-of-7-8', level: 15, cup: 'Swiss League Championship', logo: LG + 'swiss_league.png', conferences: [], divisions: [], rounds: ["Quarterfinal", "Semifinal", "Swiss League Final"], teams: slTeams },
  DEL2: { abbr: 'DEL2', name: 'DEL2', label: 'DEL2', country: 'GER', tier: 2, kind: 'pro', games: 52, playoffSpots: 10, playoffFormat: 'shl-10', level: 15, cup: 'DEL2 Championship', logo: LG + 'deutsche_eishockey_liga_-_2.png', conferences: [], divisions: [], rounds: ["Pre-Playoffs", "Quarterfinal", "Semifinal", "DEL2 Final"], teams: del2Teams },
  ALPS: { abbr: 'AlpsHL', name: 'Alps Hockey League', label: 'AlpsHL', country: 'AUT', tier: 2, kind: 'pro', games: 36, playoffSpots: 8, playoffFormat: 'best-of-7-8', level: 19, cup: 'Alps Hockey League Championship', logo: LG + 'alps_hockey_league.png', conferences: [], divisions: [], rounds: ["Quarterfinal", "Semifinal", "AlpsHL Final"], teams: alpsTeams },
  MAGNUS: { abbr: 'Magnus', name: 'Ligue Magnus', label: 'Ligue Magnus', country: 'FRA', tier: 1, kind: 'pro', games: 44, playoffSpots: 8, playoffFormat: 'best-of-7-8', level: 19, cup: 'Coupe Magnus', logo: LG + 'ligue_magnus.png', conferences: [], divisions: [], rounds: ["Quarterfinal", "Semifinal", "Coupe Magnus Final"], teams: magnusTeams },
  EIHL: { abbr: 'EIHL', name: 'Elite Ice Hockey League', label: 'EIHL', country: 'GBR', tier: 1, kind: 'pro', games: 54, playoffSpots: 8, playoffFormat: 'eihl-8', level: 19, cup: 'EIHL Playoff Championship', logo: LG + 'elite_ice_hockey_league.png', conferences: [], divisions: [], rounds: ["Quarterfinal", "Semifinal", "Playoff Final"], teams: eihlTeams },
  VHL: { abbr: 'VHL', name: 'Supreme Hockey League', label: 'VHL', country: 'RUS', tier: 2, kind: 'pro', games: 52, playoffSpots: 16, playoffFormat: 'best-of-7-16', level: 14, cup: 'Russian Champion Cup', logo: LG + 'vysshaya_hokkeinaya_liga.png', conferences: [], divisions: [], rounds: ["First Round", "Quarterfinal", "Semifinal", "Russian Champion Cup Final"], teams: vhlTeams },
  MHL: { abbr: 'MHL', name: 'Junior Hockey League', label: 'MHL', country: 'RUS', tier: 0, kind: 'junior', games: 60, playoffSpots: 16, playoffFormat: 'best-of-5-16', level: 20, cup: 'Kharlamov Cup', parent: 'KHL', logo: LG + 'molodyozhnaya_hokkeinaya_liga.png', conferences: ["West", "East"], divisions: [], rounds: ["First Round", "Quarterfinal", "Semifinal", "Kharlamov Cup Final"], teams: mhlTeams },
  AIHL: { abbr: 'AIHL', name: 'Australian Ice Hockey League', label: 'AIHL', country: 'AUS', tier: 1, kind: 'pro', games: 28, playoffSpots: 4, playoffFormat: 'aihl-4', level: 27, cup: 'Goodall Cup', logo: LG + 'australian_ice_hockey_league.png', conferences: [], divisions: [], rounds: ["Semifinal", "Goodall Cup Final"], teams: aihlTeams }
};

// WHAT TO CALL A LEAGUE ON A BOARD.
//
// The name it goes by, or its code where that's how it's known: Hockeyettan,
// but NL. The internal ids are for the pace tables and never get printed. The
// two Extraligas say whose they are, and the dashboard, which has the flag for
// that, leaves the country out (home/Strip).
const LEAGUE_LABEL = {
  CZE20: 'U20', SVK20: 'U20', SUI20: 'U20', U20: 'U20 SM',
  LIIGA: 'Liiga', CZECH: 'Czech Extraliga', SLOVAK: 'Slovak Extraliga', SWISS: 'NL',
  ...Object.fromEntries(Object.entries(EXTRA_LEAGUES).map(([id, l]) => [id, l.abbr]))
};
export const leagueLabel = (id) => (id ? (LEAGUE_LABEL[id] || id) : '');
