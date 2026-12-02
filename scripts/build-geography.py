"""Rebuild local Natural Earth shapes from a downloaded 1:110m Admin 0 GeoJSON file."""
from pathlib import Path
import json
import math
import sys

origin = Path(__file__).resolve().parent.parent
data = json.loads(Path(sys.argv[1]).read_text())
target = origin / "public" / "shapes"
target.mkdir(parents=True, exist_ok=True)
country_codes = set("ARG AUS BRA CAN CHL CHN COL DEU EGY ESP FIN FRA GRC GBR IDN IND ITA JPN KEN KOR MAR MEX NGA NZL NOR PER POL PRT SWE THA TUR USA ZAF AUT DNK IRL CZE HRV ROU HUN ECU URY GHA SEN TUN DZA SAU ARE".split())

def paths(polygons, project):
    return " ".join(
        "M " + " L ".join(f"{x:.1f},{y:.1f}" for x, y in map(project, ring)) + " Z"
        for polygon in polygons for ring in polygon if len(ring) > 3
    )

map_paths = []
for feature in data["features"]:
    code = feature["properties"]["ADM0_A3"]
    if code == "ATA":
        continue
    geometry = feature["geometry"]
    polygons = [geometry["coordinates"]] if geometry["type"] == "Polygon" else geometry["coordinates"]
    # Natural Earth's multipolygon ordering can include overseas territories. Use the largest
    # ring for the silhouette and preserve every polygon in the world map.
    def area(polygon):
        ring = polygon[0]
        return abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(ring, ring[1:])))

    if code in country_codes:
        main = max(polygons, key=area)
        points = [coord for ring in main for coord in ring]
        lowx, lowy = min(pt[0] for pt in points), min(pt[1] for pt in points)
        highx, highy = max(pt[0] for pt in points), max(pt[1] for pt in points)
        longitude_factor = max(.2, math.cos(math.radians((lowy + highy) / 2)))
        scale = min(150 / max(1, (highx - lowx) * longitude_factor), 115 / max(1, highy - lowy))
        silhouette = paths([main], lambda pt: (
            85 + (pt[0] - (lowx + highx) / 2) * scale * longitude_factor,
            65 - (pt[1] - (lowy + highy) / 2) * scale,
        ))
        (target / (code.lower() + ".svg")).write_text(
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 170 130"><path d="{silhouette}" fill="#aa91ff" fill-rule="evenodd"/></svg>\n'
        )

    map_paths.append([code, paths(polygons, lambda pt: ((pt[0] + 180) * 2, (85 - pt[1]) * 2))])

(origin / "lib" / "games" / "world-map.json").write_text(json.dumps(map_paths, separators=(",", ":")) + "\n")
