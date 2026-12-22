import cloudinary
import cloudinary.uploader
import cloudinary.api
import cloudinary.utils
from app.core.config import settings
import urllib.request

cloudinary.config(
    cloud_name=settings.CLOUDINARY_CLOUD_NAME,
    api_key=settings.CLOUDINARY_API_KEY,
    api_secret=settings.CLOUDINARY_API_SECRET,
    secure=True,
)

def upload_raw_file(file_bytes: bytes, public_id: str, asset_folder: str) -> dict:
    return cloudinary.uploader.upload(
        file_bytes,
        public_id=public_id,
        asset_folder=asset_folder,
        resource_type="raw",
        overwrite=True,
        invalidate=True,  # Clears CDN cache when faiss.index updates
    )

def get_file_url(public_id: str) -> str:
    url, _ = cloudinary.utils.cloudinary_url(public_id, resource_type="raw", secure=True)
    return url

def delete_chat_folder(user_id: int, chat_id: int):
    folder = f"ai_pdf_assistant/users/user_{user_id}/chat_{chat_id}"
    try:
        cloudinary.api.delete_resources_by_prefix(f"{folder}/", resource_type="raw")
        cloudinary.api.delete_folder(folder)
    except Exception:
        pass

def download_raw_file(public_id: str) -> bytes | None:
    try:
        info = cloudinary.api.resource(public_id, resource_type="raw")
        with urllib.request.urlopen(info["secure_url"]) as resp:
            return resp.read()
    except Exception:
        return None