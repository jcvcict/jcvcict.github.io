export class Datos_requisito_numeral{
    operador_comparacion:"menor"|"mayor"|"igual" = "igual";
    valor:number = 0;
}


export class Requisito{
    nombre:string = "";
    tipo:"Nominal"|"Numero" = "Nominal";
    datos:Datos_requisito_numeral|string = "";
    constructor(nombre:string,tipo:"Nominal"|"Numero"){
        this.nombre = nombre;
        this.tipo = tipo;
        if(tipo==="Numero")
            this.datos = new Datos_requisito_numeral();
        else 
            this.datos = "";
    }
}