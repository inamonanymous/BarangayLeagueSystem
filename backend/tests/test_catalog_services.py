import pytest
from sqlalchemy.exc import IntegrityError

from app import create_app
from app.application.catalogs.policies import CatalogConflictError
from app.application.catalogs.services import CatalogService
from app.application.season.services import SeasonService
from app.domain.models.season_sport_divisions import SeasonSportDivision
from app.domain.models.season_sports import SeasonSport
from app.extensions import db


@pytest.fixture()
def catalog_service():
    app = create_app("testing")
    with app.app_context():
        db.drop_all()
        db.create_all()
        yield CatalogService()
        db.session.remove()
        db.drop_all()


def create_season():
    return SeasonService().create_season(name="Summer League", year=2026)


def test_catalog_service_returns_mapped_nested_configuration(catalog_service):
    season = create_season()
    sport = catalog_service.create_sport(season["id"], name=" Basketball ", description="  League  ")
    division = catalog_service.create_division(
        sport["id"],
        name=" Senior ",
        minimum_roster_size=5,
        maximum_roster_size=15,
    )

    configuration = catalog_service.get_season_configuration(season["id"])

    assert sport["name"] == "Basketball"
    assert sport["description"] == "League"
    assert division["name"] == "Senior"
    assert configuration["season"]["name"] == "Summer League"
    assert configuration["sports"] == [
        {
            **sport,
            "divisions": [division],
        }
    ]
    assert isinstance(configuration["season"], dict)
    assert isinstance(configuration["sports"][0]["divisions"][0], dict)


def test_catalog_create_rolls_back_when_unit_of_work_commit_fails(catalog_service, monkeypatch):
    season = create_season()

    def fail_commit():
        raise IntegrityError("commit", {}, Exception("injected failure"))

    monkeypatch.setattr(db.session, "commit", fail_commit)

    with pytest.raises(CatalogConflictError, match="Sport could not be saved"):
        catalog_service.create_sport(season["id"], name="Basketball")

    assert SeasonSport.query.count() == 0


def test_catalog_removal_rolls_back_division_and_sport_together(catalog_service, monkeypatch):
    season = create_season()
    sport = catalog_service.create_sport(season["id"], name="Basketball")
    division = catalog_service.create_division(
        sport["id"],
        name="Senior",
        minimum_roster_size=5,
        maximum_roster_size=15,
    )

    def fail_commit():
        raise IntegrityError("commit", {}, Exception("injected failure"))

    monkeypatch.setattr(db.session, "commit", fail_commit)

    with pytest.raises(CatalogConflictError, match="Sport could not be removed"):
        catalog_service.remove_sport_from_season(season["id"], sport["id"])

    assert SeasonSport.query.count() == 1
    assert SeasonSportDivision.query.filter_by(id=division["id"]).count() == 1
