// test-apellido.mjs (Node 18+, sin dependencias — 9 APIs globales)
const apellido = process.argv[2] || "Ghelfi";

const USER_AGENT = "ExpedienteApellidosTest/1.0 (prueba-local)";
const TIMEOUT_MS = 9000;

const TRADUCCION_OSM_KEY = {
  highway: "🛣️ Calle / Camino",
  place: "🏘️ Pueblo / Localidad",
  amenity: "☕ Lugar público",
  shop: "🏪 Comercio",
  leisure: "🌳 Plaza / Parque",
  tourism: "🏨 Turismo",
  natural: "⛰️ Geografía",
  railway: "🚉 Estación",
  building: "🏛️ Edificio",
};

const TRADUCCION_OSM_VALUE = {
  bakery: "Panadería",
  restaurant: "Restaurante",
  cafe: "Cafetería",
  bar: "Bar",
  clothes: "Indumentaria",
  jewellery: "Joyería",
  jewelry: "Joyería",
  shoes: "Zapatería",
  supermarket: "Supermercado",
  convenience: "Kiosco / Almacén",
  hairdresser: "Peluquería",
  car_repair: "Taller mecánico",
  pharmacy: "Farmacia",
  hotel: "Hotel",
  village: "Pueblo",
  hamlet: "Aldea / Paraje",
  isolated_dwelling: "Caserío / Paraje",
  town: "Ciudad pequeña",
  suburb: "Barrio",
  residential: "Calle residencial",
  park: "Parque",
  bus_stop: "Parada de colectivo",
  halt: "Estación / Apeadero",
};

const OSM_VALUES_IGNORADOS = new Set([
  "yes",
  "unclassified",
  "road",
  "unknown",
]);

const TRADUCCION_REINO = {
  Animalia: "🐾 Animal",
  Plantae: "🌿 Planta",
  Fungi: "🍄 Hongo",
  Bacteria: "🦠 Bacteria",
  Chromista: "🌊 Alga / Cromista",
  Protozoa: "🔬 Protozoo",
};

function normalizar(texto = "") {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function crearRegexPalabraExacta(term) {
  const escapado = normalizar(term).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`\\b${escapado}\\b`, "i");
}

async function fetchJSON(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    signal: AbortSignal.timeout(TIMEOUT_MS),
    headers: {
      "User-Agent": USER_AGENT,
      Accept: "application/json",
      ...options.headers,
    },
  });
  return {
    status: res.status,
    ok: res.ok,
    data: await res.json().catch(() => null),
  };
}

// 1. WIKIDATA (Personas, lugares y entidades globales)
async function buscarWikidata(term) {
  const regexExacto = crearRegexPalabraExacta(term);
  const searchUrl = `https://www.wikidata.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(term)}&srlimit=15&format=json`;
  const searchRes = await fetchJSON(searchUrl);
  const hits = searchRes.data?.query?.search || [];
  if (hits.length === 0) return [];

  const ids = hits.map((h) => h.title).join("|");
  const detailsUrl = `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${ids}&props=labels|descriptions|claims|sitelinks&languages=es|en|it&format=json`;
  const detailsRes = await fetchJSON(detailsUrl);
  const entities = detailsRes.data?.entities || {};

  // Ignora apellidos (Q101352), desambiguaciones (Q4167410) y asteroides/objetos astronómicos (Q3863, Q386724, Q6999)
  const TIPOS_IGNORADOS = new Set([
    "Q101352",
    "Q4167410",
    "Q3863",
    "Q386724",
    "Q6999",
  ]);

  return hits
    .map((h) => {
      const ent = entities[h.title];
      if (!ent) return null;

      const label =
        ent.labels?.es?.value ||
        ent.labels?.en?.value ||
        ent.labels?.it?.value ||
        h.title;

      if (!regexExacto.test(normalizar(label))) return null;

      const p31Ids = (ent.claims?.P31 || [])
        .map((c) => c.mainsnak?.datavalue?.value?.id)
        .filter(Boolean);

      if (p31Ids.some((id) => TIPOS_IGNORADOS.has(id))) return null;

      const desc =
        ent.descriptions?.es?.value ||
        ent.descriptions?.en?.value ||
        ent.descriptions?.it?.value ||
        null;

      const coords = ent.claims?.P625?.[0]?.mainsnak?.datavalue?.value || null;
      const archivoFoto =
        ent.claims?.P18?.[0]?.mainsnak?.datavalue?.value || null;
      const sitelinksCount = Object.keys(ent.sitelinks || {}).length;

      if (sitelinksCount === 0 && !desc && !archivoFoto) return null;

      let tipo = "Entidad";
      if (p31Ids.includes("Q5")) tipo = "Persona";
      else if (coords) tipo = "Lugar";

      return {
        id: h.title,
        nombre: label,
        descripcion: desc || "Sin descripción",
        tipo,
        relevancia: sitelinksCount,
        foto: archivoFoto
          ? `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(archivoFoto)}?width=400`
          : null,
        coords: coords ? { lat: coords.latitude, lon: coords.longitude } : null,
        url: `https://www.wikidata.org/wiki/${h.title}`,
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.relevancia - a.relevancia)
    .slice(0, 8);
}

// 2. PHOTON / OPENSTREETMAP (Lugares en todo el mundo)
async function buscarLugaresMundo(term) {
  const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(term)}&limit=30`;
  const res = await fetchJSON(url);
  const features = res.data?.features || [];
  const regexExacto = crearRegexPalabraExacta(term);
  const vistos = new Set();

  return features
    .filter((f) => {
      const nombre = f.properties?.name || f.properties?.street || "";
      return regexExacto.test(normalizar(nombre));
    })
    .map((f) => {
      const p = f.properties;
      const [lon, lat] = f.geometry.coordinates;
      const nombre = p.name || p.street;
      const pais = p.country || "Desconocido";
      const ciudad = p.city || p.state || "";

      const baseTipo = TRADUCCION_OSM_KEY[p.osm_key] || `📍 ${p.osm_key}`;
      const rawVal = p.osm_value;
      const detalleRubro =
        rawVal && !OSM_VALUES_IGNORADOS.has(rawVal)
          ? TRADUCCION_OSM_VALUE[rawVal] || rawVal
          : null;

      return {
        nombre,
        tipo: detalleRubro ? `${baseTipo} (${detalleRubro})` : baseTipo,
        ubicacion: [ciudad, pais].filter(Boolean).join(", "),
        pais,
        coords: { lat, lon },
        streetView: `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${lat},${lon}`,
      };
    })
    .filter((item) => {
      const clave = `${normalizar(item.nombre)}|${normalizar(item.ubicacion)}`;
      if (vistos.has(clave)) return false;
      vistos.add(clave);
      return true;
    })
    .slice(0, 12);
}

// 3. NASA JPL SBDB (Asteroides + fix para traer órbita en HTTP 300)
function extraerOrbitaNasa(data) {
  const elements = data?.orbit?.elements || [];
  const getEl = (name) => elements.find((e) => e.name === name)?.value;
  const a = getEl("a");
  const e = getEl("e");
  const per = getEl("per");
  const diametro = (data?.phys_par || []).find(
    (p) => p.name === "diameter",
  )?.value;

  if (!a) return null;
  const partes = [
    `Semieje: ${Number(a).toFixed(2)} UA`,
    `Exc: ${Number(e).toFixed(2)}`,
    `Vuelta al Sol: ${(Number(per) / 365.25).toFixed(1)} años`,
  ];
  if (diametro) partes.push(`Diámetro: ${Number(diametro).toFixed(1)} km`);
  return partes.join(" | ");
}

async function buscarAsteroidesNasa(term) {
  const regexExacto = crearRegexPalabraExacta(term);
  const url = `https://ssd-api.jpl.nasa.gov/sbdb.api?sstr=${encodeURIComponent(`*${term}*`)}&phys-par=1`;
  const res = await fetchJSON(url);

  if (res.status === 404) return { total: 0, destacado: null, otros: [] };

  if (res.status === 300 && res.data?.list) {
    const lista = res.data.list;
    const elegido =
      lista.find((a) => regexExacto.test(normalizar(a.name))) || lista[0];
    const detalleRes = await fetchJSON(
      `https://ssd-api.jpl.nasa.gov/sbdb.api?sstr=${encodeURIComponent(elegido.pdes)}&phys-par=1`,
    );

    return {
      total: Number(res.data.count || lista.length),
      destacado: {
        nombre: detalleRes.data?.object?.fullname || elegido.name,
        orbita: extraerOrbitaNasa(detalleRes.data),
      },
      otros: lista
        .filter((a) => a.pdes !== elegido.pdes)
        .slice(0, 4)
        .map((a) => `${a.name} (${a.pdes})`),
    };
  }

  if (res.ok && res.data?.object) {
    return {
      total: 1,
      destacado: {
        nombre: res.data.object.fullname,
        orbita: extraerOrbitaNasa(res.data),
      },
      otros: [],
    };
  }

  return { total: 0, destacado: null, otros: [] };
}

// 4. OPEN LIBRARY (Libros con diversidad de autores)
async function buscarLibros(term) {
  const regexExacto = crearRegexPalabraExacta(term);
  const url = `https://openlibrary.org/search.json?q=${encodeURIComponent(term)}&fields=key,title,author_name,first_publish_year,cover_i,edition_count&limit=25`;
  const res = await fetchJSON(url);
  const docs = res.data?.docs || [];

  const ordenados = docs
    .filter((b) => {
      const enTitulo = regexExacto.test(normalizar(b.title || ""));
      const enAutor = (b.author_name || []).some((a) =>
        regexExacto.test(normalizar(a)),
      );
      return enTitulo || enAutor;
    })
    .sort((a, b) => {
      const scoreA = (a.cover_i ? 1000 : 0) + (a.edition_count || 0);
      const scoreB = (b.cover_i ? 1000 : 0) + (b.edition_count || 0);
      return scoreB - scoreA;
    });

  // Primera pasada: máx 2 por autor; si no llegamos a 5, rellenamos con los restantes
  const conteoAutor = new Map();
  const variados = [];
  const sobrantes = [];

  for (const b of ordenados) {
    const autorKey = normalizar(b.author_name?.[0] || "desconocido");
    const count = conteoAutor.get(autorKey) || 0;
    if (count < 2) {
      variados.push(b);
      conteoAutor.set(autorKey, count + 1);
    } else {
      sobrantes.push(b);
    }
  }

  return [...variados, ...sobrantes].slice(0, 5).map((b) => ({
    titulo: b.title,
    autor: (b.author_name || ["Autor desconocido"]).slice(0, 2).join(", "),
    anio: b.first_publish_year || "s/f",
    ediciones: b.edition_count || 1,
    tapa: b.cover_i
      ? `https://covers.openlibrary.org/b/id/${b.cover_i}-M.jpg`
      : null,
  }));
}

// 5. DEEZER (Música con preview de 30s)
async function buscarMusica(term) {
  const regexExacto = crearRegexPalabraExacta(term);
  const url = `https://api.deezer.com/search?q=${encodeURIComponent(term)}&limit=25`;
  const res = await fetchJSON(url);
  const tracks = res.data?.data || [];

  const conteoPorArtista = new Map();

  return tracks
    .filter((t) => {
      const enTitulo = regexExacto.test(normalizar(t.title || ""));
      const enArtista = regexExacto.test(normalizar(t.artist?.name || ""));
      const enAlbum = regexExacto.test(normalizar(t.album?.title || ""));
      return enTitulo || enArtista || enAlbum;
    })
    .sort((a, b) => (b.rank || 0) - (a.rank || 0))
    .filter((t) => {
      const artistaKey = normalizar(t.artist?.name || "");
      const actual = conteoPorArtista.get(artistaKey) || 0;
      if (actual >= 2) return false;
      conteoPorArtista.set(artistaKey, actual + 1);
      return true;
    })
    .slice(0, 5)
    .map((t) => ({
      trackId: t.id,
      titulo: t.title,
      artista: t.artist?.name,
      album: t.album?.title,
      previewDisponible: Boolean(t.preview),
    }));
}

// 6. GBIF (Especies biológicas — con truco de sufijos latinos -i / -ii / -ae / -ensis)
async function buscarEspeciesGBIF(term) {
  const base = normalizar(term).replace(/[^a-z]/g, "");
  if (base.length < 3) return [];

  const sinVocalFinal = base.replace(/[aeiou]$/, "");
  const variantes = [
    ...new Set([
      base,
      `${base}i`,
      `${base}ii`,
      `${base}ae`,
      `${base}ensis`,
      ...(sinVocalFinal !== base && sinVocalFinal.length >= 3
        ? [`${sinVocalFinal}i`, `${sinVocalFinal}ii`, `${sinVocalFinal}ae`]
        : []),
    ]),
  ];

  // Dataset oficial GBIF Backbone Taxonomy para evitar especies duplicadas
  const BACKBONE_KEY = "d7dddbf4-2cf0-4f39-9b2a-bb099caae36c";

  const respuestas = await Promise.all(
    variantes.map((v) =>
      fetchJSON(
        `https://api.gbif.org/v1/species/search?q=${encodeURIComponent(v)}&datasetKey=${BACKBONE_KEY}&rank=SPECIES&status=ACCEPTED&limit=10`,
      ),
    ),
  );

  const regexVariantes = new RegExp(`\\b(${variantes.join("|")})\\b`, "i");
  const vistas = new Set();
  const especies = [];

  for (const res of respuestas) {
    for (const sp of res.data?.results || []) {
      const nombre = sp.canonicalName || sp.scientificName || "";
      if (!nombre || vistas.has(nombre)) continue;
      if (!regexVariantes.test(normalizar(nombre))) continue;

      vistas.add(nombre);
      especies.push({
        nombreCientifico: nombre,
        reino: TRADUCCION_REINO[sp.kingdom] || sp.kingdom || "Organismo",
        grupo: [sp.class, sp.order, sp.family].filter(Boolean).join(" › "),
        url: `https://www.gbif.org/species/${sp.key}`,
      });
    }
  }

  return especies.slice(0, 6);
}

// 7. ART INSTITUTE OF CHICAGO (Obras de museo en dominio público)
async function buscarArteChicago(term) {
  const regexExacto = crearRegexPalabraExacta(term);
  const url = `https://api.artic.edu/api/v1/artworks/search?q=${encodeURIComponent(term)}&query[term][is_public_domain]=true&fields=id,title,artist_display,date_display,image_id,artwork_type_title&limit=20`;
  const res = await fetchJSON(url, {
    headers: { "AIC-User-Agent": USER_AGENT },
  });

  const obras = res.data?.data || [];

  return obras
    .filter((o) => {
      const enTitulo = regexExacto.test(normalizar(o.title || ""));
      const enArtista = regexExacto.test(normalizar(o.artist_display || ""));
      return enTitulo || enArtista;
    })
    .slice(0, 5)
    .map((o) => ({
      titulo: o.title,
      artista: (o.artist_display || "Artista desconocido").split("\n")[0],
      fecha: o.date_display || "s/f",
      tipo: o.artwork_type_title || "Obra",
      imagen: o.image_id
        ? `https://www.artic.edu/iiif/2/${o.image_id}/full/843,/0/default.jpg`
        : null,
      url: `https://www.artic.edu/artworks/${o.id}`,
    }));
}

// 8. CROSSREF (Papers científicos más citados escritos por alguien con ese apellido)
async function buscarPapersCrossref(term) {
  const regexExacto = crearRegexPalabraExacta(term);
  const url = `https://api.crossref.org/works?query.author=${encodeURIComponent(term)}&sort=is-referenced-by-count&order=desc&rows=20&select=DOI,title,author,published,is-referenced-by-count,container-title&mailto=prueba@expediente-apellidos.local`;
  const res = await fetchJSON(url);
  const items = res.data?.message?.items || [];

  return items
    .filter((p) =>
      (p.author || []).some((au) =>
        regexExacto.test(normalizar(au.family || "")),
      ),
    )
    .slice(0, 5)
    .map((p) => {
      const autorMatch = p.author.find((au) =>
        regexExacto.test(normalizar(au.family || "")),
      );
      const nombreAutor = [autorMatch?.given, autorMatch?.family]
        .filter(Boolean)
        .join(" ");
      const anio = p.published?.["date-parts"]?.[0]?.[0] || "s/f";
      return {
        titulo: (p.title?.[0] || "Sin título").replace(/\s+/g, " ").trim(),
        autor: nombreAutor,
        anio,
        revista: p["container-title"]?.[0] || "Publicación académica",
        citas: p["is-referenced-by-count"] || 0,
        url: `https://doi.org/${p.DOI}`,
      };
    });
}

// 9. TVMAZE (Series y personas de TV — sin API key)
async function buscarTVMaze(term) {
  const regexExacto = crearRegexPalabraExacta(term);
  const [showsRes, peopleRes] = await Promise.all([
    fetchJSON(
      `https://api.tvmaze.com/search/shows?q=${encodeURIComponent(term)}`,
    ),
    fetchJSON(
      `https://api.tvmaze.com/search/people?q=${encodeURIComponent(term)}`,
    ),
  ]);

  const series = (showsRes.data || [])
    .map((item) => item.show)
    .filter((s) => s && regexExacto.test(normalizar(s.name || "")))
    .slice(0, 4)
    .map((s) => ({
      nombre: s.name,
      anio: s.premiered ? s.premiered.slice(0, 4) : "s/f",
      idioma: s.language || "",
      poster: Boolean(s.image?.medium),
      url: s.url,
    }));

  const personas = (peopleRes.data || [])
    .map((item) => item.person)
    .filter((p) => p && regexExacto.test(normalizar(p.name || "")))
    .slice(0, 5)
    .map((p) => ({
      nombre: p.name,
      pais: p.country?.name || "País desconocido",
      foto: Boolean(p.image?.medium),
      url: p.url,
    }));

  return { series, personas };
}

// EJECUCIÓN EN PARALELO
async function main() {
  console.log(
    `\n🔍 Buscando expediente global (9 APIs) para: "${apellido}"...\n`,
  );
  const inicio = performance.now();

  const [wikidata, mundo, nasa, libros, musica, especies, arte, papers, tv] =
    await Promise.allSettled([
      buscarWikidata(apellido),
      buscarLugaresMundo(apellido),
      buscarAsteroidesNasa(apellido),
      buscarLibros(apellido),
      buscarMusica(apellido),
      buscarEspeciesGBIF(apellido),
      buscarArteChicago(apellido),
      buscarPapersCrossref(apellido),
      buscarTVMaze(apellido),
    ]);

  const tiempoMs = Math.round(performance.now() - inicio);

  console.log("=== 📚 WIKIDATA ===");
  if (wikidata.status === "fulfilled" && wikidata.value.length > 0) {
    wikidata.value.forEach((item) => {
      const extras = [
        item.foto ? "📷 Foto" : null,
        item.coords
          ? `📍 ${item.coords.lat.toFixed(2)}, ${item.coords.lon.toFixed(2)}`
          : null,
        `🌐 ${item.relevancia} wikis`,
      ]
        .filter(Boolean)
        .join(" | ");
      console.log(
        `• [${item.tipo}] ${item.nombre}: ${item.descripcion} (${extras})`,
      );
    });
  } else {
    console.log(
      wikidata.status === "rejected"
        ? `Error: ${wikidata.reason}`
        : "Sin resultados.",
    );
  }

  console.log("\n=== 🌍 LUGARES EN EL MUNDO (OpenStreetMap / Photon) ===");
  if (mundo.status === "fulfilled" && mundo.value.length > 0) {
    const paises = [...new Set(mundo.value.map((l) => l.pais))];
    console.log(
      `Encontrados: ${mundo.value.length} en ${paises.length} país(es): ${paises.join(", ")}`,
    );
    mundo.value
      .slice(0, 6)
      .forEach((l) =>
        console.log(`• ${l.tipo} "${l.nombre}" — ${l.ubicacion}`),
      );
  } else {
    console.log(
      mundo.status === "rejected"
        ? `Error: ${mundo.reason}`
        : "Sin lugares encontrados.",
    );
  }

  console.log("\n=== ☄️  NASA ASTEROIDES (SBDB) ===");
  if (nasa.status === "fulfilled" && nasa.value.total > 0) {
    console.log(`Encontrados: ${nasa.value.total}`);
    console.log(`• ⭐ ${nasa.value.destacado.nombre}`);
    if (nasa.value.destacado.orbita)
      console.log(`  ${nasa.value.destacado.orbita}`);
    nasa.value.otros.forEach((o) => console.log(`• También: ${o}`));
  } else {
    console.log(
      nasa.status === "rejected"
        ? `Error: ${nasa.reason}`
        : "Ningún asteroide.",
    );
  }

  console.log("\n=== 🧬 BIOLOGÍA Y ESPECIES (GBIF) ===");
  if (especies.status === "fulfilled" && especies.value.length > 0) {
    especies.value.forEach((e) =>
      console.log(
        `• ${e.reino} *${e.nombreCientifico}* (${e.grupo || "Sin taxonomía"}) -> ${e.url}`,
      ),
    );
  } else {
    console.log(
      especies.status === "rejected"
        ? `Error: ${especies.reason}`
        : "Sin especies registradas.",
    );
  }

  console.log(
    "\n=== 🎨 MUSEO / ARTE EN DOMINIO PÚBLICO (Art Institute of Chicago) ===",
  );
  if (arte.status === "fulfilled" && arte.value.length > 0) {
    arte.value.forEach((o) =>
      console.log(
        `• "${o.titulo}" — ${o.artista} (${o.fecha}) [${o.tipo}] ${o.imagen ? "| 🖼️ HD" : ""}`,
      ),
    );
  } else {
    console.log(
      arte.status === "rejected"
        ? `Error: ${arte.reason}`
        : "Sin obras en dominio público.",
    );
  }

  console.log("\n=== 🔬 CIENCIA Y PAPERS (Crossref) ===");
  if (papers.status === "fulfilled" && papers.value.length > 0) {
    papers.value.forEach((p) =>
      console.log(
        `• "${p.titulo}" — ${p.autor} (${p.anio}) | ${p.citas} citas [${p.revista}]`,
      ),
    );
  } else {
    console.log(
      papers.status === "rejected"
        ? `Error: ${papers.reason}`
        : "Sin papers encontrados.",
    );
  }

  console.log("\n=== 🎬 TV Y SERIES (TVMaze) ===");
  if (
    tv.status === "fulfilled" &&
    (tv.value.series.length > 0 || tv.value.personas.length > 0)
  ) {
    tv.value.series.forEach((s) =>
      console.log(
        `• [Serie] "${s.nombre}" (${s.anio}) ${s.poster ? "| 🖼️ Póster" : ""}`,
      ),
    );
    tv.value.personas.forEach((p) =>
      console.log(
        `• [Persona] ${p.nombre} (${p.pais}) ${p.foto ? "| 📷 Foto" : ""}`,
      ),
    );
  } else {
    console.log(
      tv.status === "rejected"
        ? `Error: ${tv.reason}`
        : "Sin resultados en TV.",
    );
  }

  console.log("\n=== 📖 OPEN LIBRARY (Libros) ===");
  if (libros.status === "fulfilled" && libros.value.length > 0) {
    libros.value.forEach((b) =>
      console.log(
        `• "${b.titulo}" — ${b.autor} (${b.anio}) | ${b.ediciones} ed. ${b.tapa ? "| 🖼️ Con tapa" : ""}`,
      ),
    );
  } else {
    console.log(
      libros.status === "rejected" ? `Error: ${libros.reason}` : "Sin libros.",
    );
  }

  console.log("\n=== 🎵 DEEZER (Música) ===");
  if (musica.status === "fulfilled" && musica.value.length > 0) {
    musica.value.forEach((m) =>
      console.log(
        `• "${m.titulo}" — ${m.artista} (${m.album}) | ${m.previewDisponible ? "▶️ Preview 30s" : "Sin preview"}`,
      ),
    );
  } else {
    console.log(
      musica.status === "rejected" ? `Error: ${musica.reason}` : "Sin música.",
    );
  }

  console.log(`\n⏱️  Terminado en ${tiempoMs} ms\n`);
}

main();
