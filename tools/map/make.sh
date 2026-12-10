#!/usr/bin/env bash
# Hearts of Copper – Karte neu bauen.
# Benötigt: Node.js, die npm-Pakete mapshaper, topojson-client, d3-delaunay,
#  - Natural Earth ne_10m_admin_1_states_provinces_lakes.shp (Public Domain, naturalearthdata.com)
#  - geoBoundaries (geoboundaries.org, gbOpen, vereinfachte GeoJSON): DEU_ADM3, POL_ADM2, CZE_ADM2, SVK_ADM2,
#    LTU_ADM2, DNK_ADM2, BLR_ADM2, UKR_ADM2, RUS_ADM2, CHN_ADM2 als <ISO3>_<EBENE>.geojson
# Aufruf: tools/map/make.sh <Ordner mit node_modules> <Ordner mit der .shp-Datei> <geoBoundaries-Ordner> <Arbeitsordner>
set -e
MODS="$1"; NE="$2"; GB="$3"; WORK="$4"
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/../.." && pwd)"
MS="node $MODS/node_modules/mapshaper/bin/mapshaper"
SHP="$NE/ne_10m_admin_1_states_provinces_lakes.shp"
mkdir -p "$WORK"
export NODE_PATH="$MODS/node_modules"
# 1) grobe Fassung zum Verorten der Keime
[ -f "$WORK/admin1_pip.json" ] || $MS -i "$SHP" snap -filter 'admin != "Antarctica"' -filter-fields name,admin,adm1_code,iso_3166_2,region -simplify weighted 12% keep-shapes -o format=topojson quantization=1000000 "$WORK/admin1_pip.json"
# 2) feine Einheiten auswählen und überlappungsfrei machen
GBW="$(cd "$GB" && pwd -W 2>/dev/null || pwd)"
node "$HERE/adm2prep.js" "$WORK/admin1_pip.json" "$WORK" \
  "DEU:$GBW/DEU_ADM3.geojson" "POL:$GBW/POL_ADM2.geojson" "CZE:$GBW/CZE_ADM2.geojson" "SVK:$GBW/SVK_ADM2.geojson" \
  "LTU:$GBW/LTU_ADM2.geojson" "DNK:$GBW/DNK_ADM2.geojson" "BLR:$GBW/BLR_ADM2.geojson" "UKR:$GBW/UKR_ADM2.geojson" \
  "RUS:$GBW/RUS_ADM2.geojson" "CHN:$GBW/CHN_ADM2.geojson"
$MS -i "$WORK/adm2.geojson" snap -mosaic calc='g2=first(g2), g2n=first(g2n), g2c=first(g2c)' -o "$WORK/adm2_flat.geojson"
# 3) Schnittpolygone
node "$HERE/cuts.js" "$WORK/admin1_pip.json" "$WORK"
# 4) verschneiden + vereinfachen
$MS -i "$SHP" "$WORK/cells.geojson" "$WORK/cuts.geojson" "$WORK/adm2_flat.geojson" combine-files snap \
  -filter-fields target=1 name,admin,adm1_code,iso_3166_2,region -filter target=1 'admin != "Antarctica"' \
  -union target=1,2,3,4 name=u -filter target=u 'admin != null' \
  -filter-fields target=u name,admin,adm1_code,iso_3166_2,region,cell,cut,g2,g2n,g2c \
  -simplify target=u weighted "${SIMPLIFY:-9%}" keep-shapes -o target=u format=topojson quantization=400000 "$WORK/admin1.json"
# 5) historische Regionen bauen (Zwischenstand)
CITYDIR="$HERE/cities" node "$HERE/build.js" "$WORK/admin1.json" "$WORK/states.js" "$WORK/dbg" "$WORK/splitinfo.json"
# 6) gleichmäßige feine Provinzen aus Städten und Füllpunkten, zugeschnitten auf die Regionen
node --max-old-space-size=6000 "$HERE/fine.js" "$WORK/states.js" "$HERE/cities" "$WORK/admin1_pip.json" "$WORK/fine" "$ROOT/js/data/map.js"
