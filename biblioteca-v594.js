/* PREMIAZO v5.9.4 · estructuras de producción automática. Generado. */
(function(){ var A = {
 "version": "5.9.4",
 "templates": [
  {
   "id": "V594_SKIN_PLANOS",
   "name": "Skin → planos distintos → cierre",
   "category": "skin",
   "hook_kind": "presentacion",
   "v594": true,
   "source": "v5.9.4 · estructuras de producción",
   "scenes": [
    {
     "id": "skin_gancho",
     "duration_s": 2.0,
     "roles": [
      "skin_taquilla",
      "skin_gameplay_br",
      "skin_lobby"
     ],
     "text": "{{SKIN}}"
    },
    {
     "id": "plano_2",
     "duration_s": 1.9,
     "roles": [
      "skin_gameplay_br"
     ]
    },
    {
     "id": "plano_3",
     "duration_s": 1.9,
     "roles": [
      "skin_gameplay_br"
     ]
    },
    {
     "id": "plano_4",
     "duration_s": 1.8,
     "roles": [
      "skin_gameplay_br"
     ],
     "optional": true
    },
    {
     "id": "skin_cierre",
     "duration_s": 2.2,
     "roles": [
      "skin_taquilla",
      "skin_gameplay_br"
     ],
     "text": "{{SKIN}}"
    },
    {
     "id": "promo_lucky",
     "duration_s": 2.2,
     "roles": [
      "isla_busqueda_codigo",
      "isla_cierre_codigo"
     ],
     "text": "PRUEBA LUCKY 1V1",
     "optional": true,
     "text_en": "TRY LUCKY 1V1",
     "promo": true
    }
   ],
   "duration_s": 8.0
  },
  {
   "id": "V594_SKIN_PREGUNTA",
   "name": "Pregunta → planos de la skin → respuesta",
   "category": "skin",
   "hook_kind": "pregunta",
   "v594": true,
   "source": "v5.9.4 · estructuras de producción",
   "scenes": [
    {
     "id": "pregunta",
     "duration_s": 2.4,
     "roles": [
      "skin_gameplay_br",
      "skin_taquilla"
     ],
     "text": "¿YA LA TIENES?",
     "text_en": "DO YOU HAVE IT?"
    },
    {
     "id": "plano_2",
     "duration_s": 2.0,
     "roles": [
      "skin_gameplay_br",
      "skin_taquilla"
     ]
    },
    {
     "id": "plano_3",
     "duration_s": 2.0,
     "roles": [
      "skin_gameplay_br"
     ],
     "optional": true
    },
    {
     "id": "respuesta",
     "duration_s": 2.4,
     "roles": [
      "skin_gameplay_br",
      "skin_taquilla"
     ],
     "text": "{{SKIN}}"
    },
    {
     "id": "promo_lucky",
     "duration_s": 2.2,
     "roles": [
      "isla_busqueda_codigo",
      "isla_cierre_codigo"
     ],
     "text": "PRUEBA LUCKY 1V1",
     "optional": true,
     "text_en": "TRY LUCKY 1V1",
     "promo": true
    }
   ],
   "duration_s": 6.8
  },
  {
   "id": "V594_COMPARACION_VARIANTES",
   "name": "Comparación: variante normal vs especial",
   "category": "skin",
   "hook_kind": "comparacion",
   "v594": true,
   "source": "v5.9.4 · estructuras de producción",
   "scenes": [
    {
     "id": "especial_1",
     "duration_s": 1.9,
     "roles": [
      "skin_gameplay_br",
      "skin_taquilla"
     ],
     "text": "{{SKIN}}"
    },
    {
     "id": "normal_1",
     "duration_s": 1.9,
     "roles": [
      "skin_variante_base"
     ],
     "text": "NORMAL",
     "text_en": "NORMAL"
    },
    {
     "id": "especial_2",
     "duration_s": 2.0,
     "roles": [
      "skin_gameplay_br"
     ]
    },
    {
     "id": "especial_3",
     "duration_s": 2.0,
     "roles": [
      "skin_gameplay_br"
     ],
     "text": "¿CUÁL PREFIERES?",
     "text_en": "WHICH ONE?"
    },
    {
     "id": "promo_lucky",
     "duration_s": 2.2,
     "roles": [
      "isla_busqueda_codigo",
      "isla_cierre_codigo"
     ],
     "text": "PRUEBA LUCKY 1V1",
     "optional": true,
     "text_en": "TRY LUCKY 1V1",
     "promo": true
    }
   ],
   "duration_s": 7.8
  },
  {
   "id": "V594_RECOMPENSA_APARTE",
   "name": "Recompensa de la skin (escena aparte) → prueba Lucky 1V1",
   "category": "skin",
   "hook_kind": "pregunta",
   "v594": true,
   "source": "v5.9.4 · estructuras de producción",
   "scenes": [
    {
     "id": "recompensa",
     "duration_s": 2.6,
     "roles": [
      "skin_recompensa"
     ],
     "text": "{{SKIN}}"
    },
    {
     "id": "recompensa_b",
     "duration_s": 2.0,
     "roles": [
      "skin_recompensa"
     ],
     "optional": true
    },
    {
     "id": "lucky_codigo",
     "duration_s": 2.4,
     "roles": [
      "isla_busqueda_codigo"
     ],
     "text": "Y AHORA… PRUEBA LUCKY 1V1",
     "text_en": "NOW TRY LUCKY 1V1",
     "promo": true
    },
    {
     "id": "lucky_recorrido",
     "duration_s": 1.8,
     "roles": [
      "isla_recorrido",
      "isla_pasillo"
     ]
    },
    {
     "id": "lucky_x",
     "duration_s": 1.6,
     "roles": [
      "isla_maquina_interaccion"
     ]
    }
   ],
   "duration_s": 8.4
  },
  {
   "id": "V594_REACCION_SKIN",
   "name": "Reacción → skin → prueba Lucky 1V1",
   "category": "skin",
   "hook_kind": "reaccion",
   "v594": true,
   "source": "v5.9.4 · estructuras de producción",
   "scenes": [
    {
     "id": "reaccion",
     "duration_s": 4.0,
     "roles": [
      "reaccion_video"
     ]
    },
    {
     "id": "skin",
     "duration_s": 1.45,
     "roles": [
      "skin_taquilla",
      "skin_gameplay_br"
     ]
    },
    {
     "id": "lucky_codigo",
     "duration_s": 2.2,
     "roles": [
      "isla_busqueda_codigo"
     ],
     "text": "PRUEBA LUCKY 1V1",
     "text_en": "TRY LUCKY 1V1",
     "promo": true
    },
    {
     "id": "lucky_recorrido",
     "duration_s": 1.8,
     "roles": [
      "isla_recorrido"
     ]
    },
    {
     "id": "lucky_x",
     "duration_s": 1.4,
     "roles": [
      "isla_maquina_interaccion"
     ]
    }
   ],
   "duration_s": 10.8
  },
  {
   "id": "V594_SECRETO_ISLA",
   "name": "Gancho → secreto → descubrimiento (otra isla) + Lucky",
   "category": "mapa",
   "hook_kind": "secreto",
   "v594": true,
   "source": "v5.9.4 · estructuras de producción",
   "scenes": [
    {
     "id": "pasillo",
     "duration_s": 2.2,
     "roles": [
      "otra_isla_pasillo",
      "otra_isla_recorrido"
     ]
    },
    {
     "id": "boveda",
     "duration_s": 2.4,
     "roles": [
      "otra_isla_boveda",
      "otra_isla_sala_secreta",
      "otra_isla_pasillo",
      "otra_isla_maquina"
     ]
    },
    {
     "id": "regalos",
     "duration_s": 2.0,
     "roles": [
      "otra_isla_regalos",
      "otra_isla_xp"
     ]
    },
    {
     "id": "xp",
     "duration_s": 1.8,
     "roles": [
      "otra_isla_xp",
      "otra_isla_lanzamiento"
     ],
     "optional": true
    },
    {
     "id": "lucky_cierre",
     "duration_s": 2.4,
     "roles": [
      "isla_busqueda_codigo",
      "isla_cierre_codigo"
     ],
     "text": "PRUEBA LUCKY 1V1",
     "text_en": "TRY LUCKY 1V1",
     "promo": true
    }
   ],
   "needs_other_islands": true,
   "duration_s": 9.0
  },
  {
   "id": "V594_REGALO_GIGANTE",
   "name": "Planeo → regalo gigante → sala secreta (otra isla) + Lucky",
   "category": "mapa",
   "hook_kind": "regalo",
   "v594": true,
   "source": "v5.9.4 · estructuras de producción",
   "scenes": [
    {
     "id": "planeo",
     "duration_s": 1.6,
     "roles": [
      "otra_isla_lanzamiento"
     ]
    },
    {
     "id": "regalo",
     "duration_s": 1.6,
     "roles": [
      "otra_isla_regalo_gigante",
      "otra_isla_regalos"
     ]
    },
    {
     "id": "sala",
     "duration_s": 1.4,
     "roles": [
      "otra_isla_sala_secreta",
      "otra_isla_regalos"
     ]
    },
    {
     "id": "regalo_2",
     "duration_s": 1.6,
     "roles": [
      "otra_isla_regalos"
     ],
     "optional": true
    },
    {
     "id": "lucky_cierre",
     "duration_s": 2.4,
     "roles": [
      "isla_busqueda_codigo",
      "isla_cierre_codigo"
     ],
     "text": "PRUEBA LUCKY 1V1",
     "text_en": "TRY LUCKY 1V1",
     "promo": true
    }
   ],
   "needs_other_islands": true,
   "duration_s": 7.0
  },
  {
   "id": "V594_LUCKY_PROMO_A",
   "name": "Promoción directa Lucky 1V1 · código primero",
   "category": "mapa",
   "hook_kind": "promo",
   "v594": true,
   "source": "v5.9.4 · estructuras de producción",
   "scenes": [
    {
     "id": "codigo",
     "duration_s": 2.4,
     "roles": [
      "isla_busqueda_codigo"
     ],
     "text": "{{CODIGO}}"
    },
    {
     "id": "recorrido",
     "duration_s": 2.2,
     "roles": [
      "isla_recorrido"
     ]
    },
    {
     "id": "maquina_x",
     "duration_s": 1.6,
     "roles": [
      "isla_maquina_interaccion"
     ]
    },
    {
     "id": "boveda",
     "duration_s": 2.2,
     "roles": [
      "isla_boveda"
     ]
    },
    {
     "id": "xp",
     "duration_s": 1.8,
     "roles": [
      "isla_xp"
     ],
     "optional": true
    },
    {
     "id": "cierre",
     "duration_s": 2.0,
     "roles": [
      "isla_cierre_codigo"
     ],
     "text": "PRUEBA LUCKY 1V1",
     "text_en": "TRY LUCKY 1V1"
    }
   ],
   "duration_s": 10.4
  },
  {
   "id": "V594_LUCKY_PROMO_B",
   "name": "Promoción directa Lucky 1V1 · acción primero",
   "category": "mapa",
   "hook_kind": "promo",
   "v594": true,
   "source": "v5.9.4 · estructuras de producción",
   "scenes": [
    {
     "id": "maquina_x",
     "duration_s": 1.8,
     "roles": [
      "isla_maquina_interaccion"
     ]
    },
    {
     "id": "recorrido",
     "duration_s": 2.0,
     "roles": [
      "isla_recorrido"
     ]
    },
    {
     "id": "boveda",
     "duration_s": 2.0,
     "roles": [
      "isla_boveda"
     ],
     "optional": true
    },
    {
     "id": "recorrido_2",
     "duration_s": 1.8,
     "roles": [
      "isla_recorrido",
      "isla_pasillo"
     ]
    },
    {
     "id": "codigo",
     "duration_s": 2.6,
     "roles": [
      "isla_busqueda_codigo",
      "isla_cierre_codigo"
     ],
     "text": "{{CODIGO}}"
    }
   ],
   "duration_s": 8.2
  },
  {
   "id": "V594_MEME_BR",
   "name": "Momento gracioso → situación → desenlace + Lucky",
   "category": "mapa",
   "hook_kind": "meme",
   "v594": true,
   "source": "v5.9.4 · estructuras de producción",
   "scenes": [
    {
     "id": "momento",
     "duration_s": 3.0,
     "roles": [
      "br_momento"
     ]
    },
    {
     "id": "situacion",
     "duration_s": 2.4,
     "roles": [
      "br_momento"
     ]
    },
    {
     "id": "desenlace",
     "duration_s": 2.0,
     "roles": [
      "br_momento"
     ],
     "optional": true
    },
    {
     "id": "lucky_cierre",
     "duration_s": 2.2,
     "roles": [
      "isla_busqueda_codigo",
      "isla_cierre_codigo"
     ],
     "text": "PRUEBA LUCKY 1V1",
     "text_en": "TRY LUCKY 1V1",
     "promo": true
    }
   ],
   "duration_s": 7.6
  },
  {
   "id": "V594_TOKEN_NOTICIA_BR",
   "name": "Noticia del token → token en BR → Lucky",
   "category": "token",
   "hook_kind": "token",
   "v594": true,
   "source": "v5.9.4 · estructuras de producción",
   "scenes": [
    {
     "id": "noticia",
     "duration_s": 2.6,
     "roles": [
      "noticia_evento"
     ]
    },
    {
     "id": "token_br",
     "duration_s": 2.2,
     "roles": [
      "token_cofre_br",
      "token_br_aparicion",
      "token_br_gameplay"
     ]
    },
    {
     "id": "token_br_2",
     "duration_s": 2.0,
     "roles": [
      "token_br_gameplay",
      "token_cofre_br",
      "token_br_aparicion"
     ],
     "optional": true
    },
    {
     "id": "lucky_cierre",
     "duration_s": 2.2,
     "roles": [
      "isla_busqueda_codigo",
      "isla_cierre_codigo"
     ],
     "text": "PRUEBA LUCKY 1V1",
     "text_en": "TRY LUCKY 1V1",
     "promo": true
    }
   ],
   "duration_s": 7.0
  }
 ],
 "default_lists": {
  "FREE_SKIN": [
   "V594_SKIN_PLANOS",
   "V594_SKIN_PREGUNTA",
   "V594_COMPARACION_VARIANTES",
   "V594_REACCION_SKIN",
   "V594_RECOMPENSA_APARTE"
  ],
  "SKIN_PLAY": [
   "V594_SKIN_PLANOS",
   "V594_SKIN_PREGUNTA"
  ],
  "MAP_DISCOVERY": [
   "V594_SECRETO_ISLA",
   "V594_REGALO_GIGANTE",
   "V594_LUCKY_PROMO_A",
   "V594_LUCKY_PROMO_B",
   "V594_MEME_BR"
  ],
  "FREE_TOKEN": [
   "V594_TOKEN_NOTICIA_BR"
  ]
 }
};
  var D = window.PZ_V59_DATA = window.PZ_V59_DATA || {index:[],templates:[],events:[],masks:{},role_labels:{}};
  D.templates = (D.templates||[]).concat(A.templates); D.default_lists = D.default_lists || {};
  Object.keys(A.default_lists).forEach(function(k){ D.default_lists[k] = (D.default_lists[k]||[]).concat(A.default_lists[k]); }); D.version594 = A.version;
})();
