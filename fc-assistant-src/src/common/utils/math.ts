import { map } from "d3";

export function calcularMediana(valores: number[]): number | null {
    if (!valores || valores.length === 0) {
      return null; // Si no hay valores, devolvemos null
    }
  
    const ordenados = valores.sort((a, b) => a - b); // Ordenamos los valores
    const n = ordenados.length;
    
    console.log(ordenados)
    if (n % 2 === 1) {
      return ordenados[Math.floor(n / 2)]; // Si es impar, tomamos el valor del medio
    } else {
      return (ordenados[n / 2 - 1] + ordenados[n / 2]) / 2; // Si es par, promediamos los dos valores centrales
    }
  }
  

export function normalizarVector(vector: any[]): any[] {
    // Obtener el valor mínimo y máximo del atributo 'valor'
    const valores = vector.map(obj => obj.valor);
    let sum = 0;
     valores.map(x => sum += x);
  
    // Normalizar cada objeto en el vector
    return vector.map(obj => ({
      ...obj,
      valor: (obj.valor)/ (sum)  // Aplicamos la normalización
    }));
  }
