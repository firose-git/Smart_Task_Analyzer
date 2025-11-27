# settings.py
import os
from pathlib import Path
from dotenv import load_dotenv

load_dotenv()

BASE_DIR = Path(__file__).resolve().parent.parent

SECRET_KEY = os.environ.get("SECRET_KEY", "dev-secret-key")
DEBUG = os.environ.get("DEBUG", "True") == "True"
ALLOWED_HOSTS = os.environ.get("ALLOWED_HOSTS", "127.0.0.1,localhost").split(",")

# ------------------------------------------------------------
# Installed apps
# ------------------------------------------------------------
INSTALLED_APPS = [
    "django.contrib.staticfiles",
    "tasks",
]

# ------------------------------------------------------------
# Middleware (minimal)
# ------------------------------------------------------------
MIDDLEWARE = [
    "django.middleware.common.CommonMiddleware",
]

ROOT_URLCONF = "task_analyzer.urls"

# ------------------------------------------------------------
# Templates (index.html inside backend/templates/)
# ------------------------------------------------------------
TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [BASE_DIR / "templates"],   # <—— IMPORTANT!
        "APP_DIRS": True,
        "OPTIONS": {},
    },
]

WSGI_APPLICATION = "task_analyzer.wsgi.application"

# ------------------------------------------------------------
# DATABASE CONFIG (Mongo preferred, fallback SQLite)
# ------------------------------------------------------------

# Use a single MongoDB URL. This project expects MongoDB only (no SQLite).
# Provide `MONGO_URL` in the environment, for example:
#   MONGO_URL=mongodb://localhost:27017/Smart_Task_Db
MONGO_URL = os.environ.get("MONGO_URL", "mongodb://localhost:27017/Smart_Task_Db")
MONGO_DB = os.environ.get("MONGO_DB", "Smart_Task_Db")

# Configure Django to use MongoDB via djongo. This requires `djongo` + `pymongo`.
DATABASES = {
    "default": {
        "ENGINE": "djongo",
        "NAME": MONGO_DB,
        "ENFORCE_SCHEMA": False,
        "CLIENT": {
            "host": MONGO_URL,
        },
    }
}

# Note: MongoEngine initializes in tasks/apps.py


# ------------------------------------------------------------
# Internationalization
# ------------------------------------------------------------
LANGUAGE_CODE = "en-us"
TIME_ZONE = os.environ.get("TIME_ZONE", "Asia/Kolkata")
USE_I18N = True
USE_TZ = True

# ------------------------------------------------------------
# STATIC FILES (serving frontend + backend static)
# ------------------------------------------------------------
STATIC_URL = "/static/"

STATICFILES_DIRS = [
    BASE_DIR / "static",          # backend/static/
    BASE_DIR.parent / "frontend", # frontend/ folder
]

# ------------------------------------------------------------
# Logging
# ------------------------------------------------------------
LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
}
