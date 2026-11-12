from sonora_api.services.breaks import quantile_breaks, rank_value


def test_quantile_breaks_empty():
    assert quantile_breaks([]) == [0, 1, 2, 3, 4, 5]


def test_rank_value():
    values = [1.0, 2.0, 3.0]
    assert rank_value(3.0, values, reverse=True) == 1
