

class Atributos {
    [key: string]: number | undefined; // Permite acceso dinámico con strings
    'pace'?: number;
    'acceleration'?: number;
    'sprint-speed'?: number;
    'speed'?: number;
    'diving'?: number;
    'kicking'?: number;
    'handling'?: number;
    'reflexes'?: number;
    'reactions'?: number;
    'positioning'?: number;
    'shooting'?: number;
    'att-position'?: number;
    'finishing'?: number;
    'shot-power'?: number;
    'long-shots'?: number;
    'volleys'?: number;
    'penalties'?: number;
    'passing'?: number;
    'vision'?: number;
    'crossing'?: number;
    'fk-acc'?: number;
    'short-pass'?: number;
    'long-pass'?: number;
    'curve'?: number;
    'dribbling'?: number;
    'agility'?: number;
    'balance'?: number;
    'ball-control'?: number;
    'composure'?: number;
    'defending'?: number;
    'interceptions'?: number;
    'heading-acc'?: number;
    'def-aware'?: number;
    'stand-tackle'?: number;
    'slide-tackle'?: number;
    'physicality'?: number;
    'jumping'?: number;
    'stamina'?: number;
    'strength'?: number;
    'aggression'?: number;
}

class Role {
    'position': string;
    'name': string;
    'behaviour': string;
}

export class Jugadores {
    [key: string]: any; 
    '_id': string;
    'card-type': string;
    'name': string;
    'club': string;
    'nation': string;
    'league': string;
    'foot': string;
    'skill-moves': number;
    'weak-foot': number;
    'accelerate': string;
    'height': number;
    'weight': number;
    'shirt-number': number;
    'age': number;
    'added-on': Date;
    'attributes': Atributos;
    'rols': Role[];
    'play-styles': string[];
    'positions': string[];
    'sales': string[];
    'overall': number;
    'price': number = 0;

    constructor() {
        this._id = '';
        this['card-type'] = '';
        this['name'] = '';
        this['club'] = '';
        this['nation'] = '';
        this['league'] = '';
        this['foot'] = '';
        this['skill-moves'] = 0;
        this['weak-foot'] = 0;
        this['accelerate'] = '';
        this['height'] = 0;
        this['weight'] = 0;
        this['shirt-number'] = 0;
        this['age'] = 0;
        this['added-on'] = new Date();
        this['attributes'] = new Atributos();
        this['rols'] = [];
        this['play-styles'] = [];
        this['positions'] = [];
        this['sales'] = [];
        this['overall'] = 0;
    }

    static fromPlainObject(plainObject: any): Jugadores {
        
        const jugador = Object.assign(new Jugadores(), plainObject);
        
        jugador['added-on'] = new Date(plainObject['added-on']);
        
        jugador['attributes'] = Object.assign(new Atributos(), plainObject['attributes']);

    
        jugador['rols'] = plainObject['rols'].map( (r:any) => Object.assign(new Role(), r));
        
        return jugador;
    }

    static buscarAtributo(jugador: any, clave: string): any {
        if (!jugador || typeof jugador !== 'object') return undefined;

        // Si el atributo está directamente en el objeto, lo devolvemos
        if (clave in jugador) return jugador[clave];

        // Buscar recursivamente en cada atributo de tipo objeto
        for (const key in jugador) {
            if (typeof jugador[key] === 'object') {
                const resultado = this.buscarAtributo(jugador[key], clave);
                if (resultado !== undefined) return resultado;
            }
        }

        return undefined; // Si no se encontró, devolvemos undefined
    }
}

