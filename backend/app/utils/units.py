"""Unidades contables (por pieza) donde se permiten extras de a 1."""

COUNTABLE_UNITS = frozenset(
    {"unidad", "unidades", "u", "un", "porcion", "porciones", "pieza", "piezas"}
)


def is_countable_unit(unit: str | None) -> bool:
    if not unit:
        return False
    return unit.strip().lower() in COUNTABLE_UNITS
