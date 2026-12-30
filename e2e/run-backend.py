"""Run existing tests with a disposable session directory and SQLite configuration."""
import os
import sys
import tempfile
from pathlib import Path

root = Path(__file__).resolve().parents[1]
backend = root / "backend"
results = root / "e2e" / "results"
results.mkdir(exist_ok=True)
os.chdir(backend)
sys.path.insert(0, str(backend))
os.environ.pop("BLS_DISPOSABLE_MYSQL_URL", None)
sys.dont_write_bytecode = True

from app.config.testing import TestingConfig
import pytest

with tempfile.TemporaryDirectory(prefix="bls-pytest-sessions-") as directory:
    TestingConfig.SQLALCHEMY_DATABASE_URI = "sqlite:///:memory:"
    TestingConfig.SESSION_FILE_DIR = directory
    sys.exit(pytest.main([
        "-q", "-p", "no:cacheprovider", f"--junitxml={results / 'backend.xml'}",
    ]))
