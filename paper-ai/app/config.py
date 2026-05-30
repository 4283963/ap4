import os
from dotenv import load_dotenv

load_dotenv()

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UPLOAD_DIR = os.path.join(BASE_DIR, "uploads")
DATA_DIR = os.path.join(BASE_DIR, "data")
DB_PATH = os.path.join(DATA_DIR, "paper.db")

os.makedirs(UPLOAD_DIR, exist_ok=True)
os.makedirs(DATA_DIR, exist_ok=True)

DATABASE_URL = f"sqlite:///{DB_PATH}"

SECRET_KEY = os.getenv("SECRET_KEY", "paper-craft-secret-key-2024")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 * 7

THICKNESS_THRESHOLD = 0.15

MAX_IMAGE_SIZE = 10 * 1024 * 1024
MIN_IMAGE_WIDTH = 320
MIN_IMAGE_HEIGHT = 240
MAX_IMAGE_WIDTH = 4096
MAX_IMAGE_HEIGHT = 4096

CROP_CENTER_X_RATIO = 0.5
CROP_CENTER_Y_RATIO = 0.45
CROP_WIDTH_RATIO = 0.8
CROP_HEIGHT_RATIO = 0.6
ANALYSIS_TARGET_WIDTH = 800

AUTO_FEED_CONSECUTIVE_THIN = 10
THICKNESS_BELOW_THRESHOLD = 0.55
FEED_MACHINE_ENDPOINT = "http://localhost:9000/feed"
FEED_COOLDOWN_SECONDS = 60
