PY = .venv/bin/python
BL = ./blender.sh
R = $(BL) $(CURDIR)/out/city.blend --python $(CURDIR)/pipeline/b11_render.py --

.venv:
	uv venv .venv && uv pip install --python $(PY) -r requirements.txt
cache/alberta.osm.pbf:
	mkdir -p cache out
	curl -fL -o $@.part https://download.geofabrik.de/north-america/canada/alberta-latest.osm.pbf && mv $@.part $@
data: .venv cache/alberta.osm.pbf
	for s in s2_osm s3_dem s4_tiles s5_sunfit s6_geometry s7_land s7b_lod s8_check s9_assets; do $(PY) pipeline/$$s.py || exit 1; done
scene:
	$(BL) --python $(CURDIR)/pipeline/b10_scene.py -- --out $(CURDIR)/out/city.blend
stills:
	for c in hero quad oval downtown rockies; do $(R) --cam $$c --w 3840 --spp 160 --lod core=1,sharp=2,mid=2,far=2 --tag _4k || exit 1; done
strip:
	for s in grey flat map final; do $(R) --cam hero --stage $$s --w 1280 || exit 1; done
	$(PY) pipeline/s12_strip.py hero
web-data:
	for s in w1_mesh w2_photo w5_lut; do ./run.sh $(PY) web/build/$$s.py || exit 1; done
	$(BL) $(CURDIR)/out/city.blend -P $(CURDIR)/web/build/w4_sky.py
	for s in w3_light w6_cars w7_cars; do ./run.sh $(PY) web/build/$$s.py || exit 1; done
web:
	cd web && npm ci && ./chrome.sh
.PHONY: data scene stills strip web-data web
