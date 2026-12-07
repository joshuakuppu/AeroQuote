let flights = document.getElementById("flights");
let quoteText = document.getElementById("quote-text");
let flightFields = flights.querySelector(".segment").cloneNode(true);
let counts = { adults: 1, children: 0, infants: 0};

function airportCode(label) {
    let match = label.match(/\(([A-Z]{3})\)/);
    if (match) {
        return match[1];
    }
    return label.trim().toUpperCase();
}

function cityName(label) {
    let index = label.indexOf(" (");
    if (index === -1) {
        return label.trim();
    }
    return label.slice(0, index).trim();
}

function timeZone(label) {
    let code = airportCode(label);
    let airport = AIRPORTS.find(function(a) {
        return a[0] === code;
    });
    if (!airport) {
        return null;
    }
    return airport[4];
}

function clockMinutes(time) {
    let parts = time.split(":");
    let hours = Number(parts[0]);
    let minutes = Number(parts[1]);
    return hours * 60 + minutes;
}

function flightLength(flight) {
    if (!flight.depart || !flight.arrive) {
        return null;
    }
    let minutes = clockMinutes(flight.arrive) - clockMinutes(flight.depart);
    let fromZone = timeZone(flight.from);
    let toZone = timeZone(flight.to);
    if (fromZone !== null && toZone !== null) {
        minutes = minutes + (fromZone - toZone) * 60;
    }
    let extraDays = 0;
    while (minutes <= 0) {
        minutes = minutes + 1440;
        extraDays = extraDays + 1;
    }
    minutes = Math.round(minutes);

    let hours = Math.floor(minutes / 60);
    let mins = minutes % 60;
    return {
        text: hours + "h " + mins + "m",
        minutes: minutes,
        extraDays: extraDays
    };
}

function durationWords(totalMinutes) {
    let hours = Math.floor(totalMinutes / 60);
    let minutes = totalMinutes % 60;
    let minutesText = String(minutes);
    if (minutes < 10) {
        minutesText = "0" + minutes;
    }
    return hours + " Hrs " + minutesText + " Mins";
}

function typedDuration(text) {
    let lower = text.toLowerCase();
    let hIndex = lower.indexOf("h");
    let mIndex = lower.indexOf("m");
    let total = 0;
    let found = false;

    if (hIndex !== -1) {
        let hours = PareseInt(lower.slice(0, hIndex));
        if (!isNaN(hours)) {
            total = total + hours * 60;
            found = true;
        }
    }

    if (mIndex !== -1) {
        let minutes = parseInt(lower.slice(hIndex + 1, mIndex));
        if (!isNaN(minutes)) {
            total = total + minutes;
            found = true;
        }
    }

    if (!found) {
        return text;
    }
    return durationWords(total);
}