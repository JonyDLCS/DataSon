from sonora_api.services.breaks import competition_ranks, quantile_breaks, rank_value


def test_quantile_breaks_empty():
    assert quantile_breaks([]) == [0, 1, 2, 3, 4, 5]


def test_rank_value():
    values = [1.0, 2.0, 3.0]
    assert rank_value(3.0, values, reverse=True) == 1


def test_rank_ties_share_rank():
    values = [10.0, 10.0, 5.0, 5.0, 1.0]
    assert rank_value(10.0, values, reverse=True) == 1
    assert rank_value(5.0, values, reverse=True) == 2
    assert rank_value(1.0, values, reverse=True) == 3


def test_competition_ranks_on_break_value():
    breaks = quantile_breaks([1, 2, 2, 10, 11])
    assert breaks[0] <= breaks[-1]
    ranks = competition_ranks([2.0, 2.0, 11.0])
    assert ranks[2.0] == 2
    assert ranks[11.0] == 1
