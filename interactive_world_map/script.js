const WORLD_ATLAS_URL = "https://cdn.jsdelivr.net/npm/visionscarto-world-atlas@1/world/110m.json";
const POPULATION_URL =
  "https://api.worldbank.org/v2/country/all/indicator/SP.POP.TOTL?format=json&mrnev=1&per_page=20000";

const state = {
  features: [],
  populationByIso3: new Map(),
  selectedIso3: null,
  region: "all",
  color: null,
  projection: null,
  path: null,
  zoom: null,
};

const svg = d3.select("#worldMap");
const tooltip = d3.select("#tooltip");
const sourceChip = document.querySelector("#sourceChip");
const countrySearch = document.querySelector("#countrySearch");
const regionFilter = document.querySelector("#regionFilter");
const rankingList = document.querySelector("#rankingList");
const rankContext = document.querySelector("#rankContext");
const countrySummary = document.querySelector("#countrySummary");
const populationMetric = document.querySelector("#populationMetric");
const yearMetric = document.querySelector("#yearMetric");
const censusMetric = document.querySelector("#censusMetric");
const regionMetric = document.querySelector("#regionMetric");

const formatPopulation = d3.format(",");
const formatShort = d3.format(".3s");
const unknown = "-";

const layer = svg.append("g");
const mapLayer = layer.append("g");

function getSize() {
  const bounds = svg.node().getBoundingClientRect();
  return {
    width: Math.max(320, bounds.width),
    height: Math.max(420, bounds.height),
  };
}

function getIso3(feature) {
  return feature?.properties?.a3 || feature?.properties?.iso_a3 || feature?.properties?.adm0_a3;
}

function getCountryName(feature) {
  return feature?.properties?.name || feature?.properties?.name_en || "Unknown country";
}

function getRegion(feature) {
  return feature?.properties?.region_un || feature?.properties?.continent || "Other";
}

function getPopulation(feature) {
  return state.populationByIso3.get(getIso3(feature));
}

function getLastCensus(feature) {
  const value = feature?.properties?.lastcensus;
  return value && value !== "-99" ? value : unknown;
}

function normalizePopulationResponse(response) {
  const rows = Array.isArray(response) ? response[1] || [] : [];
  return rows
    .filter((row) => row.countryiso3code && row.value && row.countryiso3code.length === 3)
    .map((row) => ({
      iso3: row.countryiso3code,
      country: row.country?.value || row.countryiso3code,
      value: Number(row.value),
      year: row.date,
    }));
}

async function loadData() {
  const [world, populationResponse] = await Promise.all([
    d3.json(WORLD_ATLAS_URL),
    d3.json(POPULATION_URL),
  ]);

  const countries = topojson.feature(world, world.objects.countries).features;
  const populationRows = normalizePopulationResponse(populationResponse);

  state.populationByIso3 = new Map(populationRows.map((row) => [row.iso3, row]));
  state.features = countries
    .filter((feature) => getIso3(feature) && getCountryName(feature))
    .sort((a, b) => d3.ascending(getCountryName(a), getCountryName(b)));

  const values = state.features
    .map((feature) => getPopulation(feature)?.value)
    .filter((value) => Number.isFinite(value) && value > 0);

  state.color = d3
    .scaleSequentialLog(d3.interpolateRgbBasis(["#d9ead7", "#75bba6", "#138477", "#c44936"]))
    .domain(d3.extent(values));

  const latestYear = d3.max(populationRows, (row) => Number(row.year));
  sourceChip.textContent = `Population: World Bank SP.POP.TOTL, latest non-empty values through ${latestYear}. Boundaries: Visionscarto / Natural Earth.`;

  hydrateControls();
  drawMap();
  updateRanking();
}

function hydrateControls() {
  const regions = Array.from(new Set(state.features.map(getRegion))).sort(d3.ascending);
  regions.forEach((region) => {
    const option = document.createElement("option");
    option.value = region;
    option.textContent = region;
    regionFilter.append(option);
  });

  const datalist = document.createElement("datalist");
  datalist.id = "countryOptions";
  state.features.forEach((feature) => {
    const option = document.createElement("option");
    option.value = getCountryName(feature);
    datalist.append(option);
  });
  document.body.append(datalist);
  countrySearch.setAttribute("list", "countryOptions");
}

function drawMap() {
  const { width, height } = getSize();
  svg.attr("viewBox", `0 0 ${width} ${height}`);
  layer.attr("transform", null);

  state.projection = d3
    .geoNaturalEarth1()
    .fitExtent(
      [
        [18, 18],
        [width - 18, height - 18],
      ],
      { type: "Sphere" },
    );
  state.path = d3.geoPath(state.projection);

  mapLayer.selectAll("*").remove();
  mapLayer.append("path").attr("class", "sphere").attr("d", state.path({ type: "Sphere" }));
  mapLayer
    .append("path")
    .datum(d3.geoGraticule10())
    .attr("class", "graticule")
    .attr("d", state.path);

  mapLayer
    .selectAll("path.country")
    .data(state.features, getIso3)
    .join("path")
    .attr("class", "country")
    .attr("data-iso3", getIso3)
    .attr("d", state.path)
    .attr("fill", countryFill)
    .on("pointerenter", onCountryEnter)
    .on("pointermove", onCountryMove)
    .on("pointerleave", onCountryLeave)
    .on("click", (_, feature) => selectCountry(feature, { zoom: true }));

  state.zoom = d3
    .zoom()
    .scaleExtent([1, 7])
    .translateExtent([
      [-width * 0.4, -height * 0.35],
      [width * 1.4, height * 1.35],
    ])
    .on("zoom", (event) => {
      layer.attr("transform", event.transform);
      layer.selectAll(".country").attr("stroke-width", 0.45 / event.transform.k);
    });

  svg.call(state.zoom);
  reflectMapState();
}

function countryFill(feature) {
  const population = getPopulation(feature)?.value;
  return population ? state.color(population) : "var(--land-empty)";
}

function onCountryEnter(event, feature) {
  d3.select(event.currentTarget).raise().classed("is-active", true);
  showTooltip(event, feature);
}

function onCountryMove(event, feature) {
  showTooltip(event, feature);
}

function onCountryLeave(event) {
  d3.select(event.currentTarget).classed("is-active", getIso3(event.currentTarget.__data__) === state.selectedIso3);
  tooltip.attr("hidden", true);
}

function showTooltip(event, feature) {
  const population = getPopulation(feature);
  tooltip.html("").attr("hidden", null)
    .style("left", `${event.clientX + 14}px`)
    .style("top", `${event.clientY + 14}px`);

  tooltip.append("strong").text(getCountryName(feature));
  tooltip
    .append("span")
    .text(population ? `${formatPopulation(population.value)} people (${population.year})` : "No population value");
}

function selectCountry(feature, options = {}) {
  const iso3 = getIso3(feature);
  state.selectedIso3 = iso3;
  countrySearch.value = getCountryName(feature);
  updateDetail(feature);
  reflectMapState();

  if (options.zoom) {
    zoomToFeature(feature);
  }
}

function zoomToFeature(feature) {
  const { width, height } = getSize();
  const [[x0, y0], [x1, y1]] = state.path.bounds(feature);
  const dx = x1 - x0;
  const dy = y1 - y0;
  const x = (x0 + x1) / 2;
  const y = (y0 + y1) / 2;
  const scale = Math.max(1, Math.min(5.3, 0.86 / Math.max(dx / width, dy / height)));
  const transform = d3.zoomIdentity.translate(width / 2, height / 2).scale(scale).translate(-x, -y);

  svg.transition().duration(650).call(state.zoom.transform, transform);
}

function updateDetail(feature) {
  const population = getPopulation(feature);
  countrySummary.replaceChildren();
  const label = document.createElement("p");
  const heading = document.createElement("h2");
  const description = document.createElement("p");
  label.className = "eyebrow";
  label.textContent = "Selected country";
  heading.textContent = getCountryName(feature);
  description.textContent = population
    ? "Latest available national population total from the World Bank indicator feed."
    : "No population total is available for this country in the current feed.";
  countrySummary.append(label, heading, description);

  populationMetric.textContent = population ? formatPopulation(population.value) : unknown;
  yearMetric.textContent = population?.year || unknown;
  censusMetric.textContent = getLastCensus(feature);
  regionMetric.textContent = getRegion(feature);
}

function reflectMapState() {
  svg.selectAll(".country")
    .classed("is-active", (feature) => getIso3(feature) === state.selectedIso3)
    .classed("is-dimmed", (feature) => state.region !== "all" && getRegion(feature) !== state.region)
    .attr("fill", countryFill);
}

function updateRanking() {
  const ranked = state.features
    .filter((feature) => state.region === "all" || getRegion(feature) === state.region)
    .map((feature) => ({ feature, population: getPopulation(feature) }))
    .filter((item) => item.population?.value)
    .sort((a, b) => d3.descending(a.population.value, b.population.value))
    .slice(0, 10);

  rankContext.textContent = state.region === "all" ? "Global top 10" : `${state.region} top 10`;
  rankingList.innerHTML = "";

  ranked.forEach(({ feature, population }) => {
    const item = document.createElement("li");
    const button = document.createElement("button");
    const name = document.createElement("span");
    const value = document.createElement("span");

    button.type = "button";
    name.className = "rank-name";
    name.textContent = getCountryName(feature);
    value.className = "rank-value";
    value.textContent = formatShort(population.value).replace("G", "B");
    button.append(name, value);
    button.addEventListener("click", () => selectCountry(feature, { zoom: true }));
    item.append(button);
    rankingList.append(item);
  });
}

function findCountryBySearch(value) {
  const query = value.trim().toLowerCase();
  if (!query) {
    return null;
  }

  return (
    state.features.find((feature) => getCountryName(feature).toLowerCase() === query) ||
    state.features.find((feature) => getCountryName(feature).toLowerCase().includes(query))
  );
}

countrySearch.addEventListener("change", () => {
  const feature = findCountryBySearch(countrySearch.value);
  if (feature) {
    selectCountry(feature, { zoom: true });
  }
});

countrySearch.addEventListener("keydown", (event) => {
  if (event.key !== "Enter") {
    return;
  }

  const feature = findCountryBySearch(countrySearch.value);
  if (feature) {
    selectCountry(feature, { zoom: true });
  }
});

regionFilter.addEventListener("change", () => {
  state.region = regionFilter.value;
  reflectMapState();
  updateRanking();
});

document.querySelector("#zoomIn").addEventListener("click", () => {
  svg.transition().duration(260).call(state.zoom.scaleBy, 1.35);
});

document.querySelector("#zoomOut").addEventListener("click", () => {
  svg.transition().duration(260).call(state.zoom.scaleBy, 0.75);
});

document.querySelector("#resetMap").addEventListener("click", () => {
  state.selectedIso3 = null;
  countrySearch.value = "";
  countrySummary.innerHTML = `
    <p class="eyebrow">Selected country</p>
    <h2>Choose a country</h2>
    <p>Hover, click, or search to inspect the latest available population value.</p>
  `;
  populationMetric.textContent = unknown;
  yearMetric.textContent = unknown;
  censusMetric.textContent = unknown;
  regionMetric.textContent = unknown;
  reflectMapState();
  svg.transition().duration(500).call(state.zoom.transform, d3.zoomIdentity);
});

window.addEventListener(
  "resize",
  debounce(() => drawMap(), 160),
);

function debounce(callback, wait) {
  let timeoutId;
  return (...args) => {
    window.clearTimeout(timeoutId);
    timeoutId = window.setTimeout(() => callback(...args), wait);
  };
}

loadData().catch((error) => {
  console.error(error);
  sourceChip.textContent = "Could not load map data. Check your internet connection and refresh.";
  countrySummary.innerHTML = `
    <p class="eyebrow">Load error</p>
    <h2>Map data unavailable</h2>
    <p>The app needs access to the World Bank and map data CDNs for its first load.</p>
  `;
});
