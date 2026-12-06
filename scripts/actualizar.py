#!/usr/bin/env python3
"""
Robot de SANGAER: pide a la API de YouTube todos los vídeos del canal
y los guarda en videos.json para que la web los muestre solos.

Lo ejecuta GitHub Actions cada 3 horas (.github/workflows/actualizar.yml).
Necesita la variable de entorno YT_API_KEY (se guarda como "secreto" en GitHub).
No usa librerías externas: solo Python estándar.
"""
import json
import os
import re
import sys
import urllib.parse
import urllib.request
from datetime import datetime, timezone

HANDLE = "@SANGAERXD"
API = "https://www.googleapis.com/youtube/v3/"
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SALIDA = os.path.join(RAIZ, "videos.json")

# ---------- Categorías automáticas (por hashtags y palabras del título) ----------
FUTBOL = ["futbol", "fútbol", "football", "ronaldo", "cristiano", "mbappe", "dembele", "dembelé",
          "lamine", "yamal", "benzema", "rashford", "sergio ramos", "sergioramos", "cubarsí",
          "cucurella", "enzo", "porteros", "mundial", "worldcup", "championsleague", "ucl",
          "penalti", "payne", "anthony", "fifa", "rapinha", "cabo verde", "caboverde", "campeones"]
ANIME = ["bluelock", "blue lock", "bachira", "isagi", "kunigami", "yukimiya", "jujutsu", "gojo",
         "naoya", "goku", "dragonball", "onepiece", "luffy", "inazuma", "zanark"]
BRAWL = ["brawl", "spike", "damián", "damian", "brawler", "pase de batalla", "copas"]
GAMING = ["clash", "clas of clans", "fortnite", "nintendo", "sonic", "minecraft", "roblox"]


def categoria(titulo: str) -> str:
    t = titulo.lower()
    if any(p in t for p in BRAWL):
        return "Brawl Stars"
    if any(p in t for p in ANIME):
        return "Anime"
    if "#memes" in t or "#humor" in t or "#meme" in t:
        return "Memes"
    if any(p in t for p in FUTBOL):
        return "Fútbol"
    if any(p in t for p in GAMING):
        return "Gaming"
    if "edit" in t:
        return "Edits"
    return "Memes"


# ---------- Ayudas ----------
def api(recurso: str, **params):
    params["key"] = os.environ["YT_API_KEY"]
    url = API + recurso + "?" + urllib.parse.urlencode(params)
    with urllib.request.urlopen(url, timeout=30) as r:
        return json.load(r)


def ids_de_lista(playlist_id: str) -> list:
    ids, token = [], None
    while True:
        p = {"part": "contentDetails", "playlistId": playlist_id, "maxResults": 50}
        if token:
            p["pageToken"] = token
        datos = api("playlistItems", **p)
        ids += [i["contentDetails"]["videoId"] for i in datos.get("items", [])]
        token = datos.get("nextPageToken")
        if not token:
            return ids


def segundos(iso: str) -> int:
    m = re.match(r"P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?", iso or "")
    if not m:
        return 0
    d, h, mi, s = (int(x or 0) for x in m.groups())
    return d * 86400 + h * 3600 + mi * 60 + s


def main():
    if not os.environ.get("YT_API_KEY"):
        sys.exit("Falta YT_API_KEY")

    canal = api("channels", part="snippet,statistics,contentDetails", forHandle=HANDLE)["items"][0]
    cid = canal["id"]
    subidas = canal["contentDetails"]["relatedPlaylists"]["uploads"]
    todos = ids_de_lista(subidas)

    # Lista oculta de YouTube que solo contiene los shorts del canal (UUSH + id)
    try:
        shorts = set(ids_de_lista("UUSH" + cid[2:]))
    except Exception:
        shorts = None  # si falla, se decide por duración

    videos = []
    for i in range(0, len(todos), 50):
        lote = api("videos", part="snippet,statistics,contentDetails", id=",".join(todos[i:i + 50]))
        for v in lote.get("items", []):
            dur = segundos(v["contentDetails"].get("duration"))
            es_short = (v["id"] in shorts) if shorts is not None else dur <= 180
            st = v.get("statistics", {})
            titulo = v["snippet"]["title"]
            videos.append({
                "id": v["id"],
                "tipo": "short" if es_short else "video",
                "titulo": titulo,
                "fecha": v["snippet"]["publishedAt"],
                "visitas": int(st.get("viewCount", 0)),
                "likes": int(st["likeCount"]) if "likeCount" in st else None,
                "duracion": dur,
                "categoria": categoria(titulo),
            })

    videos.sort(key=lambda v: v["fecha"], reverse=True)
    for n, v in enumerate(videos):
        v["orden"] = n

    stats = canal["statistics"]
    nuevo = {
        "canal": {
            "titulo": canal["snippet"]["title"],
            "handle": HANDLE,
            "id": cid,
            "suscriptores": int(stats.get("subscriberCount", 0)),
            "videos": len(videos),
            "visitas": int(stats.get("viewCount", 0)),
        },
        "videos": videos,
    }

    # Solo reescribe el archivo si algo ha cambiado (así no hay commits vacíos)
    try:
        with open(SALIDA, encoding="utf-8") as f:
            viejo = json.load(f)
        viejo.pop("actualizado", None)
        if viejo == nuevo:
            print("Sin cambios")
            return
    except (FileNotFoundError, json.JSONDecodeError):
        pass

    nuevo = {"actualizado": datetime.now(timezone.utc).isoformat(timespec="seconds"), **nuevo}
    with open(SALIDA, "w", encoding="utf-8") as f:
        json.dump(nuevo, f, ensure_ascii=False, indent=1)
    print(f"Guardados {len(videos)} vídeos")


if __name__ == "__main__":
    main()
