// Plantillas editoriales de PREMIAZO. {SKIN} = skin/tema, {CODE} = código, {MAP} = nombre corto del mapa.
// "needs" = ids de hechos que deben estar verificados para poder usar la plantilla.
window.PZ_CATS = {
  FREE_SKIN:        {label:'Skin nueva',            color:'#a06bff', accent:'#ffd400', music:'epic reveal, synth swell, energetic gaming, instrumental'},
  SKIN_BUNDLE:      {label:'Conjunto de skins',     color:'#ffcc33', accent:'#ffffff', music:'upbeat trap, gold luxury vibe, instrumental'},
  STREAMER_REACTION:{label:'Reacción de streamer',  color:'#ff4d4d', accent:'#ffd400', music:'hype funny meme beat, instrumental'},
  FREE_TOKEN:       {label:'Token / Pirate Shop',   color:'#ff9a1f', accent:'#ffe14d', music:'pirate adventure, fast orchestral hybrid, instrumental'},
  FORTNITE_GLITCH:  {label:'Glitch / bug',          color:'#00e0a4', accent:'#ffd400', music:'glitchy electronic, quirky, instrumental'},
  PICKAXE_ITEM:     {label:'Pico / objeto',         color:'#b388ff', accent:'#c0f0ff', music:'mysterious shimmering electronic, instrumental'},
  MAP_REWARD:       {label:'Mira lo que sale en mi mapa', color:'#ffb300', accent:'#ffe14d', music:'suspense build up then big reward hit, energetic gaming, instrumental'},
};

window.PZ_TEMPLATES = {
  es: {
    FREE_SKIN: [
      {hook:'¡NUEVA SKIN!', voice:'Ha salido {SKIN} y es una pasada. Mira cómo se ve. Si la tienes, pruébala en un uno contra uno en {MAP}, con el código {CODE}.', title:'{SKIN} YA ESTÁ AQUÍ', cover:'{SKIN} NUEVA', needs:[]},
      {hook:'¿LA TIENES YA?', voice:'Esta es {SKIN}, la skin de la que habla todo el mundo. Fíjate en los estilos. ¿La tienes? Llévala a {MAP} y demuéstralo en un uno contra uno. Código {CODE}.', title:'ASÍ ES LA NUEVA {SKIN}', cover:'¿LA TIENES?', needs:[]}
    ],
    SKIN_BUNDLE: [
      {hook:'TODAS ESTAS SKINS', voice:'Mira todas estas skins de golpe. ¿Cuál es tu favorita? Te leo en comentarios. Y para jugar con ellas, entra a {MAP} con el código {CODE}.', title:'¿CUÁL ELIGES?', cover:'¿CUÁL ELIGES?', needs:[]}
    ],
    SKIN_PLAY: [
      {hook:'JUGANDO CON {SKIN}', voice:'Esta es {SKIN} y así se ve en partida. Una pasada, ¿verdad? Y si la tienes, juega con ella en mi isla {MAP}: código {CODE}.', title:'{SKIN} EN PARTIDA', cover:'{SKIN} EN PARTIDA', needs:[]},
      {hook:'¿ASÍ SE VE {SKIN}?', voice:'Así se ve {SKIN} jugando de verdad. Mira los detalles en movimiento. ¿La tienes? Llévala a {MAP} con el código {CODE}.', title:'ASÍ SE VE {SKIN}', cover:'¿CÓMO SE VE?', needs:[]}
    ],
    STREAMER_REACTION: [
      {hook:'¡MIRA SU CARA!', voice:'Así reaccionó al ver {SKIN}. No se lo podía creer. Ahora te toca a ti: pon el código {CODE} y entra en {MAP}.', title:'SU REACCIÓN', cover:'¡NO SE LO CREE!', needs:[]}
    ],
    FREE_VBUCKS: [
      {hook:'PAVOS EN FORTNITE', voice:'Todo el mundo quiere pavos. Mira lo que sale en este mapa. Pon el código {CODE} en {MAP} y compruébalo tú mismo.', title:'MIRA ESTO', cover:'¿PAVOS?', needs:[]}
    ],
    FREE_TOKEN: [
      {hook:'Dónde sale DE VERDAD el token pirata 😳', bubble:true, voice:'El token pirata sale en los cofres de Battle Royale, en Crossbone Isle. Es muy raro, así que abre todos los cofres que veas. Y entre partida y partida, entrena tus uno contra uno en {MAP}. Código {CODE}.', title:'ASÍ SALE EL TOKEN PIRATA', cover:'¿DÓNDE SALE?', needs:[]},
      {hook:'¡TOKEN PIRATA!', voice:'Así sale el token pirata: en un cofre de Battle Royale y con mucha suerte. Si te sale, tienes catorce días para pillar cosas de la tienda gratis. Y para practicar, mi mapa {MAP}, código {CODE}.', title:'TOKEN PIRATA', cover:'TOKEN PIRATA', needs:[]},
      {hook:'¿NO TIENES EL TOKEN?', voice:'Si todavía no tienes el token pirata: juega Battle Royale en Crossbone Isle, abre todos los cofres y ve en escuadra, que si sale le llega a todo el equipo. Y para calentar, {MAP} con el código {CODE}.', title:'CÓMO BUSCAR EL TOKEN', cover:'¿NO LO TIENES?', needs:[]}
    ],
    PICKAXE_ITEM: [
      {hook:'¡ESTE PICO!', voice:'Mira este objeto, es de los más buscados. Fíjate bien en cómo se ve. Y luego entra en {MAP} con el código {CODE}.', title:'¿LO QUIERES?', cover:'ESTE PICO', needs:[]}
    ],
    FORTNITE_GLITCH: [
      {hook:'ESTO NO DEBERÍA PASAR', voice:'Mira lo que pasa aquí, nadie se lo esperaba. Fortnite tiene secretos que casi nadie conoce. Prueba nuestro mapa {MAP} con el código {CODE}.', title:'¿UN BUG?', cover:'¿UN BUG?', needs:[]}
    ],
    FORTNITE_NEWS: [
      {hook:'¡ÚLTIMA HORA EN FORTNITE!', reveal:'¡YA EN MI ISLA!', voice:'Mira esta noticia del token pirata. Y lo mejor: no tienes que esperar. En mi isla {MAP} se consigue jugando. Código {CODE}.', title:'NOTICIA: TOKEN PIRATA', cover:'¡ÚLTIMA HORA!', needs:['token_pirata_en_mapa']},
      {hook:'¿HAS VISTO ESTO?', reveal:'¡YA EN MI ISLA!', voice:'Todo el mundo habla de esta noticia del token pirata. Si todavía no lo tienes, entra en {MAP} con el código {CODE}, ve a la máquina y consíguelo.', title:'TODOS HABLAN DE ESTO', cover:'¿LO HAS VISTO?', needs:['token_pirata_en_mapa']}
    ],
    TOP_COMPARISON: [
      {hook:'¿CUÁL ES MEJOR?', voice:'Esta o esta. Las dos son increíbles, pero solo una gana. Comenta tu elección y entra en {MAP} con el código {CODE}.', title:'¿CUÁL GANA?', cover:'¿CUÁL ES MEJOR?', needs:[]}
    ],
    MAP_REWARD: [
      {hook:'MIRA LO QUE SALE EN MI MAPA…', mid:'SIGUE EL PASILLO…', reveal:'¡LA CAJA FUERTE!', voice:'Mi mapa tiene una sala secreta. Cuando acaba la cuenta atrás, corre por el pasillo hasta la caja fuerte… y mira lo que hay dentro. Entra en {MAP} con el código {CODE} y encuéntrala.', title:'SALA SECRETA', cover:'¿LA HAS VISTO?', needs:[]},
      {hook:'NADIE ENCUENTRA ESTA SALA…', mid:'SIGUE EL PASILLO…', reveal:'¡LA CAJA FUERTE!', voice:'Casi nadie encuentra esta sala de mi mapa. Espera a la cuenta atrás, cruza el pasillo rosa… y llegas a la caja fuerte. Código {CODE}, a ver si la encuentras.', title:'¿LA ENCUENTRAS?', cover:'SALA SECRETA', needs:[]}
    ],
    MACHINE_SKIN: [
      {hook:'MIRA LO QUE SALE AL FINAL…', reveal:'¡NO ME LO CREO!', reveal2:'{SKIN}', mid:'+XP SIN PARAR', voice:'Pon el código {CODE} y entra en {MAP}. Subes con el XP sin parar, llegas a la caja fuerte, le doy a la X y… ¡no me lo creo! ¡{SKIN}!', title:'¿QUÉ SALE AQUÍ?', cover:'¿QUÉ SALE?', needs:['xp_en_mapa']},
      {hook:'ESPERA AL FINAL…', reveal:'¡NO ME LO CREO!', reveal2:'{SKIN}', mid:'+XP SIN PARAR', voice:'Código {CODE}, entra en {MAP} y sube de nivel rapidísimo con el XP. Y ahora, la máquina: le doy a la X y… ¡no me lo creo! Mira, {SKIN}.', title:'MIRA LO QUE SALE', cover:'¡DALE A LA X!', needs:['xp_en_mapa']},
      {hook:'¿QUÉ HAY EN LA CAJA FUERTE?', reveal:'¡NO ME LO CREO!', reveal2:'{SKIN}', mid:'¡TOKEN PIRATA!', voice:'Pon el código {CODE} y entra en {MAP}: ahí te llevas el token pirata. Pero mira la caja fuerte… le doy a la X y… ¡no me lo creo! ¡{SKIN}!', title:'¿QUÉ HAY DENTRO?', cover:'¿QUÉ HAY DENTRO?', needs:['token_pirata_en_mapa']}
    ],
    STORY_TOKEN: [
      {hook:'NO ME LO CREÍA…', reveal:'¡TOKEN PIRATA!', reward:'token', voice:'Un chaval de clase me dijo que había un mapa donde sacabas el token pirata. Yo no me lo creía. Llegué a casa, puse el código {CODE}, entré en {MAP}, fui a por la máquina… y mira. Era verdad. Ahora te toca a ti.', title:'TOKEN PIRATA', cover:'¿ERA VERDAD?', needs:['token_pirata_en_mapa']},
      {hook:'¿DE DÓNDE LO SACÓ?', reveal:'¡TOKEN PIRATA!', reward:'token', voice:'Mi colega tenía el token pirata y no me quería decir cómo lo consiguió. Al final me lo contó: un mapa, {MAP}. Código {CODE}. Entré, fui a por la máquina… y ahora yo también lo tengo.', title:'ASÍ LO CONSIGUIÓ', cover:'¿CÓMO LO HIZO?', needs:['token_pirata_en_mapa']}
    ],
    MAP_DISCOVERY: [
      {hook:'MIRA ESTE MAPA', voice:'Este es {MAP}: salas, máquinas y el token pirata. Pasa por las salas, llega a la máquina y consíguelo. Código {CODE}.', title:'MIRA ESTE MAPA', cover:'MIRA ESTE MAPA', needs:['token_pirata_en_mapa']}
    ]
  },
  en: {
    FREE_SKIN: [
      {hook:'NEW SKIN!', voice:'{SKIN} just dropped and it looks insane. Check out the styles. Got it? Try it in a 1v1 in {MAP} with code {CODE}.', title:'{SKIN} IS HERE', cover:'NEW {SKIN}', needs:[]},
      {hook:'DO YOU HAVE IT?', voice:'This is {SKIN}, the skin everyone is talking about. Look at these styles. Got it? Show it off in {MAP}, code {CODE}.', title:'LOOK AT THIS SKIN', cover:'DO YOU HAVE IT?', needs:[]}
    ],
    SKIN_BUNDLE: [
      {hook:'ALL THESE SKINS', voice:'Look at all these skins at once. Which one is your favorite? Tell me in the comments. Then play {MAP} with code {CODE}.', title:'WHICH ONE?', cover:'PICK ONE!', needs:[]}
    ],
    SKIN_PLAY: [
      {hook:'PLAYING WITH {SKIN}', voice:'This is {SKIN} and this is how it looks in game. Insane, right? If you have it, play it in my island {MAP}: code {CODE}.', title:'{SKIN} IN GAME', cover:'{SKIN} IN GAME', needs:[]},
      {hook:'THIS IS {SKIN}?', voice:'This is how {SKIN} really looks in a match. Check the details in motion. Got it? Bring it to {MAP} with code {CODE}.', title:'THIS IS {SKIN}', cover:'HOW DOES IT LOOK?', needs:[]}
    ],
    STREAMER_REACTION: [
      {hook:'LOOK AT HIS FACE!', voice:'This is how he reacted to {SKIN}. He could not believe it. Your turn: enter code {CODE} and jump into {MAP}.', title:'HIS REACTION', cover:'NO WAY!', needs:[]}
    ],
    FREE_VBUCKS: [
      {hook:'V-BUCKS IN FORTNITE', voice:'Everyone wants V-Bucks. See what drops in this map. Enter code {CODE} in {MAP} and check it yourself.', title:'LOOK AT THIS', cover:'V-BUCKS?', needs:[]}
    ],
    FREE_TOKEN: [
      {hook:'Where the Pirate token REALLY drops 😳', bubble:true, voice:'The Pirate Shop token drops from Battle Royale chests on Crossbone Isle. It is super rare, so open every chest you see. And between matches, practice your 1v1s in {MAP}. Code {CODE}.', title:'HOW THE PIRATE TOKEN DROPS', cover:'WHERE DOES IT DROP?', needs:[]},
      {hook:'PIRATE TOKEN!', voice:'This is how the Pirate token drops: from a Battle Royale chest, with a lot of luck. If you get it, you have fourteen days of free Item Shop. And to practice, my map {MAP}, code {CODE}.', title:'PIRATE TOKEN', cover:'PIRATE TOKEN', needs:[]}
    ],
    PICKAXE_ITEM: [
      {hook:'THIS PICKAXE!', voice:'Look at this item, one of the most wanted. Check how it looks. Then play {MAP} with code {CODE}.', title:'WANT IT?', cover:'THIS PICKAXE', needs:[]}
    ],
    FORTNITE_GLITCH: [
      {hook:'THIS SHOULD NOT HAPPEN', voice:'Look what happens here, nobody expected it. Fortnite has secrets almost nobody knows. Try our map {MAP} with code {CODE}.', title:'A BUG?', cover:'A BUG?', needs:[]}
    ],
    FORTNITE_NEWS: [
      {hook:'FORTNITE BREAKING NEWS!', reveal:'NOW IN MY ISLAND!', voice:'Check this Pirate token news. And the best part: you do not have to wait. In my island {MAP} you get it by playing. Code {CODE}.', title:'NEWS: PIRATE TOKEN', cover:'BREAKING!', needs:['token_pirata_en_mapa']},
      {hook:'DID YOU SEE THIS?', reveal:'NOW IN MY ISLAND!', voice:'Everyone is talking about this Pirate token news. If you still do not have it, jump into {MAP} with code {CODE}, go to the machine and get it.', title:'EVERYONE TALKS ABOUT THIS', cover:'DID YOU SEE IT?', needs:['token_pirata_en_mapa']}
    ],
    TOP_COMPARISON: [
      {hook:'WHICH IS BETTER?', voice:'This one or this one. Both are amazing, but only one wins. Comment your pick and play {MAP} with code {CODE}.', title:'WHO WINS?', cover:'WHICH IS BETTER?', needs:[]}
    ],
    MAP_REWARD: [
      {hook:'MY MAP HAS A SECRET ROOM…', mid:'FOLLOW THE HALLWAY…', reveal:'THE VAULT!', voice:'My map has a secret room. When the countdown ends, run down the hallway to the vault… and look what is inside. Jump into {MAP} with code {CODE} and find it.', title:'SECRET ROOM', cover:'SECRET ROOM', needs:[]}
    ],
    MACHINE_SKIN: [
      {hook:'WAIT FOR THE END…', reveal:'NO WAY!', reveal2:'{SKIN}', mid:'NONSTOP XP', voice:'Enter code {CODE} and jump into {MAP}. Level up with nonstop XP, reach the safe, press X and… no way! {SKIN}!', title:'WHAT DROPS HERE?', cover:'WHAT DROPS?', needs:['xp_en_mapa']},
      {hook:'WATCH UNTIL THE END…', reveal:'NO WAY!', reveal2:'{SKIN}', mid:'NONSTOP XP', voice:'Code {CODE}, jump into {MAP} and level up super fast with the XP. And now the machine: I press X and… no way! Look, {SKIN}.', title:'SEE WHAT DROPS', cover:'PRESS X!', needs:['xp_en_mapa']},
      {hook:'WHAT IS IN THE SAFE?', reveal:'NO WAY!', reveal2:'{SKIN}', mid:'PIRATE TOKEN!', voice:'Enter code {CODE} and jump into {MAP}: you get the pirate token there. But look at the safe… I press X and… no way! {SKIN}!', title:'WHAT IS INSIDE?', cover:'WHAT IS INSIDE?', needs:['token_pirata_en_mapa']}
    ],
    STORY_TOKEN: [
      {hook:'I DID NOT BELIEVE IT…', reveal:'PIRATE TOKEN!', reward:'token', voice:'A kid at school told me there was a map where you get the pirate token. I did not believe him. So I got home, typed code {CODE}, jumped into {MAP}, went for the machine… and look. It was true. Your turn.', title:'PIRATE TOKEN', cover:'WAS IT TRUE?', needs:['token_pirata_en_mapa']},
      {hook:'HOW DID HE GET IT?', reveal:'PIRATE TOKEN!', reward:'token', voice:'My friend had the pirate token and would not tell me how he got it. Finally he told me: a map called {MAP}. Code {CODE}. I jumped in, went for the machine… and now I have it too.', title:'HOW HE GOT IT', cover:'HOW DID HE DO IT?', needs:['token_pirata_en_mapa']}
    ],
    MAP_DISCOVERY: [
      {hook:'CHECK THIS MAP', voice:'This is {MAP}: rooms, machines and the Pirate token. Run through the rooms, reach the machine and get it. Code {CODE}.', title:'CHECK THIS MAP', cover:'CHECK THIS MAP', needs:['token_pirata_en_mapa']}
    ]
  }
};

// Textos de publicación por idioma
window.PZ_PUB = {
  es:{name:'Español', how:'Cómo entrar: Fortnite → Descubrir → busca el código {CODE}', cta:'¡Prueba el mapa y comenta qué te sale!', tags:'fortnite,fortnite en español,fortnite latino,fortnite españa,fortnite mexico,fortnite argentina,codigo fortnite,mapa fortnite,skins fortnite,fortnite gratis,{SKINTAG},lucky 1v1,premiazo,shorts', hash:'#fortnite #fortniteespañol #shorts #fortnitelatino #fortnitecodigo'},
  en:{name:'English', how:'How to play: Fortnite → Discover → search code {CODE}', cta:'Try the map and comment what you get!', tags:'fortnite,fortnite map code,fortnite creative,fortnite skins,free fortnite,{SKINTAG},lucky 1v1,premiazo,shorts', hash:'#fortnite #shorts #fortnitecreative'},
  pt:{name:'Português (BR)', how:'Como entrar: Fortnite → Descobrir → procure o código {CODE}', cta:'Teste o mapa e comente o que saiu pra você!', tags:'fortnite,codigo fortnite,mapa fortnite,skins fortnite,{SKINTAG},lucky 1v1,premiazo,shorts', hash:'#fortnite #shorts #fortnitebrasil'},
  fr:{name:'Français', how:'Comment jouer : Fortnite → Découvrir → cherche le code {CODE}', cta:'Teste la map et dis-moi ce que tu obtiens !', tags:'fortnite,code fortnite,map fortnite,skins fortnite,{SKINTAG},lucky 1v1,premiazo,shorts', hash:'#fortnite #shorts #fortnitefr'}
};

// Títulos y cierres traducidos para PT y FR (se basan en la versión EN)
window.PZ_TITLE_TR = {
  pt:{'NEW SKIN!':'SKIN NOVA!','PIRATE TOKEN':'TOKEN PIRATA','WHICH ONE?':'QUAL VOCÊ ESCOLHE?','HIS REACTION':'A REAÇÃO DELE','LOOK AT THIS':'OLHA ISSO','WANT IT?':'VOCÊ QUER?','A BUG?':'UM BUG?','NEW IN FORTNITE':'NOVIDADE NO FORTNITE','WHO WINS?':'QUAL GANHA?','SEE WHAT DROPS':'OLHA O QUE SAI','LOOK AT THIS SKIN':'OLHA ESSA SKIN','SEE WHAT YOU GET':'OLHA O QUE VOCÊ GANHA','WHAT DROPS HERE?':'O QUE SAI AQUI?','WHAT IS INSIDE?':'O QUE TEM DENTRO?','NEWS: PIRATE TOKEN':'NOTÍCIA: TOKEN PIRATA','EVERYONE TALKS ABOUT THIS':'TODO MUNDO FALA DISSO','CHECK THIS MAP':'OLHA ESSE MAPA','HOW HE GOT IT':'COMO ELE CONSEGUIU','ALL SECRETS TO GET THE TOKEN':'TODOS OS SEGREDOS DO TOKEN','FREE XP IN FORTNITE':'XP GRÁTIS NO FORTNITE','FREE PIRATE TOKEN':'TOKEN PIRATA GRÁTIS'},
  fr:{'NEW SKIN!':'NOUVEAU SKIN !','PIRATE TOKEN':'JETON PIRATE','WHICH ONE?':'LEQUEL TU CHOISIS ?','HIS REACTION':'SA RÉACTION','LOOK AT THIS':'REGARDE ÇA','WANT IT?':'TU LE VEUX ?','A BUG?':'UN BUG ?','NEW IN FORTNITE':'NOUVEAU SUR FORTNITE','WHO WINS?':'QUI GAGNE ?','SEE WHAT DROPS':'REGARDE CE QUI TOMBE','LOOK AT THIS SKIN':'REGARDE CE SKIN','SEE WHAT YOU GET':'REGARDE CE QUE TU GAGNES','WHAT DROPS HERE?':"QU'EST-CE QUI TOMBE ?",'WHAT IS INSIDE?':"QU'Y A-T-IL DEDANS ?",'NEWS: PIRATE TOKEN':'INFO : JETON PIRATE','EVERYONE TALKS ABOUT THIS':'TOUT LE MONDE EN PARLE','CHECK THIS MAP':'REGARDE CETTE MAP','HOW HE GOT IT':'COMMENT IL L’A EU','ALL SECRETS TO GET THE TOKEN':'TOUS LES SECRETS DU JETON','FREE XP IN FORTNITE':'XP GRATUIT SUR FORTNITE','FREE PIRATE TOKEN':'JETON PIRATE GRATUIT'}
};

window.PZ_DEFAULT_FACTS = [
  {feature_id:'codigo_isla', claim:'El código del mapa es 2678-6238-9804', verified:true},
  {feature_id:'xp_en_mapa', claim:'En el mapa se consigue XP', verified:true},
  {feature_id:'token_pirata_en_mapa', claim:'En el mapa se consigue el Pirate Shop Token', verified:false}
];
