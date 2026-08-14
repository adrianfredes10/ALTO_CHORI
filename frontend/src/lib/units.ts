/** Unidades “por pieza” donde tiene sentido sumar de a 1 y cobrar extras. */
const COUNTABLE_UNITS = new Set(['unidad', 'unidades', 'u', 'un', 'porcion', 'porciones', 'pieza', 'piezas'])

export function isCountableUnit(unit: string | null | undefined): boolean {
  if (!unit) return false
  return COUNTABLE_UNITS.has(unit.trim().toLowerCase())
}
