export function createSeedData() {
  const now = Date.now();
  const minsAgo = (m) => new Date(now - m * 60000).toISOString();

  return {
    nextIds: {
      makes: 4,
      cars: 4,
      car_configurations: 4,
      locations: 8,
      tracks: 19,
      races: 18,
    },
    makes: [
      { id: 1, name: 'BMW', img_path: './assets/make_bmw.png' },
      { id: 2, name: 'CHEVROLET', img_path: './assets/make_chevrolet.png' },
      { id: 3, name: 'MITSUBISHI', img_path: './assets/make_mitsubishi.png' },
    ],
    cars: [
      {
        id: 1,
        make_id: 1,
        name: 'Z4 LCI E89',
        class: 'D',
        img_path: './assets/car_bmw_z4.png',
      },
      {
        id: 2,
        make_id: 2,
        name: 'CAMARO LT',
        class: 'D',
        img_path: './assets/car_chevrolet_camaro.png',
      },
      {
        id: 3,
        make_id: 3,
        name: 'LANCER EVOLUTION X',
        class: 'D',
        img_path: './assets/car_mitsubishi_evo.png',
      },
    ],
    car_configurations: [
      {
        id: 1,
        car_id: 1,
        stage: 3,
        top_speed: 270.0,
        acceleration: 55.90,
        handling: 39.13,
        nitro: 11.68,
      },
      {
        id: 2,
        car_id: 2,
        stage: 3,
        top_speed: 283.6,
        acceleration: 62.20,
        handling: 51.15,
        nitro: 23.73,
      },
      {
        id: 3,
        car_id: 3,
        stage: 3,
        top_speed: 319.7,
        acceleration: 70.52,
        handling: 77.72,
        nitro: 71.51,
      },
    ],
    locations: [
      { id: 1, name: 'CHICAGO', img_path: './assets/loc_chicago.png' },
      { id: 2, name: 'HIMALAYAS', img_path: './assets/loc_himalayas.png' },
      { id: 3, name: 'GREENLAND', img_path: './assets/loc_greenland.png' },
      { id: 4, name: 'MOUNT FUJI', img_path: './assets/loc_fuji.png' },
      { id: 5, name: 'CAIRO', img_path: './assets/loc_cairo.png' },
      { id: 6, name: 'BUENOS AIRES', img_path: './assets/loc_buenos_aires.png' },
      { id: 7, name: 'THE CARIBBEAN', img_path: './assets/loc_caribbean.png' },
    ],
    tracks: [
      // Cairo (id: 5) — exact 6 tracks from mockup Mobile-11
      { id: 1, location_id: 5, name: 'ANCIENT WONDERS', img_path: './assets/track_ancient_wonders.png' },
      { id: 2, location_id: 5, name: 'THOUSAND MINARETS', img_path: './assets/track_thousand_minarets.png' },
      { id: 3, location_id: 5, name: 'URBAN BLAZE', img_path: './assets/track_urban_blaze.png' },
      { id: 4, location_id: 5, name: 'NILE RIVER', img_path: './assets/track_nile_river.png' },
      { id: 5, location_id: 5, name: "PHARAOH'S GAMES", img_path: './assets/track_pharaohs_games.png' },
      { id: 6, location_id: 5, name: 'SCENIC ROUTE', img_path: './assets/track_scenic_route.png' },
      // Chicago (id: 1) — includes City of Lights from Leaderboard mockup
      { id: 7, location_id: 1, name: 'CITY OF LIGHTS', img_path: './assets/track_urban_blaze.png' },
      { id: 8, location_id: 1, name: 'WINDY CITY', img_path: './assets/track_nile_river.png' },
      // Himalayas (id: 2)
      { id: 9, location_id: 2, name: 'FROZEN ROUTE', img_path: './assets/track_ancient_wonders.png' },
      { id: 10, location_id: 2, name: 'LANDSLIDE', img_path: './assets/track_scenic_route.png' },
      // Greenland (id: 3)
      { id: 11, location_id: 3, name: 'ICEBREAKER', img_path: './assets/track_thousand_minarets.png' },
      { id: 12, location_id: 3, name: 'OUT OF THE CENTER', img_path: './assets/track_pharaohs_games.png' },
      // Mount Fuji (id: 4)
      { id: 13, location_id: 4, name: 'SAKURA VALLEY', img_path: './assets/track_scenic_route.png' },
      { id: 14, location_id: 4, name: 'SHRINE RUN', img_path: './assets/track_ancient_wonders.png' },
      // Buenos Aires (id: 6)
      { id: 15, location_id: 6, name: 'LA BOCA', img_path: './assets/track_urban_blaze.png' },
      { id: 16, location_id: 6, name: 'CROSSTOWN', img_path: './assets/track_nile_river.png' },
      // The Caribbean (id: 7)
      { id: 17, location_id: 7, name: 'BEACH LANDING', img_path: './assets/track_thousand_minarets.png' },
      { id: 18, location_id: 7, name: 'HELL VALE', img_path: './assets/track_pharaohs_games.png' },
    ],
    // Seed races matching Your races, Last games, Leaderboard & Top 3 cars (each car >= 3 tracks)
    races: [
      // Most recent races (appear at top of Your races & Last games)
      { id: 1, config_id: 1, track_id: 4, place: 1, time_ms: 69203, created_at: minsAgo(5) },   // BMW, Cairo Nile River 1:09.203
      { id: 2, config_id: 3, track_id: 3, place: 3, time_ms: 66779, created_at: minsAgo(15) },  // Evo, Cairo Urban Blaze 1:06.779
      { id: 3, config_id: 1, track_id: 4, place: 1, time_ms: 68967, created_at: minsAgo(25) },  // BMW, Cairo Nile River 1:08.967
      { id: 4, config_id: 2, track_id: 6, place: 5, time_ms: 86012, created_at: minsAgo(35) },  // Camaro, Cairo Scenic Route 1:26.012

      // City of Lights (matches Mobile-10 Leaderboard: BMW 1:09, Evo 1:11, Camaro 1:25)
      { id: 5, config_id: 1, track_id: 7, place: 1, time_ms: 69120, created_at: minsAgo(50) },
      { id: 6, config_id: 3, track_id: 7, place: 2, time_ms: 71340, created_at: minsAgo(60) },
      { id: 7, config_id: 2, track_id: 7, place: 3, time_ms: 85180, created_at: minsAgo(70) },

      // Extra Cairo Urban Blaze & Scenic Route & Ancient Wonders so all 3 cars have >= 3 distinct tracks
      { id: 8, config_id: 1, track_id: 3, place: 1, time_ms: 69040, created_at: minsAgo(90) },
      { id: 9, config_id: 2, track_id: 3, place: 4, time_ms: 74500, created_at: minsAgo(105) },
      { id: 10, config_id: 3, track_id: 4, place: 2, time_ms: 71420, created_at: minsAgo(120) },
      { id: 11, config_id: 2, track_id: 4, place: 4, time_ms: 78300, created_at: minsAgo(135) },
      { id: 12, config_id: 1, track_id: 6, place: 1, time_ms: 79450, created_at: minsAgo(150) },
      { id: 13, config_id: 3, track_id: 6, place: 2, time_ms: 82100, created_at: minsAgo(165) },
      { id: 14, config_id: 1, track_id: 1, place: 1, time_ms: 74200, created_at: minsAgo(180) },
      { id: 15, config_id: 3, track_id: 1, place: 2, time_ms: 76900, created_at: minsAgo(195) },
      { id: 16, config_id: 2, track_id: 1, place: 3, time_ms: 83400, created_at: minsAgo(210) },
      { id: 17, config_id: 1, track_id: 2, place: 2, time_ms: 87050, created_at: minsAgo(225) },
    ],
  };
}
