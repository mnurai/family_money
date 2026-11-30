"""Money formatting shared by the services (NFR-20)."""
from decimal import Decimal


def format_money(value: Decimal) -> str:
    """Format as in the use cases: '25 000 ₸', or '25 000,50 ₸' with kopecks (NFR-20)."""
    value = value.quantize(Decimal("0.01"))
    sign = "−" if value < 0 else ""
    whole, cents = f"{abs(value):.2f}".split(".")
    whole = f"{int(whole):,}".replace(",", " ")
    return f"{sign}{whole} ₸" if cents == "00" else f"{sign}{whole},{cents} ₸"
