/* PREMIAZO v5.9.5 · réplicas para LUCKY 1V1. Generado por gen595.py. */
(function(){ var A = {
 "version": "5.9.5",
 "templates": [
  {
   "category": "skin",
   "exact": true,
   "replica": true,
   "viral": true,
   "lucky_replica": true,
   "captions": "audio",
   "claims_obtention": false,
   "requisitos": {
    "idioma": "es",
    "motivo": "La voz original está en español."
   },
   "source": "v5.9.5 · réplica de los Shorts LMPLAY (V7–V11) adaptada a LUCKY 1V1",
   "id": "R595_LUCKY_VOZ",
   "name": "Réplica Lucky 1V1 · voz original con la skin (V9/V10)",
   "reference": "V9 Yuri / V10 Natsuki · cortes 2,43 · 3,75 · 5,70 · 6,40 · 7,30 · 8,00 · 8,70",
   "audio": {
    "por_skin": {
     "YURI": [
      "AUD_LMPLAY_YURI_V9"
     ],
     "NATSUKI": [
      "AUD_LMPLAY_NATSUKI_V10"
     ]
    },
    "cut": 8.7,
    "mute": [
     [
      3.32,
      4.1
     ]
    ],
    "replace": {
     "L": "PREMIAZO",
     "M": ""
    },
    "music_after": true
   },
   "overlays": [
    {
     "type": "flecha_roja",
     "t0": 1.33,
     "t1": 2.43,
     "x": 830,
     "y": 520,
     "rot": 0.65
    }
   ],
   "scenes": [
    {
     "id": "gancho_taquilla",
     "start": 0,
     "end": 1.3,
     "duration_s": 1.3,
     "roles": [
      "skin_taquilla",
      "skin_lobby",
      "skin_gameplay_br"
     ],
     "pick": 9,
     "prefer": "taquilla|tienda|lobby"
    },
    {
     "id": "gancho_detalle",
     "start": 1.3,
     "end": 2.43,
     "duration_s": 1.13,
     "roles": [
      "skin_taquilla",
      "skin_gameplay_br",
      "skin_lobby"
     ],
     "merge_prev": true
    },
    {
     "id": "lucky_busqueda",
     "start": 2.43,
     "end": 3.75,
     "duration_s": 1.32,
     "roles": [
      "isla_busqueda_codigo"
     ],
     "hint": {
      "path": "PREMIAZO_Biblioteca_V2/07_CLIPS_NUESTRO_MAPA/Menu_con_el_codigo/MAPA__menu_codigo_y_isla__V916.mp4",
      "in": 0.45
     },
     "function": "busca en la lupa → nuestro código (resultados ya cargados)"
    },
    {
     "id": "lucky_isla",
     "start": 3.75,
     "end": 5.7,
     "duration_s": 1.95,
     "roles": [
      "isla_cierre_codigo",
      "isla_busqueda_codigo"
     ],
     "hint": {
      "path": "PREMIAZO_Biblioteca_V2/07_CLIPS_NUESTRO_MAPA/Menu_con_el_codigo/MAPA__menu_favorito_y_me_gusta__V916.mp4",
      "in": 0.1
     },
     "function": "entra en el mapa y dale a seguir → portada de Lucky 1V1 ya cargada"
    },
    {
     "id": "planeo",
     "start": 5.7,
     "end": 6.4,
     "duration_s": 0.7,
     "roles": [
      "otra_isla_lanzamiento",
      "otra_isla_recorrido"
     ],
     "prefer": "planeo|lanzamiento|alas",
     "only": "planeo|lanzamiento|alas|pasillo|recorrido",
     "lucky_alt": {
      "roles": [
       "isla_recorrido",
       "isla_pasillo"
      ],
      "only": "recorrido|pasillo",
      "prefer": "pasillo"
     },
     "function": "vendrás hacia… (gameplay de apoyo)"
    },
    {
     "id": "regalo",
     "start": 6.4,
     "end": 7.3,
     "duration_s": 0.9,
     "roles": [
      "otra_isla_regalo_gigante",
      "otra_isla_regalos"
     ],
     "prefer": "regalo_gigante",
     "only": "regalo",
     "lucky_alt": {
      "roles": [
       "isla_maquina_interaccion",
       "isla_boveda"
      ],
      "only": "caja|maquina",
      "prefer": "caja"
     },
     "function": "este regalo"
    },
    {
     "id": "sala",
     "start": 7.3,
     "end": 8.0,
     "duration_s": 0.7,
     "roles": [
      "otra_isla_sala_secreta",
      "otra_isla_boveda"
     ],
     "prefer": "sala_secreta",
     "only": "sala|regalo_rojo|boveda",
     "lucky_alt": {
      "roles": [
       "isla_boveda",
       "isla_recorrido"
      ],
      "only": "boveda|tesoro|sala",
      "prefer": "sala_y_premios|entrada_y_sala|boveda"
     },
     "function": "te llevará a esta…"
    },
    {
     "id": "lucky_boveda",
     "start": 8.0,
     "end": 8.7,
     "duration_s": 0.7,
     "roles": [
      "isla_boveda",
      "isla_maquina_interaccion"
     ],
     "hint": {
      "path": "PREMIAZO_Biblioteca_V2/07_CLIPS_NUESTRO_MAPA/Gameplay/05_TESORO_Y_BOVEDA/MAPA__tesoro_boveda__pasillo_y_sala__IDC02__D8p5s__V916.mp4",
      "in": 6.0
     },
     "function": "sala secreta → caja fuerte de Lucky 1V1"
    },
    {
     "id": "skin_juego_1",
     "start": 8.7,
     "end": 9.5,
     "duration_s": 0.8,
     "roles": [
      "skin_gameplay_br"
     ],
     "optional": true,
     "only": "gameplay",
     "variants": true,
     "function": "gameplay de la skin"
    },
    {
     "id": "skin_juego_2",
     "start": 9.5,
     "end": 10.3,
     "duration_s": 0.8,
     "roles": [
      "skin_gameplay_br"
     ],
     "optional": true,
     "only": "gameplay",
     "variants": true,
     "function": "gameplay de la skin"
    },
    {
     "id": "cierre",
     "start": 10.3,
     "end": 12.1,
     "duration_s": 1.8,
     "roles": [
      "skin_taquilla",
      "skin_lobby",
      "skin_gameplay_br",
      "isla_cierre_codigo"
     ],
     "v595_end": true,
     "pick": -1,
     "reuse": true,
     "prefer": "taquilla|tienda|lobby",
     "function": "cierre: skin + LUCKY 1V1 + código"
    }
   ],
   "duration_s": 12.1
  },
  {
   "category": "skin",
   "exact": true,
   "replica": true,
   "viral": true,
   "lucky_replica": true,
   "captions": "audio",
   "claims_obtention": false,
   "requisitos": {
    "idioma": "es",
    "motivo": "La voz original está en español."
   },
   "source": "v5.9.5 · réplica de los Shorts LMPLAY (V7–V11) adaptada a LUCKY 1V1",
   "id": "R595_LUCKY_SIN_INTRO",
   "name": "Réplica Lucky 1V1 · cualquier skin (voz desde «busca en la lupa»)",
   "hook_on_screen": true,
   "reference": "V7 Ariella / V8 Hope / V11 Midas (sin pista propia): gancho en pantalla 0,9 s + cuerpo común de la voz",
   "audio": {
    "partes": [
     {
      "id": "AUD_LMPLAY_IMPACTO",
      "at": 0
     },
     {
      "id": "AUD_LMPLAY_CUERPO",
      "at": 0.9,
      "to": 6.27
     }
    ],
    "cut": 7.17,
    "mute": [
     [
      1.79,
      2.57
     ]
    ],
    "replace": {
     "L": "PREMIAZO",
     "M": ""
    },
    "music_after": true
   },
   "overlays": [],
   "scenes": [
    {
     "id": "gancho_taquilla",
     "start": 0,
     "end": 0.9,
     "duration_s": 0.9,
     "roles": [
      "skin_taquilla",
      "skin_lobby",
      "skin_gameplay_br"
     ],
     "pick": 9,
     "prefer": "taquilla|tienda|lobby"
    },
    {
     "id": "lucky_busqueda",
     "start": 0.9,
     "end": 2.22,
     "duration_s": 1.32,
     "roles": [
      "isla_busqueda_codigo"
     ],
     "hint": {
      "path": "PREMIAZO_Biblioteca_V2/07_CLIPS_NUESTRO_MAPA/Menu_con_el_codigo/MAPA__menu_codigo_y_isla__V916.mp4",
      "in": 0.45
     },
     "function": "busca en la lupa → nuestro código (resultados ya cargados)"
    },
    {
     "id": "lucky_isla",
     "start": 2.22,
     "end": 4.17,
     "duration_s": 1.95,
     "roles": [
      "isla_cierre_codigo",
      "isla_busqueda_codigo"
     ],
     "hint": {
      "path": "PREMIAZO_Biblioteca_V2/07_CLIPS_NUESTRO_MAPA/Menu_con_el_codigo/MAPA__menu_favorito_y_me_gusta__V916.mp4",
      "in": 0.1
     },
     "function": "entra en el mapa y dale a seguir → portada de Lucky 1V1 ya cargada"
    },
    {
     "id": "planeo",
     "start": 4.17,
     "end": 4.87,
     "duration_s": 0.7,
     "roles": [
      "otra_isla_lanzamiento",
      "otra_isla_recorrido"
     ],
     "prefer": "planeo|lanzamiento|alas",
     "only": "planeo|lanzamiento|alas|pasillo|recorrido",
     "lucky_alt": {
      "roles": [
       "isla_recorrido",
       "isla_pasillo"
      ],
      "only": "recorrido|pasillo",
      "prefer": "pasillo"
     },
     "function": "vendrás hacia… (gameplay de apoyo)"
    },
    {
     "id": "regalo",
     "start": 4.87,
     "end": 5.77,
     "duration_s": 0.9,
     "roles": [
      "otra_isla_regalo_gigante",
      "otra_isla_regalos"
     ],
     "prefer": "regalo_gigante",
     "only": "regalo",
     "lucky_alt": {
      "roles": [
       "isla_maquina_interaccion",
       "isla_boveda"
      ],
      "only": "caja|maquina",
      "prefer": "caja"
     },
     "function": "este regalo"
    },
    {
     "id": "sala",
     "start": 5.77,
     "end": 6.47,
     "duration_s": 0.7,
     "roles": [
      "otra_isla_sala_secreta",
      "otra_isla_boveda"
     ],
     "prefer": "sala_secreta",
     "only": "sala|regalo_rojo|boveda",
     "lucky_alt": {
      "roles": [
       "isla_boveda",
       "isla_recorrido"
      ],
      "only": "boveda|tesoro|sala",
      "prefer": "sala_y_premios|entrada_y_sala|boveda"
     },
     "function": "te llevará a esta…"
    },
    {
     "id": "lucky_boveda",
     "start": 6.47,
     "end": 7.17,
     "duration_s": 0.7,
     "roles": [
      "isla_boveda",
      "isla_maquina_interaccion"
     ],
     "hint": {
      "path": "PREMIAZO_Biblioteca_V2/07_CLIPS_NUESTRO_MAPA/Gameplay/05_TESORO_Y_BOVEDA/MAPA__tesoro_boveda__pasillo_y_sala__IDC02__D8p5s__V916.mp4",
      "in": 6.0
     },
     "function": "sala secreta → caja fuerte de Lucky 1V1"
    },
    {
     "id": "skin_juego_1",
     "start": 7.17,
     "end": 7.97,
     "duration_s": 0.8,
     "roles": [
      "skin_gameplay_br"
     ],
     "optional": true,
     "only": "gameplay",
     "variants": true,
     "function": "gameplay de la skin"
    },
    {
     "id": "skin_juego_2",
     "start": 7.97,
     "end": 8.77,
     "duration_s": 0.8,
     "roles": [
      "skin_gameplay_br"
     ],
     "optional": true,
     "only": "gameplay",
     "variants": true,
     "function": "gameplay de la skin"
    },
    {
     "id": "cierre",
     "start": 8.77,
     "end": 10.57,
     "duration_s": 1.8,
     "roles": [
      "skin_taquilla",
      "skin_lobby",
      "skin_gameplay_br",
      "isla_cierre_codigo"
     ],
     "v595_end": true,
     "pick": -1,
     "reuse": true,
     "prefer": "taquilla|tienda|lobby",
     "function": "cierre: skin + LUCKY 1V1 + código"
    }
   ],
   "duration_s": 10.57
  }
 ],
 "short_names": {
  "TREASURE_HUNTER_HOPE": {
   "es": "HOPE",
   "en": "HOPE"
  }
 }
};
  var D = window.PZ_V59_DATA = window.PZ_V59_DATA || {index:[],templates:[],events:[],masks:{},role_labels:{}};
  D.replica592 = A.templates.concat(D.replica592||[]); D.replica595 = A.templates.map(function(t){return t.id;});
  D.short_names = D.short_names||{}; Object.keys(A.short_names).forEach(function(k){ if(!D.short_names[k]) D.short_names[k] = A.short_names[k]; }); D.version595 = A.version;
})();
