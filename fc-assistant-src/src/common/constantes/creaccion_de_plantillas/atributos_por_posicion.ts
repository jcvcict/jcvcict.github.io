import equipos from '../datos_juego/equipos.json'
import ligas from '../datos_juego/ligas.json'
import playstyles from '../datos_juego/playstyles.json'
import nacionalidades from '../datos_juego/nacionalidades.json'
import cardtypes from '../datos_juego/card-type.json'


const roles_options: string[] = [
    "+","++"
]

export const obtener_opciones_requisito_cte:Record<string,string[]> = {
    'play-styles': playstyles,
    'club': equipos,
    'league': ligas,
    'nation': nacionalidades,
    'card-type': cardtypes,
}

const atributos_jugadores_normales: string[] = [
    "pace",
    "acceleration",
    "sprint-speed",
    "shooting",
    "att-position",
    "finishing",
    "shot-power",
    "long-shots",
    "volleys",
    "penalties",
    "passing",
    "vision",
    "crossing",
    "fk-acc",
    "short-pass",
    "long-pass",
    "curve",
    "dribbling",
    "agility",
    "balance",
    "reactions",
    "ball-control",
    "composure",
    "defending",
    "interceptions",
    "heading-acc",
    "def-aware",
    "stand-tackle",
    "slide-tackle",
    "physicality",
    "jumping",
    "stamina",
    "strength",
    "aggression"
];

const atributos_porteros: string[] = [
    "acceleration",
    "sprint-speed",
    "kicking",
    "handling",
    "reflexes",
    "reactions",
    "positioning"
];

const atributos_porteros_separados_en_categorias: Record<string, Array<string>> = {
    "speed": ["acceleration", "sprint-speed"],
    "kicking": [],
    "handling": [],
    "reflexes": [],
    "reactions": [],
    "positioning": [],
}

const atributos_jugadores_normales_separados_en_categorias: Record<string, Array<string>> = {
    "pace": ["acceleration", "sprint-speed"],
    "passing": ["vision", "crossing","fk-acc","short-pass","long-pass","curve"],
    "defending": ["interceptions","heading-acc","def-aware","stand-tackle","slide-tackle"],
    "shooting": [ "att-position","finishing","shot-power","long-shots","volleys","penalties"],
    "dribbling": ["dribbling","agility","balance","reactions","ball-control","composure"],
    "physicality": ["jumping","stamina","strength","aggression"],

}


const atributos_comunes: string[] = [
    "skill-moves",
    "weak-foot",
    "right",
    "left",
]



export const vectores_atributos_por_posicion: Record<string, Array<string>> = {
    'GK': [...atributos_porteros, "Goalkeeper", "Sweeper Keeper", ...atributos_comunes],
    'ST': [...atributos_jugadores_normales, "Advanced Forward", "False 9", "Poacher", "Target Forward", ...atributos_comunes],
    'LW': [...atributos_jugadores_normales, "Inside Forward", "Wide Playmaker", "Winger", ...atributos_comunes],
    'RW': [...atributos_jugadores_normales, "Inside Forward", "Wide Playmaker", "Winger", ...atributos_comunes],
    'CAM': [...atributos_jugadores_normales, "Classic 10", "Half-Winger", "Playmaker", "Shadow Striker", ...atributos_comunes],
    'LM': [...atributos_jugadores_normales, "Inside Forward", "Wide Midfielder", "Wide Playmaker", "Winger", ...atributos_comunes],
    'RM': [...atributos_jugadores_normales, "Inside Forward", "Wide Midfielder", "Wide Playmaker", "Winger", ...atributos_comunes],
    'CM': [...atributos_jugadores_normales, "Box-To-Box", "Deep-Lying Playmaker", "Half-Winger", "Holding", "Playmaker", ...atributos_comunes],
    'CDM': [...atributos_jugadores_normales, "Centre-Half", "Deep-Lying Playmaker", "Holding", "Wide Half", ...atributos_comunes],
    'CB': [...atributos_jugadores_normales, "Ball-Playing Defender", "Defender", "Stopper", ...atributos_comunes],
    'LB': [...atributos_jugadores_normales, "Attacking Wingback", "Falseback", "Fullback", "Wingback", ...atributos_comunes],
    'RB': [...atributos_jugadores_normales, "Attacking Wingback", "Falseback", "Fullback", "Wingback", ...atributos_comunes]
};

export interface Requisito {
    type: 'Diccionario' | 'Nominal' | 'Numero' | 'RoldeJuego' | 'EstilodeJuego' | string;
    add: boolean;
    value?: any;
    [key: string]: any; // Esto permite indexar con string

    
}

export const arbol_de_requisitos = (pos: string): Record<string, Requisito | Record<string, Requisito>> => ({
    caracteristicas: {
        type: "Diccionario",
        add: false,
        nation: { type: 'Nominal', add: true },
        club: { type: 'Nominal', add: true },
        league: { type: 'Nominal', add: true },
        'principal-position': { type: 'Nominal', add: true },
        'weak-foot': { type: 'Numero', add: true },
        'skill-moves': { type: 'Numero', add: true },
        height: { type: 'Numero', add: true },
        'card-type': {type: 'Nominal', add:true},
        price:{type:'Numero', add: true},
        quimica:{type: 'Quimica',add:true}
    },
    attributes: {
        type: 'Numero',
        add: false,
        value: atributos_por_posicion_separados_en_categorias[pos]['normales'] ?? []
    },
    rols: {
        type: 'Rol',
        add: false,
        value: atributos_por_posicion_separados_en_categorias[pos]['roles']?? [],
        options:roles_options
    },
    'play-styles': { type: 'EstilodeJuego', add: false}, 
    
});

export const atributos_por_posicion_separados_en_categorias: Record<string, Record<string, Record<string, Array<string>> | Array<string>>> = {
    'GK': {
        normales: atributos_porteros_separados_en_categorias,
        roles: ["Goalkeeper", "Sweeper Keeper"],
        comunes: [...atributos_comunes]
    },
    'ST': {
        normales: atributos_jugadores_normales_separados_en_categorias,
        roles: ["Advanced Forward", "False 9", "Poacher", "Target Forward"],
        comunes: [...atributos_comunes]
    },
    'LW': {
        normales: atributos_jugadores_normales_separados_en_categorias,
        roles: ["Inside Forward", "Wide Playmaker", "Winger"],
        comunes: [...atributos_comunes]
    },
    'RW': {
        normales: atributos_jugadores_normales_separados_en_categorias,
        roles: ["Inside Forward", "Wide Playmaker", "Winger"],
        comunes: [...atributos_comunes]
    },
    'CAM': {
        normales: atributos_jugadores_normales_separados_en_categorias,
        roles: ["Classic 10", "Half-Winger", "Playmaker", "Shadow Striker"],
        comunes: [...atributos_comunes]
    },
    'LM': {
        normales: atributos_jugadores_normales_separados_en_categorias,
        roles: ["Inside Forward", "Wide Midfielder", "Wide Playmaker", "Winger"],
        comunes: [...atributos_comunes]
    },
    'RM': {
        normales: atributos_jugadores_normales_separados_en_categorias,
        roles: ["Inside Forward", "Wide Midfielder", "Wide Playmaker", "Winger"],
        comunes: [...atributos_comunes]
    },
    'CM': {
        normales: atributos_jugadores_normales_separados_en_categorias,
        roles: ["Box-To-Box", "Deep-Lying Playmaker", "Half-Winger", "Holding", "Playmaker"],
        comunes: [...atributos_comunes]
    },
    'CDM': {
        normales: atributos_jugadores_normales_separados_en_categorias,
        roles: ["Centre-Half", "Deep-Lying Playmaker", "Holding", "Wide Half"],
        comunes: [...atributos_comunes]
    },
    'CB': {
        normales: atributos_jugadores_normales_separados_en_categorias,
        roles: ["Ball-Playing Defender", "Defender", "Stopper"],
        comunes: [...atributos_comunes]
    },
    'LB': {
        normales: atributos_jugadores_normales_separados_en_categorias,
        roles: ["Attacking Wingback", "Falseback", "Fullback", "Wingback"],
        comunes: [...atributos_comunes]
    },
    'RB': {
        normales: atributos_jugadores_normales_separados_en_categorias,
        roles: ["Attacking Wingback", "Falseback", "Fullback", "Wingback"],
        comunes: [...atributos_comunes]
    }
};

export const traducciones: Record<string, string> = {
    "card-type": "tipo de carta",
    "height": "altura",
    "principal-position": "posicion principal",
    "league": "liga",
    "club": "equipo",
    "nation": "nacionalidad",
    "caracteristicas": "características",
    "attributes": "atributos",
    "play-styles": "estilos de juego",
    "quimica": "química",
    "price": "precio",
    "rols": "roles",
    "pace": "ritmo",
    "acceleration": "aceleración",
    "sprint-speed": "velocidad de sprint",
    "shooting": "tiros",
    "att-position": "posición en ataque",
    "finishing": "finalización",
    "shot-power": "potencia de tiro",
    "long-shots": "tiros largos",
    "volleys": "voleas",
    "penalties": "penales",
    "passing": "pase",
    "vision": "visión",
    "crossing": "centros",
    "fk-acc": "precisión en tiros libres",
    "short-pass": "pase corto",
    "long-pass": "pase largo",
    "curve": "curvatura",
    "dribbling": "dribbling",
    "agility": "agilidad",
    "balance": "equilibrio",
    "reactions": "reacciones",
    "ball-control": "control de bola",
    "composure": "calma",
    "defending": "defensa",
    "interceptions": "intercepciones",
    "heading-acc": "precisión en cabezazos",
    "def-aware": "conciencia defensiva",
    "stand-tackle": "tackle parado",
    "slide-tackle": "tackle deslizante",
    "physicality": "físico",
    "jumping": "salto",
    "stamina": "resistencia",
    "strength": "fuerza",
    "aggression": "agresión",
    "kicking": "pateo",
    "handling": "manejo",
    "reflexes": "reflejos",
    "positioning": "posicionamiento",
    "skill-moves": "movimientos de habilidad",
    "weak-foot": "pierna débil",
    "right": "derecha",
    "left": "izquierda",
    "Goalkeeper": "Portero",
    "Sweeper Keeper": "Portero Sweeper",
    "Advanced Forward": "Delantero Avanzado",
    "False 9": "Falso-9",
    "Poacher": "Cazador",
    "Target Forward": "Delantero Objetivo",
    "Inside Forward": "Delantero Adelantado",
    "Wide Playmaker": "Creador de Juego Amplio",
    "Winger": "Extremo",
    "Classic 10": "Clásico 10",
    "Half-Winger": "Medio Extremo",
    "Playmaker": "Creador de juego",
    "Shadow Striker": "Delantero Sombra",
    "Box-To-Box": "De Área a Área",
    "Deep-Lying Playmaker": "Creador de juego Profundo",
    "Holding": "Contención",
    "Centre-Half": "Defensa Centro",
    "Ball-Playing Defender": "Defensa Con Balón",
    "Defender": "Defensor",
    "Stopper": "Detenedor",
    "Attacking Wingback": "Carrilero Atacante",
    "Falseback": "Falso Defensa",
    "Fullback": "Lateral",
    "Wingback": "Carrilero",
    "normales": "Atributos",
    "roles": "Roles",
    "comunes": "Características",
    "speed": "Velocidad",
    
    
};
