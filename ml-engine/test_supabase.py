import os
from dotenv import load_dotenv
from supabase import create_client

load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")

if not SUPABASE_URL or not SUPABASE_KEY:
    raise ValueError("SUPABASE_URL atau SUPABASE_KEY belum diatur di .env")

supabase = create_client(SUPABASE_URL, SUPABASE_KEY)

try:
    response = supabase.table("raw_material_assessments").select("*").limit(1).execute()
    print("Koneksi Supabase berhasil!")
    print(response.data)

except Exception as e:
    print("Error type:", type(e).__name__)
    print("Error detail:", repr(e))