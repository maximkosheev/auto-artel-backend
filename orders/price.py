DEFAULT_EXTRA_CHARGE = 0.3


def safe_price(value):
    if value:
        return value + value * DEFAULT_EXTRA_CHARGE
    else:
        return None
