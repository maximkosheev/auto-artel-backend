import re


def validate(value: str) -> bool:
    pattern = re.compile("^[0-9WwEeRrTtYyUuPpAaSsDdFfGgHhJjKkLlZzXxCcVvBbNnMm]{17}$", re.RegexFlag.M)
    return re.match(pattern, value) is not None
