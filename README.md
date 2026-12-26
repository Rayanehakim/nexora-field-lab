# NEXORA Field Lab

**Project lead: Rayane Hakim**  
[Open the live demo](https://nexora-terrain-lab.savoryfeast9.chatgpt.site)

![Field Lab rover mission and terrain preview](share.png)

Echo Void Atlas started as a team project at NASA Space Apps. For this independent follow-up, I wanted to answer a smaller question: **if we keep the same ground and change the map resolution, do we still get the same result?**

Here’s what surprised me. At a 40 m grid, Erfoud’s sample has the higher 90th-percentile slope. At 80 m, San Pedro de Atacama comes out higher. That doesn’t make one place a better analogue. It means the way we measure can change the result.

## Try it
1. Drive the rover with W A S D or the on-screen buttons. Drag the map to orbit the camera.
2. Follow the amber station marker, get within 120 m, and scan. Repeat for both stations at each site.
3. Switch to 80 m and see if the terrain index reverses.
4. Change the sampling window and slope weight. Download your comparison as CSV.

The 3D view always uses the whole navigable window and exaggerates height so you can see the terrain. Research patches affect the comparison, not the rover map. The rover movement is a game mechanic, not a physical vehicle simulation. The slope and relief use the original elevations. The index is a transparent sensitivity check, not a mission suitability score.

## Run and verify

    python -m http.server 8000
    node --test terrain.test.mjs

Open http://localhost:8000/. No API key or frontend dependencies are needed. Rebuild the bundled grids with `python fetch_terrain.py` (requires Pillow). The tests cover a flat grid, a known incline and the actual ranking reversal.

## Data and limits

The two original windows are about 2.56 km square. The base grids bilinearly sample [Mapzen / Tilezen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) at 40 m spacing. Source tiles and SHA-256 hashes are bundled with the grids. Coarser grids average neighboring cells; cropped windows sample equivalent patches at each site. The index mixes P90 slope and relief, each normalized to the maximum of the two full 40 m reference windows. The grids are not independent surveys.

Independent development by Rayane Hakim with AI-assisted implementation. Echo Void Atlas was a team project. No NASA endorsement is implied.
