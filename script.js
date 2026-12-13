let flights = document.getElementById("flights");
let quoteText = document.getElementById("quote-text");
let flightFields = flights.querySelector(".segment").cloneNode(true);
let counts = { adults: 1, children: 0, infants: 0 };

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
    let airport = AIRPORTS.find(function (a) {
        return a[0] === code;
    });
    if (!airport) {
        return null;
    }
    return airport[4];
}

function clockMinutes(time) {
    let parts = time.split(":");
    if (parts.length !== 2 || parts[0] === "" || parts[1] === "") {
        return null;
    }
    let hours = Number(parts[0]);
    let minutes = Number(parts[1]);
    if (isNaN(hours) || isNaN(minutes) || hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
        return null;
    }
    return hours * 60 + minutes;
}

function flightLength(flight) {
    if (!flight.depart || !flight.arrive) {
        return null;
    }
    let start = clockMinutes(flight.depart);
    let end = clockMinutes(flight.arrive);
    if (start === null || end === null) {
        return null;
    }
    let minutes = end - start;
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
        let hours = parseInt(lower.slice(0, hIndex));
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

function addDays(date, days) {
    let day = new Date(date + "T00:00:00");
    day.setDate(day.getDate() + days);
    return dateValue(day);
}

function dateText(date) {
    if (!date) {
        return "";
    }
    return displayDate(date);
}

function layover(last, next) {
    let city = cityName(last.to);
    if (!last.date || clockMinutes(last.arrive) === null || !next.date || clockMinutes(next.depart) === null) {
        let message = "Layover";
        if (city) {
            message = message + ": " + city;
        }
        return { text: "Layover", isShort: false, message: message };
    }

    let landing = new Date(last.arrivalDate + "T" + last.arrive);
    let takeoff = new Date(next.date + "T" + next.depart);
    let gap = Math.round((takeoff - landing) / 60000);
    let positiveGap = Math.abs(gap);

    let hours = Math.floor(positiveGap / 60);
    let time = positiveGap % 60 + "m";
    if (hours > 0) {
        time = hours + "h " + time;
    }
    if (gap < 0) {
        time = "-" + time;
    }

    let text = "Layover";
    let message = "Layover: ";
    if (city) {
        text = text + " in " + city;
        message = message + city + ", ";
    }
    if (gap < 0) {
        message = message + "-";
    }
    message = message + durationWords(positiveGap);

    let isShort = false;
    if (gap < 45) {
        isShort = true;
    }
    return { text: text + " · " + time, isShort: isShort, message: message };
}

let hasEdited = false;
function markMissing(field, missing) {
    if (missing && hasEdited) {
        field.classList.add("missing");
    } else {
        field.classList.remove("missing");
    }
}

function readFlight(card) {
    let flight = {};
    flight.from = card.querySelector(".from").value.trim();
    flight.to = card.querySelector(".to").value.trim();
    flight.flight = card.querySelector(".flight").value.trim();
    flight.airline = card.querySelector(".airline").value.trim();
    flight.date = card.querySelector(".date").value.trim();
    flight.depart = card.querySelector(".depart").value.trim();
    flight.arrive = card.querySelector(".arrive").value.trim();

    let length = flightLength(flight);
    let box = card.querySelector(".flight-time");
    flight.duration = "";
    flight.nextDay = false;
    if (length) {
        flight.duration = length.text;
        if (length.extraDays > 0) {
            flight.nextDay = true;
        }
    }

    if (box.dataset.manual && box.value.trim()) {
        flight.duration = box.value.trim();
        flight.durationText = typedDuration(flight.duration);
    } else {
        let timeInBox = flight.duration;
        if (flight.nextDay) {
            let days = length.extraDays;
            if (days === 1) {
                timeInBox = timeInBox + " (+1 day)";
            } else {
                timeInBox = timeInBox + " (+" + days + " days)";
            }
        }
        if (box.value.trim() !== timeInBox) {
            box.value = timeInBox;
        }
        flight.durationText = "Not available";
        if (length) {
            flight.durationText = durationWords(length.minutes);
        }
    }

    flight.arrivalDate = "";
    if (flight.date) {
        let extraDays = 0;
        if (length) {
            extraDays = length.extraDays;
        }
        flight.arrivalDate = addDays(flight.date, extraDays);
    }

    markMissing(card.querySelector(".from"), !flight.from);
    markMissing(card.querySelector(".to"), !flight.to);
    markMissing(card.querySelector(".date-btn"), !flight.date);
    let departInput = card.querySelector(".depart");
    let arriveInput = card.querySelector(".arrive");
    markMissing(departInput, clockMinutes(flight.depart) === null);
    markMissing(arriveInput, clockMinutes(flight.arrive) === null);

    return flight;
}

function readJourneys(trip) {
    let journeys = [];
    let legs = flights.querySelectorAll(".leg");

    for (let i = 0; i < legs.length; i++) {
        let leg = legs[i];
        let kind = leg.dataset.kind;
        let hide = false;
        if (kind === "return" && trip === "one-way") {
            hide = true;
        }
        if (kind === "extra" && trip !== "multi-city") {
            hide = true;
        }
        leg.hidden = hide;
        if (hide) {
            continue;
        }

        let title = "Return";
        let heading = "Return Journey";
        if (kind === "outbound") {
            title = "Onward";
            heading = "Onward Journey";
        }
        if (trip === "multi-city") {
            title = "Flight " + (journeys.length + 1);
            heading = title;
        }
        leg.querySelector(".leg-name").textContent = title;
        let oldChips = leg.querySelectorAll(".layover-chip");
        for (let j = 0; j < oldChips.length; j++) {
            oldChips[j].remove();
        }

        let segments = [];
        let stops = [];
        let cards = leg.querySelectorAll(".segment");
        for (let j = 0; j < cards.length; j++) {
            let card = cards[j];
            let flight = readFlight(card);
            if (segments.length > 0) {
                let lastFlight = segments[segments.length - 1];
                let wait = layover(lastFlight, flight);
                let chip = document.createElement("p");
                chip.className = "layover-chip";
                if (wait.isShort) {
                    chip.classList.add("short");
                }
                chip.textContent = wait.text;
                card.before(chip);
                stops.push(wait.message);
            }
            segments.push(flight);
        }

        let addButton = leg.querySelector(".add-segment");
        if (segments.length >= 3) {
            addButton.hidden = true;
        } else {
            addButton.hidden = false;
        }

        journeys.push({ heading: heading, segments: segments, stops: stops });
    }

    let addFlight = document.getElementById("add-flight");
    if (trip === "multi-city") {
        addFlight.hidden = false;
    } else {
        addFlight.hidden = true;
    }
    return journeys;
}

function quoteTitle(trip, journeys) {
    let firstJourney = journeys[0];
    let firstFlight = firstJourney.segments[0];
    let lastFlight = firstJourney.segments[firstJourney.segments.length - 1];

    if (trip === "multi-city") {
        let firstCity = cityName(firstFlight.from);
        if (firstCity === "") {
            firstCity = "From";
        }
        let cities = [firstCity];
        for (let i = 0; i < journeys.length; i++) {
            let segments = journeys[i].segments;
            let city = cityName(segments[segments.length - 1].to);
            let lastCity = cities[cities.length - 1];
            if (city !== "" && city !== lastCity) {
                cities.push(city);
            }
        }
        return "Flight Quotation: " + cities.join(" to ") + " (Multi-City)";
    }

    let title = "Flight Quotation: " + firstFlight.from + " to " + lastFlight.to;
    if (trip === "round-trip") {
        title = title + " (Round Trip)";
    }
    return title;
}

function emphasis(text, whatsapp) {
    if (whatsapp) {
        return "*" + text + "*";
    }
    return text;
}

function journeyText(journey, whatsapp) {
    let text = emphasis(journey.heading, whatsapp);

    for (let i = 0; i < journey.segments.length; i++) {
        let part = journey.segments[i];
        if (i > 0) {
            text = text + "\n" + journey.stops[i - 1];
        }

        let flightName = part.airline;
        if (flightName && part.flight) {
            flightName = flightName + " " + part.flight;
        }
        if (!flightName) {
            flightName = part.flight;
        }
        if (flightName) {
            text = text + "\nFlight: " + flightName;
        }
        text = text + "\nFrom: " + part.from + " | " + dateText(part.date) + ", " + part.depart;
        text = text + "\nTo: " + part.to + " | " + dateText(part.arrivalDate) + ", " + part.arrive;
        text = text + "\nDuration: " + part.durationText;
    }
    return text;
}

function passengerLabel(count, one, many) {
    if (count === 1) {
        return "1 " + one;
    }
    return count + " " + many;
}

function passengers() {
    let labels = [];
    labels.push(passengerLabel(counts.adults, "Adult", "Adults"));
    if (counts.children > 0) {
        labels.push(passengerLabel(counts.children, "Child", "Children"));
    }
    if (counts.infants > 0) {
        labels.push(passengerLabel(counts.infants, "Infant", "Infants"));
    }
    return labels.join(", ");
}

function money(value) {
    return Math.round(value).toLocaleString("en-US");
}

function price(id) {
    let amount = document.getElementById(id).valueAsNumber;
    if (isNaN(amount) || amount < 0) {
        return 0;
    }
    return amount;
}

function fareText(currency, whatsapp) {
    let adultPrice = price("adult-price");
    let childPrice = price("child-price");
    let infantPrice = price("infant-price");
    let fee = price("service-fee");
    let hideFee = document.getElementById("hide-fee").checked;

    let adultTotal = adultPrice * counts.adults;
    let childTotal = childPrice * counts.children;
    let infantTotal = infantPrice * counts.infants;
    let total = adultTotal + childTotal + infantTotal + fee;

    let text = "";
    if (document.getElementById("show-breakdown").checked) {
        let shownAdultPrice = adultPrice;
        let shownAdultTotal = adultTotal;
        let feeSplitsEvenly = fee % counts.adults === 0;
        if (hideFee) {
            shownAdultTotal = shownAdultTotal + fee;
            if (feeSplitsEvenly) {
                shownAdultPrice = shownAdultPrice + fee / counts.adults;
            }
        }

        let totalPeople = counts.adults + counts.children + counts.infants;
        if (totalPeople === 1) {
            text = text + "\nFare: " + currency + " " + money(shownAdultTotal);
        } else if (hideFee && !feeSplitsEvenly) {
            text = text + "\nAdult Fare (" + counts.adults + "): " + currency + " " + money(shownAdultTotal);
        } else {
            text = text + "\nAdult Fare (" + counts.adults + " x " + currency + " " + money(shownAdultPrice) + "): " + currency + " " + money(shownAdultTotal);
        }

        if (counts.children > 0) {
            text = text + "\nChild Fare (" + counts.children + " x " + currency + " " + money(childPrice) + "): " + currency + " " + money(childTotal);
        }

        if (counts.infants > 0) {
            if (infantTotal === 0) {
                text = text + "\nInfant Fare (" + counts.infants + "): Free";
            } else {
                text = text + "\nInfant Fare (" + counts.infants + " x " + currency + " " + money(infantPrice) + "): " + currency + " " + money(infantTotal);
            }
        }

        if (!hideFee) {
            text = text + "\nService Fee: " + currency + " " + money(fee);
        }
    }
    text = text + "\n" + emphasis("Total Fare: " + currency + " " + money(total), whatsapp);
    return text;
}

function bagText() {
    let checked = document.getElementById("checked-bag");
    let cabin = document.getElementById("cabin-bag");
    let bags = [];
    if (checked.value !== "" && checked.valueAsNumber >= 0) {
        bags.push(checked.value + " kg check-in");
    }
    if (cabin.value !== "" && cabin.valueAsNumber >= 0) {
        bags.push(cabin.value + " kg cabin");
    }
    if (bags.length === 0) {
        return "";
    }
    return "\nBaggage: " + bags.join(", ");
}

function quoteMessage(trip, journeys, currency, people) {
    let format = document.querySelector("[name=fmt]:checked").value;
    let whatsapp = false;
    if (format === "whatsapp") {
        whatsapp = true;
    }

    let title = quoteTitle(trip, journeys);
    let message = "Subject: " + title;
    if (whatsapp) {
        message = emphasis(title, true);
    }

    for (let i = 0; i < journeys.length; i++) {
        message = message + "\n\n" + journeyText(journeys[i], whatsapp);
    }

    message = message + "\n\nCabin: " + document.getElementById("cabin").value;
    message = message + "\nPassengers: " + people;
    if (document.getElementById("show-bags").checked) {
        message = message + bagText();
    }
    message = message + fareText(currency, whatsapp);

    let validFor = document.getElementById("validity").value;
    message = message + "\n\nFare valid for " + validFor + " and subject to availability at the time of booking.";
    return message;
}

function updateQuote() {
    let trip = document.querySelector("[name=trip]:checked").value;
    let journeys = readJourneys(trip);
    let people = passengers();
    let currency = document.getElementById("currency").value;
    if (currency === "") {
        currency = "USD";
    }

    document.getElementById("pax-btn").textContent = people;
    document.getElementById("child-price-field").hidden = counts.children === 0;
    document.getElementById("infant-price-field").hidden = counts.infants === 0;

    let currencyLabels = document.querySelectorAll(".currency-name");
    for (let i = 0; i < currencyLabels.length; i++) {
        currencyLabels[i].textContent = currency;
    }

    let message = quoteMessage(trip, journeys, currency, people);
    document.getElementById("quote-text").textContent = message;
    document.getElementById("share").href = "https://wa.me/?text=" + encodeURIComponent(message);

    let adultPrice = document.getElementById("adult-price");
    let missingPrice = adultPrice.value === "" || adultPrice.valueAsNumber < 0;
    markMissing(adultPrice, missingPrice);
    let missingFlight = flights.querySelector(".leg:not([hidden]) .missing");
    if (missingFlight || missingPrice) {
        document.getElementById("form-hint").hidden = false;
    } else {
        document.getElementById("form-hint").hidden = true;
    }
}

function addFlightFields(container, values, connection) {
    let card = flightFields.cloneNode(true);
    if (connection) {
        let tools = document.getElementById("connection-tools");
        card.prepend(tools.content.firstElementChild.cloneNode(true));
    }

    let inputs = card.querySelectorAll("input");
    for (let i = 0; i < inputs.length; i++) {
        let field = inputs[i];
        let value = values[field.className];
        if (!value) {
            value = "";
        }
        field.defaultValue = value;
        field.value = value;
    }

    container.appendChild(card);
    setupFlightFields(card);
}

function addConnection(leg) {
    let cards = leg.querySelectorAll(".segment");
    if (cards.length >= 3) {
        return;
    }
    let last = cards[cards.length - 1];
    let values = {
        from: last.querySelector(".to").value,
        date: last.querySelector(".date").value,
    };
    addFlightFields(leg.querySelector(".segments"), values, true);
}

function addJourney() {
    let template = document.getElementById("leg-template");
    let leg = template.content.firstElementChild.cloneNode(true);
    document.getElementById("add-flight").before(leg);
    addFlightFields(leg.querySelector(".segments"), {}, false);
    setupPixelButtons(leg);
}

function updateCounters() {
    let groups = document.querySelectorAll(".stepper");
    for (let i = 0; i < groups.length; i++) {
        let group = groups[i];
        let kind = group.dataset.pax;
        let count = counts[kind];

        let minimum = 0;
        let maximum = 8;
        if (kind === "adults") {
            minimum = 1;
            maximum = 9;
        }
        if (kind === "infants") {
            maximum = counts.adults;
        }

        let minusButton = group.querySelector("[data-dir='-1']");
        let plusButton = group.querySelector("[data-dir='1']");
        if (count <= minimum) {
            minusButton.disabled = true;
        } else {
            minusButton.disabled = false;
        }
        if (count >= maximum) {
            plusButton.disabled = true;
        } else {
            plusButton.disabled = false;
        }

        let counter = document.getElementById("count-" + kind);
        if (Number(counter.dataset.count) === count) {
            continue;
        }
        let template = document.getElementById("counter-digits");
        let slot = template.content.firstElementChild.cloneNode(true);
        slot.querySelector(".digit-old").textContent = counter.dataset.count;
        slot.querySelector(".digit").textContent = count;
        counter.replaceChildren(slot);
        counter.dataset.count = count;
        counter.setAttribute("aria-label", count);
        counter.classList.add("is-animating");
    }
}

function copyWorked(button) {
    button.classList.add("done");
    button.title = "Copied!";
    button.setAttribute("aria-label", "Copied");
}

function copyFailed(button) {
    button.title = "Copy failed";
    button.setAttribute("aria-label", "Copy failed");
    let caption = button.querySelector(".copy-idle");
    if (caption) {
        caption.textContent = "Copy failed";
    }
}

function resetCopy(button, title, label) {
    button.classList.remove("done");
    button.title = title;
    button.setAttribute("aria-label", label);
    let caption = button.querySelector(".copy-idle");
    if (caption) {
        caption.textContent = "Copy message";
    }
}

function copyQuote(button) {
    if (button.classList.contains("done")) {
        return;
    }
    let title = button.title;
    let label = button.getAttribute("aria-label");
    let text = quoteText.textContent;

    if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(function () {
            copyWorked(button);
        }, function () {
            copyFailed(button);
        });
    } else {
        let box = document.createElement("textarea");
        box.value = text;
        box.style.position = "fixed";
        box.style.left = "-9999px";
        document.body.appendChild(box);
        box.select();
        let worked = document.execCommand("copy");
        box.remove();
        if (worked) {
            copyWorked(button);
        } else {
            copyFailed(button);
        }
    }

    setTimeout(function () {
        resetCopy(button, title, label);
    }, 1500);
}

flights.addEventListener("click", function (event) {
    let button = event.target.closest("button");
    if (!button) {
        return;
    }

    let changed = true;
    if (button.id === "add-flight") {
        addJourney();
    } else if (button.matches(".add-segment")) {
        addConnection(button.closest(".leg"));
    } else if (button.matches(".remove-segment")) {
        button.closest(".segment").remove();
    } else if (button.matches(".remove-leg")) {
        button.closest(".leg").remove();
    } else {
        changed = false;
    }

    if (changed) {
        updateQuote();
    }
});

document.getElementById("pax-pop").addEventListener("click", function (event) {
    let button = event.target.closest("button[data-dir]");
    if (!button || button.disabled) {
        return;
    }
    let kind = button.closest(".stepper").dataset.pax;
    counts[kind] = counts[kind] + Number(button.dataset.dir);
    if (counts.infants > counts.adults) {
        counts.infants = counts.adults;
    }
    updateCounters();
    updateQuote();
});

let desk = document.querySelector(".desk");

desk.addEventListener("input", function (event) {
    let input = event.target;

    if (input.id === "currency") {
        let letters = "";
        let typed = input.value.toUpperCase();
        for (let i = 0; i < typed.length; i++) {
            let letter = typed[i];
            if (letter >= "A" && letter <= "Z" && letters.length < 3) {
                letters = letters + letter;
            }
        }
        input.value = letters;
    }

    if (input.matches(".depart, .arrive")) {
        let digits = "";
        for (let i = 0; i < input.value.length; i++) {
            let ch = input.value[i];
            if (ch >= "0" && ch <= "9" && digits.length < 4) {
                digits = digits + ch;
            }
        }
        if (digits.length > 2) {
            input.value = digits.slice(0, 2) + ":" + digits.slice(2);
        } else {
            input.value = digits;
        }
    }

    if (input.matches(".flight-time")) {
        if (input.value.trim() !== "") {
            input.dataset.manual = "yes";
        } else {
            input.dataset.manual = "";
        }
    }

    hasEdited = true;
updateQuote();
});

desk.addEventListener("change", function () {
    hasEdited = true;
    updateQuote();
});

document.getElementById("currency").addEventListener("blur", function () {
    let input = document.getElementById("currency");
    if (input.value === "") {
        input.value = "USD";
    }
    updateQuote();
});

let copyButtons = document.querySelectorAll("#copy-icon, #copy-message");
for (let i = 0; i < copyButtons.length; i++) {
    let button = copyButtons[i];
    button.addEventListener("click", function () {
        copyQuote(button);
    });
}

let startCards = flights.querySelectorAll(".segment");
for (let i = 0; i < startCards.length; i++) {
    setupFlightFields(startCards[i]);
}
updateCounters();
updateQuote();
