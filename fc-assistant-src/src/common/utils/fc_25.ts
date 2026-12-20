import { Jugadores } from "../classes/jugadores";

function evaluarQuimicaPais(numero: number): number {
    if (numero >= 8.0) {
        return 3.0;
    }
    if (numero >= 5.0) {
        return 2.0;
    }
    if (numero >= 2.0) {
        return 1.0;
    }
    return 0.0;
}

function  evaluarQuimicaEquipo(numero: number): number {
    if (numero >= 7.0) {
        return 3.0;
    }
    if (numero >= 4.0) {
        return 2.0;
    }
    if (numero >= 2.0) {
        return 1.0;
    }
    return 0.0;
}

function  evaluarQuimicaLiga(numero: number): number {
    if (numero >= 8.0) {
        return 3.0;
    }
    if (numero >= 5.0) {
        return 2.0;
    }
    if (numero >= 3.0) {
        return 1.0;
    }
    return 0.0;
}
export function  calcular_quimica(jugadores: any[]) {
    const puntosDeQuimica: number[] = new Array(jugadores.length).fill(0.0);
    const equipos: { [key: string]: number } = {};
    const ligas: { [key: string]: number } = {};
    const nationes: { [key: string]: number } = {};
    let sumarATodasLasLigas = 0.0;
    let sumaATodasLasnationes = 0.0;
    const nombresJugadores: Set<string> = new Set();
    let jugador: any = null;
    let precioTotal = 0.0;
    let puntosDeQuimicaTotales = 0.0;

    for (let i = 0; i < jugadores.length; i++) {
        jugador = jugadores[i];
        if(jugador && jugador.price != 0){
            precioTotal += jugadores[i].price;

            nombresJugadores.add(jugador.name);
            console.log("Jugador Química: ", jugador)
            if (!(jugador['card-type'].includes("Hero") || jugador['card-type'].includes("Heroes") || jugador['card-type'] === "Icon")) {
                equipos[jugador.club] = (equipos[jugador.club] || 0) + 1;
            }
            if (jugador['card-type'] !== "Icon") {
                ligas[jugador.league] = (ligas[jugador.league] || 0) + 1;
            }
            if (!(jugador['card-type'].includes("Hero") || jugador['card-type'].includes("Heroes"))) {
                nationes[jugador.nation] = (nationes[jugador.nation] || 0) + 1;
            }

            if (jugadores[i]['card-type'].includes("Hero") || jugadores[i]['card-type'].includes("Heroes")) {
                puntosDeQuimica[i] = 3.0;
                ligas[jugador.league] = (ligas[jugador.league] || 0) + 1;
                sumaATodasLasnationes += 1;
            } else if (jugadores[i]['card-type'] === "Icon") {
                puntosDeQuimica[i] = 3.0;
                nationes[jugador.nation] = (nationes[jugador.nation] || 0) + 1;
                sumarATodasLasLigas += 1;
            }
        }
    }

    for (let i = 0; i < puntosDeQuimica.length; i++) {
        if (jugadores[i] && puntosDeQuimica[i] !== 3.0) {
            jugador = jugadores[i];
            puntosDeQuimica[i] = evaluarQuimicaPais(nationes[jugador.nation]+ sumaATodasLasnationes) + evaluarQuimicaLiga(ligas[jugador.league] + sumarATodasLasLigas ) + evaluarQuimicaEquipo(equipos[jugador.club]);
            if (puntosDeQuimica[i] > 3.0) {
                puntosDeQuimica[i] = 3.0;
            }
            
        }
        puntosDeQuimicaTotales += puntosDeQuimica[i];
    }

    return puntosDeQuimicaTotales;
}

export function  calcular_precio(jugadores: any[],ignorar_precio:number[]) {
   let precio: number = 0.0;


    for (let i = 0; i < jugadores.length; i++) {
        if(jugadores[i] && ignorar_precio[i] != 1)
        precio += jugadores[i].price
    }



    return precio;
}