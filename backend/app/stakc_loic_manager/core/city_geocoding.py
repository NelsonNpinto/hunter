"""
City geocoding helper for Indian cities.
Maps city names to lat/lng coordinates for hunter location pins.
"""

CITY_COORDS = {
    # Major metros
    "Mumbai": (19.0760, 72.8777),
    "Delhi": (28.7041, 77.1025),
    "Bangalore": (12.9716, 77.5946),
    "Bengaluru": (12.9716, 77.5946),
    "Hyderabad": (17.3850, 78.4867),
    "Chennai": (13.0827, 80.2707),
    "Kolkata": (22.5726, 88.3639),
    "Pune": (18.5204, 73.8567),
    "Ahmedabad": (23.0225, 72.5714),
    
    # Tier 2 cities
    "Jaipur": (26.9124, 75.7873),
    "Surat": (21.1702, 72.8311),
    "Lucknow": (26.8467, 80.9462),
    "Kanpur": (26.4499, 80.3319),
    "Nagpur": (21.1458, 79.0882),
    "Indore": (22.7196, 75.8577),
    "Thane": (19.2183, 72.9781),
    "Bhopal": (23.2599, 77.4126),
    "Visakhapatnam": (17.6868, 83.2185),
    "Pimpri-Chinchwad": (18.6298, 73.7997),
    "Patna": (25.5941, 85.1376),
    "Vadodara": (22.3072, 73.1812),
    "Ghaziabad": (28.6692, 77.4538),
    "Ludhiana": (30.9010, 75.8573),
    "Agra": (27.1767, 78.0081),
    "Nashik": (19.9975, 73.7898),
    "Faridabad": (28.4089, 77.3178),
    "Meerut": (28.9845, 77.7064),
    "Rajkot": (22.3039, 70.8022),
    "Varanasi": (25.3176, 82.9739),
    "Srinagar": (34.0837, 74.7973),
    "Amritsar": (31.6340, 74.8723),
    "Allahabad": (25.4358, 81.8463),
    "Prayagraj": (25.4358, 81.8463),
    "Ranchi": (23.3441, 85.3096),
    "Howrah": (22.5958, 88.2636),
    "Coimbatore": (11.0168, 76.9558),
    "Jabalpur": (23.1815, 79.9864),
    "Gwalior": (26.2183, 78.1828),
    "Vijayawada": (16.5062, 80.6480),
    "Jodhpur": (26.2389, 73.0243),
    "Madurai": (9.9252, 78.1198),
    "Raipur": (21.2514, 81.6296),
    "Kota": (25.2138, 75.8648),
    "Chandigarh": (30.7333, 76.7794),
    "Guwahati": (26.1445, 91.7362),
    "Solapur": (17.6599, 75.9064),
    "Hubli": (15.3647, 75.1240),
    "Mysore": (12.2958, 76.6394),
    "Mysuru": (12.2958, 76.6394),
    "Tiruchirappalli": (10.7905, 78.7047),
    "Bareilly": (28.3670, 79.4304),
    "Aligarh": (27.8974, 78.0880),
    "Tiruppur": (11.1085, 77.3411),
    "Moradabad": (28.8389, 78.7378),
    "Jalandhar": (31.3260, 75.5762),
    "Bhubaneswar": (20.2961, 85.8245),
    "Salem": (11.6643, 78.1460),
    "Warangal": (17.9689, 79.5941),
    "Guntur": (16.3067, 80.4365),
    "Bhiwandi": (19.2961, 73.0629),
    "Saharanpur": (29.9680, 77.5460),
    "Gorakhpur": (26.7606, 83.3732),
    "Bikaner": (28.0229, 73.3119),
    "Amravati": (20.9374, 77.7796),
    "Noida": (28.5355, 77.3910),
    "Jamshedpur": (22.8046, 86.2029),
    "Bhilai": (21.2095, 81.3784),
    "Cuttack": (20.4625, 85.8830),
    "Firozabad": (27.1591, 78.3957),
    "Kochi": (9.9312, 76.2673),
    "Nellore": (14.4426, 79.9865),
    "Bhavnagar": (21.7645, 72.1519),
    "Dehradun": (30.3165, 78.0322),
    "Durgapur": (23.5204, 87.3119),
    "Asansol": (23.6739, 86.9524),
    "Nanded": (19.1383, 77.3210),
    "Kolhapur": (16.7050, 74.2433),
    "Ajmer": (26.4499, 74.6399),
    "Gulbarga": (17.3297, 76.8343),
    "Jamnagar": (22.4707, 70.0577),
    "Ujjain": (23.1765, 75.7885),
    "Loni": (28.7520, 77.2864),
    "Siliguri": (26.7271, 88.3953),
    "Jhansi": (25.4484, 78.5685),
    "Ulhasnagar": (19.2183, 73.1382),
    "Jammu": (32.7266, 74.8570),
    "Sangli": (16.8524, 74.5815),
    "Mangalore": (12.9141, 74.8560),
    "Erode": (11.3410, 77.7172),
    "Belgaum": (15.8497, 74.4977),
    "Ambattur": (13.1143, 80.1548),
    "Tirunelveli": (8.7139, 77.7567),
    "Malegaon": (20.5579, 74.5287),
    "Gaya": (24.7955, 85.0002),
    "Jalgaon": (21.0077, 75.5626),
    "Udaipur": (24.5854, 73.7125),
    "Maheshtala": (22.5093, 88.2472),
    
    # Default fallback
    "Unknown": (20.5937, 78.9629),  # Center of India
}

def get_city_coords(city_name: str) -> tuple[float, float] | None:
    """
    Get lat/lng coordinates for a city name.
    Returns (lat, lng) tuple or None if city not found.
    Case-insensitive lookup.
    """
    if not city_name:
        return None
    
    # Normalize city name
    normalized = city_name.strip().title()
    
    # Direct lookup
    if normalized in CITY_COORDS:
        return CITY_COORDS[normalized]
    
    # Fuzzy match (contains)
    for city, coords in CITY_COORDS.items():
        if normalized.lower() in city.lower() or city.lower() in normalized.lower():
            return coords
    
    return None

def get_city_coords_safe(city_name: str) -> tuple[float, float]:
    """
    Get city coordinates with fallback to India center if not found.
    Always returns a valid (lat, lng) tuple.
    """
    coords = get_city_coords(city_name)
    return coords if coords else CITY_COORDS["Unknown"]
