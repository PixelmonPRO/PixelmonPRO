from datetime import date

Point = tuple[date, int]
Group = list[Point]
MAX_GROUPS = 24


def clusters(days: dict[date, int]) -> dict[date, list[Group]]:
    months: dict[date, list[Group]] = {}
    for day, count in sorted(days.items()):
        if count:
            months.setdefault(day.replace(day=1), []).append([(day, count)])

    def closest(groups):
        def cost(i):
            pair = groups[i] + groups[i + 1]
            return (pair[-1][0] - pair[0][0]).days, sum(n for _, n in pair)
        return min(range(len(groups) - 1), key=cost)

    def combine(groups):
        i = closest(groups)
        groups[i:i + 2] = [groups[i] + groups[i + 1]]

    for groups in months.values():
        if len(groups) > 5:
            while len(groups) > 3:
                combine(groups)
    while sum(map(len, months.values())) > MAX_GROUPS:
        combine(max(months.values(), key=len))
    return months
