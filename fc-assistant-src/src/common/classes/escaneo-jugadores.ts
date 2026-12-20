



export class EscaneoJugadores {
    '_id': string;
    'overall': number;
    'url': string;
    'fecha_ultimo_escaneo': Date;
    'insertado': boolean;
    'fecha_ultima_actualizacion_precio': Date;
    'fecha_deteccion_jugador': Date;
    'image-url': string;
    'num_interacciones_dia': Date[];

    constructor() {
        this['_id'] = '';
        this['overall'] = 0;
        this['url'] = '';
        this['fecha_ultimo_escaneo'] = new Date();
        this['insertado'] = false;
        this['fecha_ultima_actualizacion_precio'] = new Date();
        this['fecha_deteccion_jugador'] = new Date();
        this['image-url'] = '';
        this['num_interacciones_dia'] = [];
    }

    static fromPlainObject(plainObject: any): EscaneoJugadores {
        const escaneo = Object.assign(new EscaneoJugadores(), plainObject);
        escaneo['fecha_ultimo_escaneo'] = new Date(plainObject['fecha_ultimo_escaneo']);
        escaneo['fecha_ultima_actualizacion_precio'] = new Date(plainObject['fecha_ultima_actualizacion_precio']);
        escaneo['fecha_deteccion_jugador'] = new Date(plainObject['fecha_deteccion_jugador']);
        escaneo['num_interacciones_dia'] = plainObject['num_interacciones_dia'].map((d: any) => new Date(d));
        return escaneo;
    }
}

