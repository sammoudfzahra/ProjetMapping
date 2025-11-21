import xarray as xr
import geopandas as gpd
from shapely.geometry import Point
import json
import numpy as np

# Chemins
grib_file = "2f6a5266a587bfc512ba0fbd3e0c4bc.grib"
shp_file = "Regions_wgs.shp"
output_geojson = "maroc_data_filtered.geojson"

# Charger le shapefile
regions = gpd.read_file(shp_file)
maroc = regions[regions['nomregion'].notnull()]

# Créer la géométrie combinée pour le Maroc
maroc_union = maroc.geometry.union_all()  # remplace unary_union

# Charger le GRIB en mode "messages séparés"
ds_list = xr.open_dataset(grib_file, engine="cfgrib", filter_by_keys={"typeOfLevel":"surface"}, backend_kwargs={"indexpath":""})

# Si plusieurs messages, tu peux choisir le premier ou moyen
if "t2m" in ds_list.data_vars:
    data = ds_list["t2m"]
elif len(ds_list.data_vars) > 0:
    data = list(ds_list.data_vars.values())[0]
else:
    raise ValueError("Aucune variable disponible dans le GRIB")

lats = data.latitude.values
lons = data.longitude.values
values = data.values

features = []

for i, lat in enumerate(lats):
    for j, lon in enumerate(lons):
        point = Point(lon, lat)
        if maroc_union.contains(point):
            features.append({
                "type": "Feature",
                "geometry": {"type": "Point", "coordinates": [float(lon), float(lat)]},
                "properties": {
                    "value": float(values[i, j])
                }
            })

geojson = {"type": "FeatureCollection", "features": features}

with open(output_geojson, "w", encoding="utf-8") as f:
    json.dump(geojson, f, ensure_ascii=False, indent=2)

print(f"GeoJSON filtré sur le Maroc créé : {output_geojson}")
