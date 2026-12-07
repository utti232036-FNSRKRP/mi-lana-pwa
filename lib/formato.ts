const moneda = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" });

export function pesos(centavos: number): string {
  return moneda.format(centavos / 100);
}

export function centavosATexto(centavos: number): string {
  return (centavos / 100).toFixed(2);
}

export function fechaCorta(fechaISO: string): string {
  const [a, m, d] = fechaISO.split("-").map(Number);
  return new Date(a, m - 1, d).toLocaleDateString("es-MX", { day: "numeric", month: "short", year: "numeric" });
}

export function nombreMes(mes: string): string {
  const [a, m] = mes.split("-").map(Number);
  return new Date(a, m - 1, 1).toLocaleDateString("es-MX", { month: "long", year: "numeric" });
}
