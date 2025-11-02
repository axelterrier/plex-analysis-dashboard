import os
import asyncio
import lyricsgenius
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from plexapi.server import PlexServer
from dotenv import load_dotenv
from mistralai.client import MistralClient
from mistralai.models.chat_completion import ChatMessage
from starlette.concurrency import run_in_threadpool
from typing import List

load_dotenv()

app = FastAPI()

# CORS configuration
origins = ["*"]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Plex Configuration
PLEX_URL = os.getenv("PLEX_URL")
PLEX_TOKEN = os.getenv("PLEX_TOKEN")
PLEX_USERNAME = os.getenv("PLEX_USERNAME")
plex = PlexServer(PLEX_URL, PLEX_TOKEN)

# Genius Configuration
GENIUS_ACCESS_TOKEN = os.getenv("GENIUS_ACCESS_TOKEN")
genius = lyricsgenius.Genius(GENIUS_ACCESS_TOKEN)

# Mistral AI Configuration
MISTRAL_API_KEY = os.getenv("MISTRAL_API_KEY")
mistral_client = MistralClient(api_key=MISTRAL_API_KEY)

class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        self.active_connections.remove(websocket)

    async def broadcast(self, message: dict):
        for connection in self.active_connections:
            await connection.send_json(message)

manager = ConnectionManager()

# Cache for AI analysis
analysis_cache = {}
last_media_key = None

def get_media_key(media_info: dict) -> str:
    """Generate a unique key for the current media."""
    if media_info.get("type") == "track":
        return f"track_{media_info.get('artist')}_{media_info.get('title')}"
    elif media_info.get("type") == "episode":
        return f"episode_{media_info.get('show_title')}_{media_info.get('title')}"
    elif media_info.get("type") == "movie":
        return f"movie_{media_info.get('title')}_{media_info.get('year')}"
    return "unknown"

async def generate_analysis(media_info: dict) -> str:
    """Generates AI analysis for the given media info using Mistral API."""
    prompt = ""
    media_type = media_info.get("type")

    if media_type == "movie":
        prompt = f"Présenter les informations notables et peu connues sur le film \"{media_info.get('title')}\" ({media_info.get('year')}). Inclure les éléments suivants si pertinents: détails de production, anecdotes de tournage, contexte historique, ou particularités techniques. Le texte doit être informatif et factuel, sans s'adresser directement au lecteur. Aucun emoji. Format: paragraphes informatifs, style encyclopédique."
    elif media_type == "episode":
        prompt = f"Présenter les informations significatives concernant l'épisode \"{media_info.get('title')}\" de la série \"{media_info.get('show_title')}\". Détailler les éléments narratifs importants, les tournants dramatiques, les détails de production, ou les références culturelles pertinentes. Le texte doit être formel et informatif. Aucun emoji. Format: paragraphes explicatifs, style documentaire."
    elif media_type == "track":
        prompt = f"Présenter les informations pertinentes sur la chanson \"{media_info.get('title')}\" de {media_info.get('artist')}. Inclure: contexte de création, influences musicales, signification textuelle, impact cultural, ou particularités compositionnelles. Le texte doit être informatif et académique. Aucun emoji. Format: paragraphes structurés, style analytique sans être personnalisé.\n\nParoles disponibles:\n{media_info.get('genius_lyrics', 'Non disponibles')}"

    if not prompt:
        return "Analyse non disponible pour ce type de média."

    try:
        messages = [ChatMessage(role="user", content=prompt)]
        chat_response = await run_in_threadpool(
            mistral_client.chat,
            model="mistral-small-latest",
            messages=messages
        )
        return chat_response.choices[0].message.content
    except Exception as e:
        return f"Erreur lors de la génération de l'analyse IA: {e}"

async def get_now_playing_data():
    """Fetches and processes the currently playing media from Plex."""
    global last_media_key
    
    try:
        sessions = await run_in_threadpool(plex.sessions)
        if not sessions:
            return {"message": "Nothing is currently playing."}

        user_session = None
        for session in sessions:
            if session.user.title.lower() == PLEX_USERNAME.lower():
                user_session = session
                break

        if not user_session:
            return {"message": f"{PLEX_USERNAME} is not currently playing anything."}

        now_playing = user_session
        media_type = now_playing.type

        response_data = {
            "title": now_playing.title,
            "type": media_type,
            "user": now_playing.user.title,
            "player": now_playing.player.title,
            "thumb_url": plex.url(now_playing.thumb, includeToken=True) if now_playing.thumb else None
        }

        if media_type == 'track':
            response_data['artist'] = now_playing.grandparentTitle
            response_data['album'] = now_playing.parentTitle
            
            # Récupérer la pochette de l'album - tester plusieurs propriétés
            if hasattr(now_playing, 'thumb') and now_playing.thumb:
                response_data['thumb_url'] = plex.url(now_playing.thumb, includeToken=True)
            elif hasattr(now_playing, 'parentThumb') and now_playing.parentThumb:
                response_data['thumb_url'] = plex.url(now_playing.parentThumb, includeToken=True)
            elif hasattr(now_playing, 'grandparentThumb') and now_playing.grandparentThumb:
                response_data['thumb_url'] = plex.url(now_playing.grandparentThumb, includeToken=True)
            
            song = await run_in_threadpool(genius.search_song, now_playing.title, now_playing.grandparentTitle)
            if song:
                response_data['genius_lyrics'] = song.lyrics
                response_data['genius_url'] = song.url

        elif media_type == 'movie':
            response_data['summary'] = now_playing.summary
            response_data['year'] = now_playing.year
            response_data['genres'] = [genre.tag for genre in now_playing.genres]
            # Récupérer acteurs avec photos et rôles
            response_data['actors'] = []
            for actor in now_playing.actors:
                actor_data = {
                    'name': actor.tag,
                    'thumb': actor.thumb if getattr(actor, 'thumb', None) else None,
                    'role': getattr(actor, 'role', None)
                }
                response_data['actors'].append(actor_data)
            response_data['director'] = now_playing.directors[0].tag if now_playing.directors else None

        elif media_type == 'episode':
            show = await run_in_threadpool(now_playing.show)
            response_data['summary'] = now_playing.summary
            response_data['year'] = now_playing.year
            response_data['genres'] = [genre.tag for genre in show.genres]
            response_data['show_title'] = show.title
            
            # Récupérer l'affiche de la série - transformer le chemin relatif en URL complète
            if show.thumb:
                response_data['thumb_url'] = plex.url(show.thumb, includeToken=True)
            elif hasattr(now_playing, 'seasonThumb') and now_playing.seasonThumb:
                response_data['thumb_url'] = plex.url(now_playing.seasonThumb, includeToken=True)
            
            # Récupérer acteurs avec photos et rôles
            response_data['actors'] = []
            for actor in now_playing.actors:
                actor_data = {
                    'name': actor.tag,
                    'thumb': actor.thumb if getattr(actor, 'thumb', None) else None,
                    'role': getattr(actor, 'role', None)
                }
                response_data['actors'].append(actor_data)
            response_data['director'] = now_playing.directors[0].tag if now_playing.directors else None
        
        # Generate or retrieve cached analysis
        if 'message' not in response_data:
            media_key = get_media_key(response_data)
            
            # Only generate analysis if media has changed
            if media_key != last_media_key:
                response_data['ai_analysis'] = await generate_analysis(response_data)
                analysis_cache[media_key] = response_data['ai_analysis']
                last_media_key = media_key
            else:
                # Use cached analysis if media hasn't changed
                response_data['ai_analysis'] = analysis_cache.get(media_key, "Génération de l'anecdote en cours...")

        return response_data
    except Exception as e:
        return {"error": f"An error occurred: {e}"}

async def periodic_plex_poll():
    """Periodically polls Plex and broadcasts updates to clients."""
    while True:
        data = await get_now_playing_data()
        await manager.broadcast(data)
        await asyncio.sleep(5)

@app.on_event("startup")
async def startup_event():
    asyncio.create_task(periodic_plex_poll())

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        # Send initial data immediately on connect
        data = await get_now_playing_data()
        await websocket.send_json(data)
        while True:
            # Keep the connection alive
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket)