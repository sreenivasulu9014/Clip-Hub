import os
from typing import Dict, Any, List
from backend.config import MUSIC_DIR

class TeluguVillageService:
    THEMES = [
        {"id": "village_lifestyle", "name": "Telugu Village Lifestyle", "desc": "Morning village mist, bullock carts, courtyard rangolis, warm neighborhood bonds"},
        {"id": "agriculture_farmers", "name": "Agriculture & Farmers", "desc": "Ploughing fields, sowing paddy, watering canals, honoring the hard-working Rythu"},
        {"id": "red_tractors", "name": "Red Tractors in Action", "desc": "Mahindra & Swaraj red tractors driving through muddy paddy fields with dust & energy"},
        {"id": "paddy_fields", "name": "Lush Green Paddy Fields", "desc": "Expansive green farm fields swaying in monsoon breeze with distant coconut palms"},
        {"id": "village_festivals", "name": "Village Festivals (Sankranti & Jatara)", "desc": "Haridasu songs, decorated cattle, traditional kites, dappu beats"},
        {"id": "traditional_culture", "name": "Traditional Telugu Culture", "desc": "Clay pottery, handloom weaving, traditional Telugu food cooked on woodfire"}
    ]

    TELUGU_HOOK_PRESETS = [
        "పల్లెటూరి పచ్చని పొలాలు & రైతన్న చిరునవ్వు 🌾",
        "ఎర్ర ట్రాక్టర్ తోటి పొలం దున్నే దృశ్యం అద్భుతం! 🚜",
        "మన పల్లె సంస్కృతి - ఈ సంక్రాంతి వైభవం చూడండి ✨",
        "పొద్దున్నే పల్లెటూరి చల్లని గాలి & పక్షుల కిలకిలలు 🌅",
        "చెమటోడ్చి అన్నం పెట్టే రైతన్నకి వందనం! 🙏"
    ]

    @classmethod
    def get_presets(cls) -> Dict[str, Any]:
        return {
            "themes": cls.THEMES,
            "hooks": cls.TELUGU_HOOK_PRESETS,
            "default_music": "telugu_village_flute",
            "available_music": [
                {"id": "telugu_village_flute", "name": "Telugu Village Flute Melody", "instruments": "Bamboo Flute, Tanpura, Soft Mridangam"},
                {"id": "telugu_dappu_beat", "name": "Energetic Dappu & Dholak Beats", "instruments": "Dappu, Dholak, Tasha, Claps"}
            ],
            "recommended_aspect_ratio": "9:16 (1080x1920)",
            "recommended_fps": 30,
            "daily_target": 2
        }

telugu_service = TeluguVillageService()
