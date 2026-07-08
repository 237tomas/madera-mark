export function formatCLP(value: number): string {
  return new Intl.NumberFormat("es-CL", {
    style: "currency",
    currency: "CLP",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatNumero(value: number, maximumFractionDigits = 2): string {
  return new Intl.NumberFormat("es-CL", { maximumFractionDigits }).format(value);
}

// Medida de un producto de madera: espesor y ancho en pulgadas, largo en metros.
// Ej.: formatMedida(2, 5, 3.2) -> "2x5 pulgadas x 3,20 m".
export function formatMedida(
  espesorPulg: number,
  anchoPulg: number,
  largoMetros: number,
): string {
  const largo = new Intl.NumberFormat("es-CL", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(largoMetros);

  return `${formatNumero(espesorPulg)}x${formatNumero(anchoPulg)} pulgadas x ${largo} m`;
}
