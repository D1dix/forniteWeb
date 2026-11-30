// Plantillas editoriales de PREMIAZO. {SKIN} = skin/tema, {CODE} = código, {MAP} = nombre corto del mapa.
// "needs"  = ids de hechos que deben estar verificados (Ajustes → Hechos) o demostrados con clips propios.
// "reward" = la plantilla solo se usa si los clips elegidos muestran esa recompensa
//            ('token' · 'nodo_xp' · 'caja' · 'sala').
// REGLAS (v4):
//  · Todo lo que sale en el mapa ocurre DENTRO de la partida: nunca decir que se añade a la cuenta.
//  · Token pirata: SOLO caja fuerte o máquina registradora de nuestra isla. Nunca nodo de XP ni cofres de Battle Royale.
//  · Noticias verificadas (Golden Week) pueden contarse como hechos. Capturas sin fuente comprobable sirven para debatir, no para hacerse pasar por Epic.
window.PZ_CATS = {
  FREE_SKIN:        {label:'Cómo conseguir skins (guía / recompensa)',                                  color:'#a06bff', accent:'#ffd400', music:'epic reveal, synth swell, energetic gaming, instrumental'},
  MACHINE_SKIN:     {label:'Skin en mi mapa (nodo XP / caja fuerte)',     color:'#ff9e00', accent:'#ffffff', music:'suspense build, reveal hit, upbeat gaming, instrumental'},
  SKIN_PLAY:        {label:'Skin: cómo obtenerla y recompensas',                            color:'#88bbff', accent:'#ffffff', music:'energetic gaming, driving beat, instrumental'},
  BR_SKINS:         {label:'Skins en Battle Royale (sin mapa)',          color:'#ff5a1f', accent:'#ffd400', music:'hype trap, energetic gaming montage, instrumental'},
  SKIN_BUNDLE:      {label:'Conjunto de skins',                           color:'#ffcc33', accent:'#ffffff', music:'upbeat trap, gold luxury vibe, instrumental'},
  TOP_COMPARISON:   {label:'Top / comparación de skins',                  color:'#6fffc9', accent:'#ffffa0', music:'upbeat game show, playful, instrumental'},
  STREAMER_REACTION:{label:'Reacción de streamer',                        color:'#ff4d4d', accent:'#ffd400', music:'hype funny meme beat, instrumental'},
  FREE_VBUCKS:      {label:'Pavos (reacción)',                            color:'#ffd300', accent:'#ffffff', music:'suspense electronic, quirky, instrumental'},
  PICKAXE_ITEM:     {label:'Pico / objeto',                               color:'#b388ff', accent:'#c0f0ff', music:'mysterious shimmering electronic, instrumental'},
  FREE_TOKEN:       {label:'Token: caja fuerte / registradora',           color:'#ff9a1f', accent:'#ffe14d', music:'pirate adventure, fast orchestral hybrid, instrumental'},
  STORY_TOKEN:      {label:'Historia del token (en mi mapa)',             color:'#ff9a1f', accent:'#ffffff', music:'pirate adventure, storytelling, instrumental'},
  FORTNITE_NEWS:    {label:'Novedades / tendencia',                       color:'#ff6644', accent:'#ffffff', music:'urgent news, gaming, instrumental'},
  FORTNITE_GLITCH:  {label:'Glitch / bug (Battle Royale)',                color:'#00e0a4', accent:'#ffd400', music:'glitchy electronic, quirky, instrumental'},
  SKIN_GLITCH:      {label:'¿Bug de skin? (real o fake)',                 color:'#ac67ff', accent:'#66ffdd', music:'glitch electronic, suspense, instrumental'},
  TOKEN_GLITCH:     {label:'¿Bug del token? (real o fake)',               color:'#ff8800', accent:'#66ffdd', music:'glitch suspense, pirate hint, instrumental'},
  VBUCKS_GLITCH:    {label:'¿Bug de pavos? (real o fake)',                color:'#ffda00', accent:'#ffffff', music:'quirky glitch, suspense, instrumental'},
  MAP_REWARD:       {label:'Mira lo que sale en mi mapa (sala secreta)',  color:'#ffb300', accent:'#ffe14d', music:'suspense build up then big reward hit, energetic gaming, instrumental'},
  MAP_DISCOVERY:    {label:'Descubre recompensas del mapa',                       color:'#33bbee', accent:'#ffffff', music:'gaming exploration, upbeat, instrumental'},
};

// Golden Week: confirmado por Epic Games (28 nov.–5 dic. 2026).
// Los porcentajes son probabilidades, NO premios garantizados ni desbloqueos por visitar esta isla.
window.PZ_NEWS_TEMPLATES = {
  es:[
    {hook:'¡GOLDEN WEEK YA ESTÁ AQUÍ!', mid:'SKINS DORADAS + TOKEN', reveal:'¡MIRA LAS NOVEDADES!', voice:'Fortnite anunció Golden Week: suben las probabilidades de skins doradas y del acceso a la tienda pirata. Mira esta noticia y después entra a nuestro LUCKY 1V1 para explorar la caja fuerte. Código {CODE}.', title:'GOLDEN WEEK EN FORTNITE', cover:'¡GOLDEN WEEK!', needs:[]},
    {hook:'¡ATENCIÓN AL TOKEN PIRATA!', mid:'GOLDEN WEEK', reveal:'¿LO HAS CONSEGUIDO?', voice:'Durante Golden Week, Fortnite aumenta las oportunidades relacionadas con el Pirate Shop Access. No es una recompensa garantizada. ¿Tú lo has visto? Y prueba la sala secreta de {MAP}, código {CODE}.', title:'TOKEN PIRATA: GOLDEN WEEK', cover:'¡TOKEN PIRATA!', needs:[]}
  ],
  en:[
    {hook:'GOLDEN WEEK IS LIVE!', mid:'GOLD SKINS + PIRATE ACCESS', reveal:'CHECK THIS OUT!', voice:'Fortnite announced Golden Week, with boosted odds for gold outfits and Pirate Shop Access. Watch the news, then explore the secret vault in {MAP}. Code {CODE}.', title:'FORTNITE GOLDEN WEEK', cover:'GOLDEN WEEK!', needs:[]},
    {hook:'PIRATE SHOP ACCESS UPDATE!', mid:'GOLDEN WEEK', reveal:'DID YOU GET IT?', voice:'During Golden Week, Fortnite boosts Pirate Shop Access odds. It is not guaranteed. Have you found one? Then check out the secret room in {MAP}. Code {CODE}.', title:'PIRATE SHOP ACCESS', cover:'PIRATE TOKEN!', needs:[]}
  ]
};


// Plantillas específicas para las capturas del token 'eliminado':
// la captura se puede mostrar y comentar sin tratarla automáticamente como anuncio oficial.
window.PZ_TWEET_TOKEN_TEMPLATES = {
  es: [
    {hook:'¡CAMBIÓ LO DEL TOKEN PIRATA!', mid:'MIRA ESTA CAPTURA', reveal:'¿YA LO HABÍAS VISTO?', voice:'Mira la captura que está circulando sobre el token pirata y los cofres aleatorios. Hay mucha gente comentándolo. Si te gustan los secretos, entra en {MAP} y descubre nuestra caja fuerte y la registradora. Código {CODE}.', title:'TOKEN PIRATA: MIRA ESTA CAPTURA', cover:'¡TOKEN PIRATA!', needs:[]},
    {hook:'¡ATENCIÓN AL TOKEN!', mid:'COFRES VS. CAJA FUERTE', reveal:'¿QUÉ OPINAS?', voice:'Esta imagen está dando que hablar: menciona el token pirata y un cambio en los cofres aleatorios. Mira el clip y dime qué opinas. Después busca la sala secreta de {MAP}, código {CODE}.', title:'TOKEN PIRATA: EL CAMBIO', cover:'¿LO HAS VISTO?', needs:[]}
  ],
  en: [
    {hook:'PIRATE TOKEN UPDATE!', mid:'LOOK AT THIS POST', reveal:'DID YOU SEE THIS?', voice:'Check out this screenshot about the Pirate token and random chests. People are talking about it. Want to explore a secret? Visit the safe and cash register in {MAP}. Code {CODE}.', title:'PIRATE TOKEN: SCREENSHOT', cover:'PIRATE TOKEN!', needs:[]},
    {hook:'LOOK AT THE PIRATE TOKEN!', mid:'CHESTS VS. SAFE', reveal:'WHAT DO YOU THINK?', voice:'This image mentions a change involving the Pirate token and random chests. Watch it and tell me what you think. Then find the secret room in {MAP}, code {CODE}.', title:'PIRATE TOKEN CHANGE', cover:'DID YOU SEE IT?', needs:[]}
  ]
};

window.PZ_TEMPLATES = {
  es: {
    BR_SKINS: [
      {hook:'¿CÓMO SUBO DE NIVEL TAN RÁPIDO?', voice:'¿Cómo subo de nivel tan rápido con todas estas skins? Jugando a mi mapa {MAP}: da XP y tiene recompensas dentro de la partida, como la caja fuerte con oro. Código {CODE}.', title:'¿CÓMO SUBO TAN RÁPIDO?', cover:'¿CÓMO SUBO TAN RÁPIDO?', needs:['xp_en_mapa']},
      {hook:'¿CUÁL ES TU FAVORITA?', voice:'Mira todas estas skins en Battle Royale. ¿Con cuál te quedas? Y cuando quieras XP y recompensas dentro de la partida, juega a mi mapa {MAP}. Código {CODE}.', title:'¿CUÁL ES TU FAVORITA?', cover:'¿CUÁL ELIGES?', needs:[]},
      {hook:'¿DÓNDE ENTRENO CON MIS SKINS?', voice:'Así juego en Battle Royale con mis skins. ¿Y dónde entreno y saco XP? En mi mapa {MAP}: uno contra uno, XP y una caja fuerte con recompensas en la partida. Código {CODE}.', title:'¿DÓNDE ENTRENO?', cover:'¿DÓNDE ENTRENO?', needs:['xp_en_mapa']}
    ],
    FREE_SKIN: [
      {hook:'¿QUIERES CONSEGUIR {SKIN}?', mid:'MIRA ESTA SKIN', reveal:'¿CÓMO SE OBTIENE?', voice:'¿Buscas conseguir {SKIN}? Mira la skin y sus detalles. Y si quieres descubrir recompensas dentro de mi isla, entra en {MAP}, busca la caja fuerte o la registradora y comprueba qué aparece. El código está en pantalla.', title:'¿CÓMO CONSEGUIR {SKIN}?', cover:'¿QUIERES {SKIN}?', needs:[]},
      {hook:'¡TODOS QUIEREN {SKIN}!', mid:'MIRA ESTOS DETALLES', reveal:'DESCUBRE LAS RECOMPENSAS', voice:'Todo el mundo quiere obtener {SKIN}. Mira cómo se ve. Después descubre las recompensas y secretos que puedes encontrar dentro de mi mapa: busca la sala final, abre la caja fuerte y mira lo que sale. Código en pantalla.', title:'¿QUIERES OBTENER {SKIN}?', cover:'¡CONSIGUE RECOMPENSAS!', needs:[]}
    ],
    MACHINE_SKIN: [
      {hook:'¿QUIERES VER {SKIN} EN EL MAPA?', mid:'BUSCA LA RECOMPENSA', voice:'¿Te gustaría conseguir {SKIN}? Mira esta skin y descubre la zona de recompensas de mi mapa: busca la caja fuerte o la registradora y comprueba qué aparece en la partida. Código en pantalla.', title:'{SKIN} EN EL MAPA', cover:'MIRA ESTA SKIN', needs:[]},
      // reward 'caja' = clip propio de caja fuerte o registradora · reward 'nodo_xp' = clip propio del nodo de XP
      {hook:'¿QUÉ HAY EN LA CAJA FUERTE?', mid:'PULSA X', reveal:'¡MIRA QUIÉN SALE!', reveal2:'{SKIN}', reward:'caja', voice:'Entra en {MAP} con el código {CODE}, baja a la sala final y abre la caja fuerte. Le doy a la X y… mira quién aparece dentro de la partida: ¡{SKIN}!', title:'¿QUÉ SALE AQUÍ?', cover:'¿QUÉ SALE?', needs:[]},
      {hook:'ESPERA AL FINAL…', mid:'LA REGISTRADORA', reveal:'¡NO ME LO CREO!', reveal2:'{SKIN}', reward:'caja', voice:'Recorro {MAP} hasta la sala del tesoro, activo la máquina registradora y… mira lo que aparece en la partida. ¡{SKIN}! Código {CODE}.', title:'MIRA LO QUE SALE', cover:'¡DALE A LA X!', needs:[]},
      {hook:'¿Y SI PRUEBAS EL NODO DE XP?', mid:'+XP', reveal:'¡NO ME LO CREO!', reveal2:'{SKIN}', reward:'nodo_xp', voice:'En {MAP} hay un nodo de XP. Me acerco, lo activo y… mira lo que aparece dentro de la partida: ¡{SKIN}! Código {CODE}.', title:'EL NODO DE XP', cover:'¿QUÉ SALE?', needs:['xp_en_mapa']},
      {hook:'NODO DE XP: MIRA ESTO', mid:'+XP SIN PARAR', reveal:'¡ES {SKIN}!', reveal2:'{SKIN}', reward:'nodo_xp', voice:'Código {CODE}, entra en {MAP} y busca el nodo de XP. Subes de nivel y, al activarlo, aparece {SKIN} en la partida. ¿Te ha salido a ti?', title:'¿QUÉ SALE EN EL NODO?', cover:'NODO DE XP', needs:['xp_en_mapa']}
    ],
    SKIN_BUNDLE: [
      {hook:'¿QUIERES CONSEGUIR ESTAS SKINS?', mid:'MIRA EL CONJUNTO', voice:'Mira todas estas skins. ¿Cuál te gustaría conseguir primero? Y si buscas premios dentro de una partida, descubre la sala secreta de mi mapa: allí tienes una caja fuerte y una registradora. Código en pantalla.', title:'¿CUÁL CONSEGUIRÍAS?', cover:'¿LAS QUIERES?', needs:[]}
    ],
    SKIN_PLAY: [
      {hook:'¿BUSCAS CONSEGUIR {SKIN}?', mid:'MIRA CÓMO SE VE', voice:'¿Quieres conseguir {SKIN}? Mira su aspecto dentro de la partida. En mi isla también puedes buscar recompensas y descubrir secretos: ve a la sala de la caja fuerte. El código aparece en pantalla.', title:'¿CÓMO OBTENER {SKIN}?', cover:'¿QUIERES {SKIN}?', needs:[]},
      {hook:'¡MIRA ESTA SKIN!', mid:'¿QUÉ PUEDES OBTENER?', voice:'Esta es {SKIN} dentro de Fortnite. Si estás buscando nuevas recompensas, entra en mi mapa y descubre lo que aparece en la sala secreta. Busca la registradora y comprueba qué sale. Código en pantalla.', title:'{SKIN} Y LAS RECOMPENSAS', cover:'¡DESCUBRE PREMIOS!', needs:[]}
    ],
    STREAMER_REACTION: [
      {hook:'¡MIRA SU CARA!', voice:'Así reaccionó al ver {SKIN}. No se lo podía creer. Ahora te toca a ti: pon el código {CODE} y entra en {MAP}.', title:'SU REACCIÓN', cover:'¡NO SE LO CREE!', needs:[]}
    ],
    FREE_VBUCKS: [
      {hook:'¡MIRA ESA PANTALLA DE PAVOS!', voice:'Mira su reacción con esa pantalla de pavos. ¿Real, glitch o montaje? Ojo: esto no es un método para conseguir pavos. Para descubrir premios en la sala secreta, entra en {MAP}, código {CODE}.', title:'¿PAVOS DE VERDAD?', cover:'¿REAL O FAKE?', needs:[]},
      {hook:'TODOS QUIEREN PAVOS…', voice:'Todo el mundo quiere pavos, y mira cómo reaccionan. Pero cuidado con los trucos que prometen pavos gratis: no existen. Lo que sí tienes es {MAP}, código {CODE}.', title:'LA REACCIÓN A LOS PAVOS', cover:'¿PAVOS?', needs:[]}
    ],
    FREE_TOKEN: [
      {hook:'¿Y EL TOKEN PIRATA?', mid:'MIRA LA CAJA', voice:'Mira las noticias y clips del token pirata. En nuestro mapa {MAP} puedes explorar la sala de la caja fuerte y la registradora. ¿Tú qué opinas del token? Código {CODE}.', title:'EL TOKEN PIRATA', cover:'¿TOKEN PIRATA?', needs:[]},
      {hook:'¿DÓNDE SALE EL TOKEN PIRATA?', mid:'LA CAJA FUERTE', reveal:'¡TOKEN PIRATA!', reward:'token', voice:'En {MAP}, el token pirata aparece al abrir la caja fuerte o la máquina registradora de la sala final. Mira lo que sale dentro de la partida. Código {CODE}.', title:'EL TOKEN DE LA CAJA FUERTE', cover:'TOKEN PIRATA', needs:['token_pirata_en_mapa']},
      {hook:'NADIE MIRA EN LA REGISTRADORA…', mid:'LA REGISTRADORA', reveal:'¡TOKEN PIRATA!', reward:'token', voice:'Casi nadie llega a la registradora de {MAP}. Cruza la sala secreta, actívala y mira cómo aparece el token pirata en la partida. Código {CODE}.', title:'TOKEN EN LA REGISTRADORA', cover:'¿LO ENCUENTRAS?', needs:['token_pirata_en_mapa']}
    ],
    STORY_TOKEN: [
      {hook:'MI COLEGA ME HABLÓ DEL TOKEN…', voice:'Mi colega me enseñó un vídeo del token pirata. Busqué la sala secreta de {MAP} y llegué a la caja fuerte. ¿Qué crees que saldrá? Código {CODE}.', title:'HISTORIA DEL TOKEN', cover:'¿QUÉ SALE?', needs:[]},
      {hook:'NO ME LO CREÍA…', reveal:'¡TOKEN PIRATA!', reward:'token', voice:'Un colega me dijo que en un mapa salía el token pirata. No me lo creía. Puse el código {CODE}, entré en {MAP}, abrí la caja fuerte… y mira lo que apareció en la partida.', title:'TOKEN PIRATA', cover:'¿ERA VERDAD?', needs:['token_pirata_en_mapa']},
      {hook:'¿DE DÓNDE SALE ESO?', reveal:'¡TOKEN PIRATA!', reward:'token', voice:'Vi a alguien con el token pirata en la pantalla y le pregunté. Me dijo: {MAP}, código {CODE}. Fui a la sala final, activé la registradora… y ahí estaba, dentro de la partida.', title:'ASÍ SALE EN EL MAPA', cover:'¿CÓMO LO HIZO?', needs:['token_pirata_en_mapa']}
    ],
    PICKAXE_ITEM: [
      {hook:'¿QUIERES CONSEGUIR ESTE PICO?', mid:'MIRA ESTE OBJETO', voice:'¿Te gustaría conseguir este pico? Mira sus detalles y dime si lo quieres. Para descubrir secretos y recompensas dentro de mi mapa, busca la caja fuerte de la sala final. Código en pantalla.', title:'¿CÓMO OBTENER ESTE PICO?', cover:'¿LO QUIERES?', needs:[]}
    ],
    FORTNITE_NEWS: [
      // sin afirmar nada del token: noticia/tendencia como gancho → nuestra isla
      {hook:'¿HAS VISTO ESTA NOTICIA?', reveal:'¿QUÉ HA CAMBIADO?', voice:'Esto es lo que se está moviendo hoy en Fortnite. Comprueba siempre qué información está confirmada y cuál es solo una captura. Mientras tanto, entra en {MAP} con el código {CODE}.', title:'TODOS HABLAN DE ESTO', cover:'¿REAL O FAKE?', needs:[]},
      {hook:'¡LO MÁS VISTO HOY!', reveal:'¿TÚ QUÉ CREES?', voice:'La tendencia de hoy en Fortnite. ¿Te lo crees o es fake? Déjalo en comentarios. Y para jugar, {MAP}, código {CODE}.', title:'TENDENCIA DE HOY', cover:'¿LO HAS VISTO?', needs:[]},
      {hook:'¿Y EL TOKEN PIRATA?', reveal:'¡EN MI MAPA!', reward:'token', voice:'Todo el mundo habla del token pirata. En {MAP} lo puedes ver al abrir la caja fuerte o la registradora, dentro de la partida. Código {CODE}.', title:'TOKEN: LO QUE SE VE EN MI MAPA', cover:'¿LO HAS VISTO?', needs:['token_pirata_en_mapa']}
    ],
    TOP_COMPARISON: [
      {hook:'¿CUÁL ES MEJOR?', voice:'Esta o esta. Las dos son increíbles, pero solo una gana. Comenta tu elección y entra en {MAP} con el código {CODE}.', title:'¿CUÁL GANA?', cover:'¿CUÁL ES MEJOR?', needs:[]}
    ],
    FORTNITE_GLITCH: [
      {hook:'ESTO NO DEBERÍA PASAR', voice:'Mira lo que pasa aquí, nadie se lo esperaba. Fortnite tiene secretos que casi nadie conoce. Prueba nuestro mapa {MAP} con el código {CODE}.', title:'¿UN BUG?', cover:'¿UN BUG?', needs:[]},
      {hook:'¿GLITCH O MONTAJE?', voice:'¿Esto es un bug de verdad o un montaje? Yo no lo tengo claro. Dime en comentarios qué crees. Y después, {MAP} con el código {CODE}.', title:'¿REAL O FAKE?', cover:'¿REAL O FAKE?', needs:[]}
    ],
    SKIN_GLITCH: [
      {hook:'¿BUG DE {SKIN}?', voice:'Dicen que hay un bug con {SKIN}. Ojo, es un rumor y no está confirmado: puede ser un montaje. ¿Real o fake? Mientras tanto, {MAP}, código {CODE}.', title:'¿BUG DE {SKIN}?', cover:'¿REAL O FAKE?', needs:[]},
      {hook:'¿{SKIN} GRATIS POR UN GLITCH?', voice:'Circula que un glitch da {SKIN}. Cuidado: ningún glitch te mete skins en la taquilla. Puede ser fake. Te leo en comentarios, y juega en {MAP} con el código {CODE}.', title:'¿GLITCH DE {SKIN}?', cover:'¿REAL O FAKE?', needs:[]}
    ],
    TOKEN_GLITCH: [
      {hook:'¿BUG DEL TOKEN PIRATA?', voice:'Están hablando de un supuesto glitch del token pirata. Es un rumor, no lo ha confirmado nadie oficial. ¿Real o fake? Y para jugar, {MAP} con el código {CODE}.', title:'¿BUG DEL TOKEN?', cover:'¿REAL O FAKE?', needs:[]},
      {hook:'¿TOKEN CON UN TRUCO?', reveal:'¡LA CAJA FUERTE!', reward:'token', voice:'Hay quien dice que el token sale con un truco. Lo que yo sí te enseño es lo que aparece al abrir la caja fuerte de {MAP}, dentro de la partida. Código {CODE}.', title:'¿TRUCO DEL TOKEN?', cover:'¿TÚ QUÉ CREES?', needs:['token_pirata_en_mapa']}
    ],
    VBUCKS_GLITCH: [
      {hook:'¿GLITCH DE PAVOS?', voice:'Dicen que hay un glitch de pavos. Cuidado: no existen trucos para pavos gratis y muchos son estafas. ¿Real o fake? Juega tranquilo en {MAP}, código {CODE}.', title:'¿PAVOS GRATIS?', cover:'¿REAL O FAKE?', needs:[]}
    ],
    MAP_REWARD: [
      {hook:'¿HAS VISTO ESTE MAPA?', voice:'Mira este recorrido de {MAP}. ¿Encuentras todas las zonas secretas? Te dejo el código {CODE} para que lo pruebes.', title:'CONOCE NUESTRO MAPA', cover:'MIRA EL MAPA', needs:[]},
      {hook:'MIRA LO QUE SALE EN MI MAPA…', mid:'SIGUE EL PASILLO…', reveal:'¡LA CAJA FUERTE!', voice:'Mi mapa tiene una sala secreta. Pasa la zona de XP y corre por el pasillo rosa hasta la caja fuerte… y mira lo que hay dentro. Entra en {MAP} con el código {CODE} y encuéntrala.', title:'SALA SECRETA', cover:'¿LA HAS VISTO?', needs:[]},
      {hook:'NADIE ENCUENTRA ESTA SALA…', mid:'SIGUE EL PASILLO…', reveal:'¡LA CAJA FUERTE!', voice:'Casi nadie encuentra esta sala de mi mapa. Sigue las flechas, cruza el pasillo rosa… y llegas a la caja fuerte. Código {CODE}, a ver si la encuentras.', title:'¿LA ENCUENTRAS?', cover:'SALA SECRETA', needs:[]}
    ],
    MAP_DISCOVERY: [
      {hook:'MIRA ESTE MAPA', voice:'Este es {MAP}: una sala secreta con una caja fuerte al final. Pasa por las salas y llega hasta el tesoro. Código {CODE}.', title:'MIRA ESTE MAPA', cover:'MIRA ESTE MAPA', needs:[]},
      {hook:'DOS SECRETOS EN MI MAPA', voice:'En {MAP} hay XP por el camino y una caja fuerte en la sala final. ¿Llegas hasta el final? Código {CODE}.', title:'LOS SECRETOS DEL MAPA', cover:'¿LLEGAS?', needs:[]}
    ]
  },
  en: {
    BR_SKINS: [
      {hook:'HOW DO I LEVEL UP SO FAST?', voice:'How do I level up so fast with all these skins? By playing my map {MAP}: it gives XP and has in-match rewards, like the vault full of gold. Code {CODE}.', title:'HOW DO I LEVEL UP SO FAST?', cover:'HOW SO FAST?', needs:['xp_en_mapa']},
      {hook:'WHICH ONE IS YOUR FAVORITE?', voice:'Check out all these skins in Battle Royale. Which one would you pick? And when you want XP and in-match rewards, play my map {MAP}. Code {CODE}.', title:'WHICH IS YOUR FAVORITE?', cover:'PICK ONE!', needs:[]}
    ],
    FREE_SKIN: [
      {hook:'WANT TO GET {SKIN}?', mid:'LOOK AT THIS SKIN', reveal:'HOW DO YOU UNLOCK IT?', voice:'Want to get {SKIN}? Check out the outfit and its details. Then discover what rewards you can find inside my island: look for the safe or cash register and see what appears. Code on screen.', title:'HOW TO GET {SKIN}?', cover:'WANT {SKIN}?', needs:[]},
      {hook:'EVERYONE WANTS {SKIN}!', mid:'LOOK AT THE DETAILS', reveal:'DISCOVER REWARDS', voice:'Everyone wants to unlock {SKIN}. Look how it appears in the game. Then explore the secret reward areas in my island: reach the final room and find the safe. Code on screen.', title:'HOW TO UNLOCK {SKIN}?', cover:'DISCOVER REWARDS!', needs:[]}
    ],
    MACHINE_SKIN: [
      {hook:'WANT TO FIND {SKIN}?', mid:'FIND THE REWARD ROOM', voice:'Want to get {SKIN}? Check out this outfit, then discover the reward room in my island: find the safe or cash register and see what appears inside the match. Code on screen.', title:'{SKIN} AND OUR MAP', cover:'CHECK THIS SKIN', needs:[]},
      {hook:'WHAT IS IN THE SAFE?', mid:'PRESS X', reveal:'LOOK WHO APPEARS!', reveal2:'{SKIN}', reward:'caja', voice:'Jump into {MAP} with code {CODE}, reach the final room and open the safe. I press X and… look who shows up in the match: {SKIN}!', title:'WHAT DROPS HERE?', cover:'WHAT DROPS?', needs:[]},
      {hook:'WAIT FOR THE END…', mid:'THE CASH REGISTER', reveal:'NO WAY!', reveal2:'{SKIN}', reward:'caja', voice:'I run through {MAP} to the treasure room, hit the cash register and… look what appears in the match. {SKIN}! Code {CODE}.', title:'SEE WHAT DROPS', cover:'PRESS X!', needs:[]},
      {hook:'TRY THE XP NODE!', mid:'+XP', reveal:'NO WAY!', reveal2:'{SKIN}', reward:'nodo_xp', voice:'There is an XP node in {MAP}. I walk up, activate it and… look what appears inside the match: {SKIN}! Code {CODE}.', title:'THE XP NODE', cover:'WHAT DROPS?', needs:['xp_en_mapa']}
    ],
    SKIN_BUNDLE: [
      {hook:'WANT THESE SKINS?', mid:'CHECK THE BUNDLE', voice:'Look at these skins. Which one would you like to unlock first? For in-game rewards and secrets, explore the secret room in my island. Code on screen.', title:'WHICH WOULD YOU GET?', cover:'WANT THEM?', needs:[]}
    ],
    SKIN_PLAY: [
      {hook:'WANT TO GET {SKIN}?', mid:'LOOK HOW IT APPEARS', voice:'Want to get {SKIN}? Look how it appears in the game. You can also discover rewards inside my island: reach the secret room and check the safe. The map code is on screen.', title:'HOW TO GET {SKIN}?', cover:'WANT {SKIN}?', needs:[]},
      {hook:'CHECK OUT THIS SKIN!', mid:'WHAT CAN YOU FIND?', voice:'Here is {SKIN} inside Fortnite. Looking for rewards? Explore the hidden room in my island and see what appears by the cash register. Code on screen.', title:'{SKIN} AND SECRET REWARDS', cover:'FIND THE REWARDS!', needs:[]}
    ],
    STREAMER_REACTION: [
      {hook:'LOOK AT HIS FACE!', voice:'This is how he reacted to {SKIN}. He could not believe it. Your turn: enter code {CODE} and jump into {MAP}.', title:'HIS REACTION', cover:'NO WAY!', needs:[]}
    ],
    FREE_VBUCKS: [
      {hook:'LOOK AT THAT V-BUCKS SCREEN!', voice:'Look at that reaction to the V-Bucks screen. Real, glitch or edit? Heads up: this is not a way to get V-Bucks. For secret in-game rewards, find the safe in {MAP}, code {CODE}.', title:'REAL V-BUCKS?', cover:'REAL OR FAKE?', needs:[]}
    ],
    FREE_TOKEN: [
      {hook:'WHAT ABOUT THE PIRATE TOKEN?', mid:'THE SECRET ROOM', voice:'Check out these Pirate token clips and rumors. In our map {MAP} you can explore the safe room and cash register. What do you think about the token? Code {CODE}.', title:'PIRATE TOKEN TALK', cover:'PIRATE TOKEN?', needs:[]},
      {hook:'WHERE DOES THE PIRATE TOKEN SHOW UP?', mid:'THE SAFE', reveal:'PIRATE TOKEN!', reward:'token', voice:'In {MAP}, the Pirate token shows up when you open the safe or the cash register in the final room. Watch what appears inside the match. Code {CODE}.', title:'THE TOKEN IN THE SAFE', cover:'PIRATE TOKEN', needs:['token_pirata_en_mapa']},
      {hook:'NOBODY CHECKS THE REGISTER…', mid:'THE CASH REGISTER', reveal:'PIRATE TOKEN!', reward:'token', voice:'Almost nobody reaches the cash register in {MAP}. Cross the secret room, hit it and watch the Pirate token appear in the match. Code {CODE}.', title:'TOKEN IN THE REGISTER', cover:'CAN YOU FIND IT?', needs:['token_pirata_en_mapa']}
    ],
    STORY_TOKEN: [
      {hook:'MY FRIEND SHOWED ME A TOKEN…', voice:'A friend showed me a Pirate token video. I explored the secret room in {MAP} and found the safe. What do you think happens next? Code {CODE}.', title:'TOKEN STORY', cover:'WHAT IS INSIDE?', needs:[]},
      {hook:'I DID NOT BELIEVE IT…', reveal:'PIRATE TOKEN!', reward:'token', voice:'A friend told me the Pirate token shows up in a map. I did not believe him. I typed code {CODE}, jumped into {MAP}, opened the safe… and look what appeared in the match.', title:'PIRATE TOKEN', cover:'WAS IT TRUE?', needs:['token_pirata_en_mapa']}
    ],
    PICKAXE_ITEM: [
      {hook:'WANT TO GET THIS PICKAXE?', mid:'LOOK AT THIS ITEM', voice:'Would you like to get this pickaxe? Check out the details. To discover hidden in-game rewards, find the safe in my island. The code is on screen.', title:'HOW TO GET THIS PICKAXE?', cover:'WANT IT?', needs:[]}
    ],
    FORTNITE_NEWS: [
      {hook:'DID YOU SEE THE UPDATE?', reveal:'WHAT CHANGED?', voice:'This is what everyone is talking about in Fortnite today. Always check what is confirmed and what is just a screenshot. Meanwhile, jump into {MAP} with code {CODE}.', title:'EVERYONE TALKS ABOUT THIS', cover:'REAL OR FAKE?', needs:[]},
      {hook:'TRENDING TODAY!', reveal:'WHAT DO YOU THINK?', voice:'Today in Fortnite. Do you believe it or is it fake? Tell me in the comments. And to play, {MAP}, code {CODE}.', title:'TRENDING TODAY', cover:'DID YOU SEE IT?', needs:[]},
      {hook:'WHAT ABOUT THE PIRATE TOKEN?', reveal:'IN MY MAP!', reward:'token', voice:'Everyone is talking about the Pirate token. In {MAP} you can see it when you open the safe or the cash register, inside the match. Code {CODE}.', title:'TOKEN: WHAT YOU SEE IN MY MAP', cover:'DID YOU SEE IT?', needs:['token_pirata_en_mapa']}
    ],
    TOP_COMPARISON: [
      {hook:'WHICH IS BETTER?', voice:'This one or this one. Both are amazing, but only one wins. Comment your pick and play {MAP} with code {CODE}.', title:'WHO WINS?', cover:'WHICH IS BETTER?', needs:[]}
    ],
    FORTNITE_GLITCH: [
      {hook:'THIS SHOULD NOT HAPPEN', voice:'Look what happens here, nobody expected it. Fortnite has secrets almost nobody knows. Try our map {MAP} with code {CODE}.', title:'A BUG?', cover:'A BUG?', needs:[]},
      {hook:'GLITCH OR EDIT?', voice:'Is this a real bug or an edit? I am not sure. Tell me what you think in the comments. Then, {MAP} with code {CODE}.', title:'REAL OR FAKE?', cover:'REAL OR FAKE?', needs:[]}
    ],
    SKIN_GLITCH: [
      {hook:'{SKIN} GLITCH?', voice:'People say there is a bug with {SKIN}. Careful, it is a rumor and not confirmed: it could be an edit. Real or fake? Meanwhile, {MAP}, code {CODE}.', title:'{SKIN} GLITCH?', cover:'REAL OR FAKE?', needs:[]}
    ],
    TOKEN_GLITCH: [
      {hook:'PIRATE TOKEN GLITCH?', voice:'People are talking about a supposed Pirate token glitch. It is a rumor, nothing official. Real or fake? And to play, {MAP} with code {CODE}.', title:'TOKEN GLITCH?', cover:'REAL OR FAKE?', needs:[]},
      {hook:'A TOKEN TRICK?', reveal:'THE SAFE!', reward:'token', voice:'Some say the token comes from a trick. What I can show you is what appears when you open the safe in {MAP}, inside the match. Code {CODE}.', title:'TOKEN TRICK?', cover:'WHAT DO YOU THINK?', needs:['token_pirata_en_mapa']}
    ],
    VBUCKS_GLITCH: [
      {hook:'V-BUCKS GLITCH?', voice:'People say there is a V-Bucks glitch. Careful: there are no free V-Bucks tricks and many are scams. Real or fake? Play safe in {MAP}, code {CODE}.', title:'FREE V-BUCKS?', cover:'REAL OR FAKE?', needs:[]}
    ],
    MAP_REWARD: [
      {hook:'HAVE YOU SEEN THIS MAP?', voice:'Take a look at this area in {MAP}. Can you find every hidden corner? Try code {CODE} to explore it.', title:'EXPLORE OUR MAP', cover:'CHECK THIS MAP', needs:[]},
      {hook:'MY MAP HAS A SECRET ROOM…', mid:'FOLLOW THE HALLWAY…', reveal:'THE VAULT!', voice:'My map has a secret room. Pass the XP zone and run down the pink hallway to the vault… and look what is inside. Jump into {MAP} with code {CODE} and find it.', title:'SECRET ROOM', cover:'SECRET ROOM', needs:[]}
    ],
    MAP_DISCOVERY: [
      {hook:'CHECK THIS MAP', voice:'Inside {MAP}, discover a secret room and a vault with hidden rewards. Run through the rooms and reach the treasure. Code {CODE}.', title:'CHECK THIS MAP', cover:'CHECK THIS MAP', needs:[]}
    ]
  }
};

// Textos de publicación por idioma
// note = aviso honesto que se añade a la descripción en los formatos con recompensas, token, pavos o bugs
window.PZ_PUB = {
  es:{verifiedNewsNote:'📰 Golden Week: evento oficial de Fortnite. Las probabilidades aumentan, pero ningún premio está garantizado. Verifica las capturas no atribuidas.', name:'Español', how:'Cómo entrar: Fortnite → Descubrir → busca el código {CODE}', cta:'¡Prueba el mapa y comenta qué te sale!', tags:'fortnite,fortnite en español,fortnite latino,fortnite españa,fortnite mexico,fortnite argentina,codigo fortnite,mapa fortnite,skins fortnite,{SKINTAG},lucky 1v1,premiazo,shorts', hash:'#fortnite #fortniteespañol #shorts #fortnitelatino #fortnitecodigo', note:'ℹ️ Lo que aparece en el mapa se ve dentro de la partida; no se añade a tu cuenta de Fortnite. Las noticias verificadas se distinguen de capturas, rumores o recreaciones no confirmadas.'},
  en:{verifiedNewsNote:'📰 Golden Week is an official Fortnite event. Odds are boosted, not guaranteed. Unverified screenshots are not official announcements.', name:'English', how:'How to play: Fortnite → Discover → search code {CODE}', cta:'Try the map and comment what you get!', tags:'fortnite,fortnite map code,fortnite creative,fortnite skins,{SKINTAG},lucky 1v1,premiazo,shorts', hash:'#fortnite #shorts #fortnitecreative', note:'ℹ️ What appears in the map is shown inside the match; it is not added to your Fortnite account. Verified news is separate from unverified screenshots, rumors or edits.'},
  pt:{verifiedNewsNote:'📰 Golden Week é um evento oficial de Fortnite. Chances maiores não garantem recompensas.', name:'Português (BR)', how:'Como entrar: Fortnite → Descobrir → procure o código {CODE}', cta:'Teste o mapa e comente o que saiu pra você!', tags:'fortnite,codigo fortnite,mapa fortnite,skins fortnite,{SKINTAG},lucky 1v1,premiazo,shorts', hash:'#fortnite #shorts #fortnitebrasil', note:'ℹ️ O que aparece no mapa é mostrado dentro da partida; não é adicionado à sua conta do Fortnite. Notícias verificadas são diferentes de capturas ou rumores não confirmados.'},
  fr:{verifiedNewsNote:'📰 Golden Week est un événement officiel Fortnite. Les chances augmentent, sans garantie de récompense.', name:'Français', how:'Comment jouer : Fortnite → Découvrir → cherche le code {CODE}', cta:'Teste la map et dis-moi ce que tu obtiens !', tags:'fortnite,code fortnite,map fortnite,skins fortnite,{SKINTAG},lucky 1v1,premiazo,shorts', hash:'#fortnite #shorts #fortnitefr', note:'ℹ️ Ce qui apparaît dans la map est visible pendant la partie ; ce n’est pas ajouté à ton compte Fortnite. Les tweets et bugs de la vidéo sont des rumeurs non confirmées.'}
};

// Títulos y cierres traducidos para PT y FR (se basan en la versión EN)
window.PZ_TITLE_TR = {
  pt:{'NEW SKIN!':'SKIN NOVA!','PIRATE TOKEN':'TOKEN PIRATA','WHICH ONE?':'QUAL VOCÊ ESCOLHE?','HIS REACTION':'A REAÇÃO DELE','LOOK AT THIS':'OLHA ISSO','WANT IT?':'VOCÊ QUER?','A BUG?':'UM BUG?','NEW IN FORTNITE':'NOVIDADE NO FORTNITE','WHO WINS?':'QUAL GANHA?','SEE WHAT DROPS':'OLHA O QUE SAI','LOOK AT THIS SKIN':'OLHA ESSA SKIN','SEE WHAT YOU GET':'OLHA O QUE VOCÊ GANHA','WHAT DROPS HERE?':'O QUE SAI AQUI?','WHAT IS INSIDE?':'O QUE TEM DENTRO?','NEWS: PIRATE TOKEN':'NOTÍCIA: TOKEN PIRATA','EVERYONE TALKS ABOUT THIS':'TODO MUNDO FALA DISSO','CHECK THIS MAP':'OLHA ESSE MAPA','HOW HE GOT IT':'COMO ELE CONSEGUIU','ALL SECRETS TO GET THE TOKEN':'TODOS OS SEGREDOS DO TOKEN','FREE XP IN FORTNITE':'XP GRÁTIS NO FORTNITE','FREE PIRATE TOKEN':'TOKEN PIRATA GRÁTIS',
      'SECRET ROOM':'SALA SECRETA','HOW DO I LEVEL UP SO FAST?':'COMO EU SUBO DE NÍVEL TÃO RÁPIDO?','WHICH IS YOUR FAVORITE?':'QUAL É A SUA FAVORITA?','THE XP NODE':'O NÓ DE XP','REAL V-BUCKS?':'V-BUCKS DE VERDADE?','THE TOKEN IN THE SAFE':'O TOKEN NO COFRE','TOKEN IN THE REGISTER':'TOKEN NA CAIXA REGISTRADORA','TRENDING TODAY':'EM ALTA HOJE','TOKEN: WHAT YOU SEE IN MY MAP':'TOKEN: O QUE APARECE NO MEU MAPA','REAL OR FAKE?':'REAL OU FAKE?','{SKIN} GLITCH?':'BUG DA {SKIN}?','TOKEN GLITCH?':'BUG DO TOKEN?','TOKEN TRICK?':'TRUQUE DO TOKEN?','FREE V-BUCKS?':'V-BUCKS GRÁTIS?','{SKIN} IS HERE':'{SKIN} CHEGOU','{SKIN} IN GAME':'{SKIN} NA PARTIDA','THIS IS {SKIN}':'ASSIM É A {SKIN}'},
  fr:{'NEW SKIN!':'NOUVEAU SKIN !','PIRATE TOKEN':'JETON PIRATE','WHICH ONE?':'LEQUEL TU CHOISIS ?','HIS REACTION':'SA RÉACTION','LOOK AT THIS':'REGARDE ÇA','WANT IT?':'TU LE VEUX ?','A BUG?':'UN BUG ?','NEW IN FORTNITE':'NOUVEAU SUR FORTNITE','WHO WINS?':'QUI GAGNE ?','SEE WHAT DROPS':'REGARDE CE QUI TOMBE','LOOK AT THIS SKIN':'REGARDE CE SKIN','SEE WHAT YOU GET':'REGARDE CE QUE TU GAGNES','WHAT DROPS HERE?':"QU'EST-CE QUI TOMBE ?",'WHAT IS INSIDE?':"QU'Y A-T-IL DEDANS ?",'NEWS: PIRATE TOKEN':'INFO : JETON PIRATE','EVERYONE TALKS ABOUT THIS':'TOUT LE MONDE EN PARLE','CHECK THIS MAP':'REGARDE CETTE MAP','HOW HE GOT IT':'COMMENT IL L’A EU','ALL SECRETS TO GET THE TOKEN':'TOUS LES SECRETS DU JETON','FREE XP IN FORTNITE':'XP GRATUIT SUR FORTNITE','FREE PIRATE TOKEN':'JETON PIRATE GRATUIT',
      'SECRET ROOM':'SALLE SECRÈTE','HOW DO I LEVEL UP SO FAST?':'COMMENT JE MONTE DE NIVEAU SI VITE ?','WHICH IS YOUR FAVORITE?':'C’EST QUOI TON PRÉFÉRÉ ?','THE XP NODE':'LE NŒUD D’XP','REAL V-BUCKS?':'DES VRAIS V-BUCKS ?','THE TOKEN IN THE SAFE':'LE JETON DANS LE COFFRE','TOKEN IN THE REGISTER':'LE JETON DANS LA CAISSE','TRENDING TODAY':'TENDANCE DU JOUR','TOKEN: WHAT YOU SEE IN MY MAP':'JETON : CE QU’ON VOIT DANS MA MAP','REAL OR FAKE?':'VRAI OU FAKE ?','{SKIN} GLITCH?':'BUG DE {SKIN} ?','TOKEN GLITCH?':'BUG DU JETON ?','TOKEN TRICK?':'ASTUCE DU JETON ?','FREE V-BUCKS?':'V-BUCKS GRATUITS ?','{SKIN} IS HERE':'{SKIN} EST LÀ','{SKIN} IN GAME':'{SKIN} EN PARTIE','THIS IS {SKIN}':'VOICI {SKIN}'}
};

// Hechos. token_pirata_en_mapa también se da por demostrado si la biblioteca tiene los DOS clips propios
// (caja fuerte/registradora + aparición real del token en el mapa): ver tokenEvidence() en app.js.
window.PZ_DEFAULT_FACTS = [
  {feature_id:'codigo_isla', claim:'El código del mapa es 2678-6238-9804', verified:true},
  {feature_id:'xp_en_mapa', claim:'En el mapa se consigue XP', verified:true},
  {feature_id:'token_pirata_en_mapa', claim:'El token pirata se ve dentro del mapa al abrir la caja fuerte o la registradora (solo en la partida, no se añade a la cuenta)', verified:false}
];
