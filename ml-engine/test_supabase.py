import os
from dotenv import load_dotenv
from supabase import create_client

load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")

if not SUPABASE_URL or not SUPABASE_KEY:
    raise ValueError("SUPABASE_URL atau SUPABASE_KEY belum diatur di .env")

supabase = create_client(SUPABASE_URL, SUPABASE_KEY)

supabase.table("raw_material_assessments").select("id").limit(1).execute()
print("Koneksi Supabase berhasil.")