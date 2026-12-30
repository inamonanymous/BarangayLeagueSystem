import os
from dotenv import load_dotenv

load_dotenv()


class Config:
    DEFAULT_SECRET_KEY = "dev-secret-key"
    SECRET_KEY = os.getenv("SECRET_KEY", DEFAULT_SECRET_KEY)
    SESSION_COOKIE_SAMESITE = "Lax"
    SQLALCHEMY_DATABASE_URI = os.getenv(
        "DATABASE_URL",
        "mysql+pymysql://root:@localhost:3306/barangayleague",
    )
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SESSION_TYPE = "filesystem"
    SESSION_FILE_DIR = os.path.abspath(
        os.path.join(os.path.dirname(__file__), "..", "..", "flask_session")
    )
    SESSION_FILE_THRESHOLD = 0
    TESTING = False
    