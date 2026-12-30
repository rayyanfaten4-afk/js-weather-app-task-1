const HISTORY_KEY = "faten_weather_history_v1";
const LAST_CITY_KEY = "faten_weather_last_city_v1";
const MAX_HISTORY = 6;

const searchForm = document.getElementById("searchForm");
const cityInput = document.getElementById("cityInput");
const historyList = document.getElementById("historyList");
const clearHistoryBtn = document.getElementById("clearHistoryBtn");
const statusMsg = document.getElementById("statusMsg");
const weatherCard = document.getElementById("weatherCard");

const cityNameEl = document.getElementById("cityName");
const weatherDescEl = document.getElementById("weatherDesc");
const temperatureEl = document.getElementById("temperature");
const humidityEl = document.getElementById("humidity");
const windSpeedEl = document.getElementById("windSpeed");
const feelsLikeEl = document.getElementById("feelsLike");

const WEATHER_CODES = {
  0: "سماء صافية",
  1: "غالبًا صافية",
  2: "غائم جزئيًا",
  3: "غائم كليًا",
  45: "ضباب",
  48: "ضباب متجمد",
  51: "رذاذ خفيف",
  61: "أمطار خفيفة",
  63: "أمطار متوسطة",
  65: "أمطار غزيرة",
  71: "تساقط ثلوج خفيف",
  80: "زخات مطرية",
  95: "عاصفة رعدية",
};

function setStatus(message, isError = false) {
  statusMsg.textContent = message;
  statusMsg.classList.toggle("error", isError);
}

function loadHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveHistory(list) {
  localStorage.setItem(HISTORY_KEY, JSON.stringify(list));
}

function renderHistory() {
  const history = loadHistory();
  historyList.innerHTML = "";

  if (history.length === 0) {
    const empty = document.createElement("span");
    empty.style.color = "#94a3b8";
    empty.style.fontSize = "0.86rem";
    empty.textContent = "لا توجد عمليات بحث سابقة.";
    historyList.appendChild(empty);
    return;
  }

  history.forEach((city) => {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "history-chip";
    chip.textContent = city;
    chip.addEventListener("click", () => {
      cityInput.value = city;
      fetchWeatherForCity(city);
    });
    historyList.appendChild(chip);
  });
}

function addCityToHistory(cityLabel) {
  const current = loadHistory().filter(
    (item) => item.toLowerCase() !== cityLabel.toLowerCase()
  );
  current.unshift(cityLabel);
  saveHistory(current.slice(0, MAX_HISTORY));
  localStorage.setItem(LAST_CITY_KEY, cityLabel);
  renderHistory();
}

async function fetchWeatherForCity(query) {
  const trimmed = query.trim();
  if (!trimmed) return;

  setStatus("جاري البحث عن بيانات الطقس...");

  try {
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
      trimmed
    )}&count=1&language=ar&format=json`;
    const geoRes = await fetch(geoUrl);
    if (!geoRes.ok) throw new Error("تعذر الوصول إلى خدمة تحديد المدن.");

    const geoData = await geoRes.json();
    if (!geoData.results || geoData.results.length === 0) {
      weatherCard.classList.add("hidden");
      setStatus("لم يتم العثور على المدينة المطلوبة. جرّب اسمًا آخر مثل Gaza أو London.", true);
      return;
    }

    const place = geoData.results[0];
    const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&timezone=auto`;
    const weatherRes = await fetch(weatherUrl);
    if (!weatherRes.ok) throw new Error("تعذر جلب حالة الطقس الحالية.");

    const weatherData = await weatherRes.json();
    const current = weatherData.current;

    const displayCity = place.country ? `${place.name}، ${place.country}` : place.name;
    cityNameEl.textContent = displayCity;
    weatherDescEl.textContent = WEATHER_CODES[current.weather_code] || "حالة طقس متنوعة";
    temperatureEl.textContent = `${Math.round(current.temperature_2m)}°C`;
    humidityEl.textContent = `${current.relative_humidity_2m}%`;
    windSpeedEl.textContent = `${Math.round(current.wind_speed_10m)} كم/س`;
    feelsLikeEl.textContent = `${Math.round(current.apparent_temperature)}°C`;

    weatherCard.classList.remove("hidden");
    setStatus("");
    addCityToHistory(place.name);
  } catch (error) {
    weatherCard.classList.add("hidden");
    setStatus(error.message || "حدث خطأ أثناء تحميل بيانات الطقس.", true);
  }
}

searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  fetchWeatherForCity(cityInput.value);
});

clearHistoryBtn.addEventListener("click", () => {
  localStorage.removeItem(HISTORY_KEY);
  localStorage.removeItem(LAST_CITY_KEY);
  renderHistory();
  setStatus("تم مسح سجل البحث.");
});

renderHistory();

const lastCity = localStorage.getItem(LAST_CITY_KEY);
if (lastCity) {
  cityInput.value = lastCity;
  fetchWeatherForCity(lastCity);
}
