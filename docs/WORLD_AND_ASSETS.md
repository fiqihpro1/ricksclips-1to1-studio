# Studio v6 — Futuristic 200m Multi-World Library, 36 Roles & Open-Asset Ecosystem

RicksClips3000 Studio v6 upgrades the environment from a single city block into a **complete multi-world 3D production studio** backed by **free non-low-poly CC0 / MIT / Apache-2.0 / Public-Domain assets** across **Poly Haven**, **Three.js**, **Khronos glTF-Sample-Assets**, **BabylonJS Assets**, **NASA 3D Resources**, and **ambientCG** — pre-staged so new episodes drop actors in with **zero re-layout required**.

## 1. Multi-World Registry (`kit/world/registry.ts`)

Use `buildWorld(worldId, opts)` + `getSpot(spotId)` + `getSpotManifest(spotId)`:

| World ID | Scale / Scope | Description |
| :--- | :--- | :--- |
| **`neo_metro`** | `200 m × 200 m` | Master open city with 4 zoned superblocks, 26 futuristic towers, 4 skybridges, elevated circular maglev monorail (`WORLD_MONORAIL_Y = 12.0`), drone-taxi stops, kiosks, LED bollards, conservatory dome, spaceport pad, and 2-ring megastructure horizon. |
| **`space_station`** | Orbital Deck | Titanium observation platform overlooking Earth sphere & starfield, glass railing, `primary_ion_drive`, `nasa_base_station`, `mars_ingenuity`, floating `hubble` & `jwst` telescopes. |
| **`neo_tokyo`** | Cyber Street | Animated `littlest_tokyo` centerpiece on rain-slick clearcoat `Asphalt031`, modular flanking buildings, hologram neon billboards, `lantern_khronos`, `carbon_bike`, `ferrari`. |
| **`virtual_city`** | Metaverse Block | Animated Khronos `virtual_city` urban block with road stage, `buggy`, and mega horizon skyline. |
| **`interiors_hub`** | `9` Interiors | Pre-dressed indoor stages via `buildWorldInterior(kind)` (below). |

### Neo-Metro Districts (`-100..+100` in X/Z)
- **NW (`downtown`, `cafe`):** 8 skyscrapers + *KOPI & CLIPS* terrace + `littlest_tokyo_hub`.
- **NE (`civic`):** Grand Classical City Hall, marble fountain (`horse_statue_01`, `bronze_whale_statue`, `concrete_cat_statue`), museum, civic spire.
- **SW (`park`):** Reflective pond, glass botanical conservatory, timber pavilion, eco clinic, lush procedural trees + ferns/shrubs.
- **SE (`scifi`):** Tiered spaceport pad (`primary_ion_drive`, `apollo_lander`, `mars_ingenuity`), `car_concept`, `aerobatic_plane`, quantum labs & reactor tower.

### 9 Pre-Dressed Modular Interiors (`kit/world/interiors.ts`)
`scifi_corridor`, `scifi_command_lab`, `cafe_interior`, `hq_office`, `police_station`, `hospital_clinic`, `podcast_tv_studio`, `cyber_apartment`, `studio_void`.

### Spatial Validation (`kit/world/validate.ts`)
`validateMasterWorld()` checks buildings vs roads (`>= 1.0 m`), building-to-building spacing (`>= 1.5 m`), traffic poles (`>= 0.55 m` clear), monorail pylons (`>= 0.8 m` from roads & `>= 1.0 m` from buildings), and ground-level `WORLD_SPOTS` (`neo_metro`).

---

## 2. Characters & Rigged 3D Cast (`36` Native Roles + External GLBs)

### 36 Native `@RicksClips3000` Roles (`kit/character/presets.ts`, `ROLE_CATEGORIES`)
- **`city_service`:** `police_chief`, `driver`, `barista`, `courier`, `firefighter`, `security_guard`
- **`tech_scifi`:** `scientist`, `astronaut`, `ceo_futuristic`, `cyber_hacker`, `drone_pilot`, `space_commander`, `ai_engineer`
- **`corporate_civic`:** `office_worker`, `rich_boss`, `mayor`, `detective`, `judge`, `lawyer`, `royalty_vip`
- **`media_street`:** `citizen_teal`, `skater`, `news_anchor`, `streamer_dj`, `influencer`, `professor`, `student`, `artist`, `athlete`
- **`medical_trade`:** `worker`, `mechanic`, `doctor`, `nurse`, `surgeon`, `chef`, `construction`
- Plus **`makeRoleVariant(roleId, seed, overrides)`** for non-mutating color/hat/glasses variations.
- **Expanded Wardrobe & Props:** Hats (`chef`, `beret`, `crown`, `headphones`, `hardhat`, `fedora`, `cyber_visor`, `helmet` with visor), glasses (`cyber`, `goggles`, `cat_eye`, `round`, `shades`, `sunset`), and held props (`laptop`, `tablet`, `briefcase`, `camera`, `mic`, `scanner`, `bag`, `pizza_box`, `coffee`, `wrench`, `clipboard`, `phone`, `megaphone`).

### External Rigged GLB Cast (`kit/assets/cast.ts`, `RIGGED_CAST`)
Humanoids, sci-fi & creatures indexed in `public/game_assets/catalog.json` and posed deterministically with `spawnRiggedActor()` + `pickRiggedClip()`:
`robot_expressive`, `xbot`, `soldier`, `michelle`, `hv_girl`, `cesium_man`, `brainstem`, `rpm_avatar`, `kira`, `nemetona`, `nasa_astronaut`, `alien`, `yeti`, `elf`, `fox`, `flamingo`, `parrot`, `stork`, `horse`.

---

## 3. HDRI Lighting & `19` SceneMoods (`kit/sets/lighting.ts`)
`day_street`, `night_street`, `day_interior`, `night_interior`, `dramatic_dark`, `modern_city`, `golden_hour`, `evening_street`, `cyberpunk_neon`, `scifi_hangar`, `studio_clean`, `cafe_cozy`, `luxury_lobby`, `station_night`, `rooftop_day`, `rooftop_sunset`, `industrial_dusk`, `garage_moody`, `space_orbit`.

---

## 4. Fetching More Assets (`tools/fetch_3d_asset.py`)

```powershell
# Sync full Studio v6 catalog (curl.exe + 28MB size guard)
python -u tools/fetch_3d_asset.py --sync-v6

# Single external asset commands
python tools/fetch_3d_asset.py --polyhaven Camera_01 --category props
python tools/fetch_3d_asset.py --polyhaven-hdr comfy_cafe
python tools/fetch_3d_asset.py --ambientcg Concrete042A
python tools/fetch_3d_asset.py --khronos SciFiHelmet --category scifi
python tools/fetch_3d_asset.py --three Michelle.glb --name michelle --category characters
python tools/fetch_3d_asset.py --babylon HVGirl.glb --name hv_girl --category characters
python tools/fetch_3d_asset.py --nasa "Astronaut/Astronaut.glb" --name nasa_astronaut --category characters
python -u tools/fetch_3d_asset.py --sync-v6-detail
```

## 5. Studio v6.1 Surface, PostFX & Set-Dressing Upgrades

- **2K Surface PBR & Filtering (`kit/sets/glb.ts`, `kit/assets/materials.ts`):** `asphalt_02`, `concrete_wall_001`, `oak_wood_planks`, `Carpet012`, dan `dirty_carpet` beresolusi 2K dengan `anisotropy = 16`, dukungan `clearcoat` pada `makePbrMaterial`, serta fallback `_matCache` anti-poisoning.
- **Atmospheric PostFX & `FogExp2` (`kit/sets/postfx.tsx`, `kit/sets/lighting.ts`, `kit/light.ts`):** `StudioPostFX` dengan `GTAO` (`aoIntensity = 0.78, aoRadius = 0.55`), `UnrealBloomPass` (`threshold = 1.15–1.18`), `fogExp2()`, dan map bayangan 4096.
- **Beveled Props & Dense Clutter (`kit/world/clutter.ts`):** `bevelBox()` (berbasis `RoundedBoxGeometry` ter-cache), `buildDesktopMonitor`, `buildPaperStack`, `buildCatenaryCable`, `buildAcUnit`, `buildUtilityPole`, `buildStreetSign`, `buildBeveledPedestal`, `buildMediaConsole`, dan `buildOfficeChair`.
- **Aturan Wajib `maxDim` untuk Prop Datar:** Selalu sertakan `opts.maxDim` pada prop tipis (`gamepad`, `classic_laptop`, `gaming_console`, `clipboard`, `binder_notebook`, `circuit_board`, `coffee_mug`) saat memanggil `cloneGameModel()` agar skala prop proporsional terhadap tinggi karakter.

## 6. InstancedMesh Exterior Detail & Atmospheric Calibration (`kit/world/instanced.ts`)

- **Instanced Architectural & Park Detail (`kit/world/instanced.ts`):** `buildInstancedBuildingDetails` (jendela 3D reflektif + lampu kantor, ledge lantai, penthouse atap, antena & beacon), `buildInstancedHorizonSkyline` (48 menara multi-tier horizon), `buildInstancedParkFlora` (~950 rumput 3D, ~220 batu taman, ~190 semak, ~280 bunga liar, dan bollard jalur taman), serta `buildInstancedCivicAndSpaceportDetails` & `buildInstancedAvenueMicroDetails` — semuanya memakai `THREE.InstancedMesh` (`frustumCulled = false`) agar tetap ringan di 30 fps.
- **Single Final `OutputPass` & Kalibrasi `FogExp2` (`kit/sets/postfx.tsx`, `kit/sets/lighting.ts`):** `OutputPass` ditempatkan sekali saja sebagai pass terakhir setelah `RenderPass -> GTAOPass -> UnrealBloomPass -> Vignette`, `gl.toneMappingExposure` tidak menimpa pengaturan canvas tanpa `exposure`, kepadatan `FogExp2` diturunkan ke `0.0022–0.0036` (eksterior) dan `0.0018` (interior), serta mesh cubemap internal `skbox` pada `VirtualCity.glb` disembunyikan agar langit dan kontras gedung tetap tajam.
