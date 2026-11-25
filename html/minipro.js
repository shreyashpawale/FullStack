
const searchBtn = document.querySelector("button");
const cityInput = document.querySelector("input");

const API_KEY = "YOUR_API_KEY";

// Search button click
searchBtn.addEventListener("click", () => {
    const city = cityInput.value.trim();

    if (city === "") {
        alert("Please enter a city name!");
        return;
    }

    getWeather(city);
});

// Get weather information
async function getWeather(city) {
    try {
        const url = `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${API_KEY}&units=metric`;

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("City not found!");
        }

        const data = await response.json();

        // Update city name
        document.querySelector(".weather h2").innerText =
            data.name + ", " + data.sys.country;

        // Update temperature
        document.querySelector(".weather h1").innerText =
            Math.round(data.main.temp) + "°C";

        // Update weather condition
        document.querySelector(".weather h3").innerText =
            data.weather[0].description;

        // Update weather icon
        const condition = data.weather[0].main;

        const icons = {
            Clear: "☀️",
            Clouds: "☁️",
            Rain: "🌧️",
            Drizzle: "🌦️",
            Thunderstorm: "⛈️",
            Snow: "❄️",
            Mist: "🌫️",
            Haze: "🌫️"
        };

        document.querySelector(".icon").innerText =
            icons[condition] || "🌤️";

        // Update weather details
        const cards = document.querySelectorAll(".card p");

        cards[0].innerText = data.main.humidity + "%";
        cards[1].innerText = data.wind.speed + " km/h";
        cards[2].innerText =
            Math.round(data.main.feels_like) + "°C";

    } catch (error) {
        alert(error.message);
    }
}

// Press Enter to search
cityInput.addEventListener("keypress", (event) => {
    if (event.key === "Enter") {
        searchBtn.click();
    }
});

// Load default city
getWeather("Pune");
