let months = ["January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"];
let weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function twoDigits(number) {
    if (number < 10) {
        return "0" + number;
    }
    return String(number);
}

function dateValue(date) {
    return date.getFullYear() + "-" + twoDigits(date.getMonth() + 1) + "-" + twoDigits(date.getDate());
}
function localDate(value) {
    return new Date(value + "T00:00:00");
}

function displayDate(value) {
    let date = localDate(value);
    let monthName = months[date.getMonth()].slice(0, 3);
    return weekdays[date.getDay()] + " " + twoDigits(date.getDate()) + " " + monthName + " " + date.getFullYear();
}

function element(tag, className, text) {
    let item = document.createElement(tag);
    item.className = className;
    if (text !== undefined) {
        item.textContent = text;
    }
    return item;
}

function makeButton(className, text) {
    let button = element("button", className, text);
    button.type = "button";
    return button;
}

let currentMenu = null;

function closeMenu() {
    if (!currentMenu) {
        return;
    }
    let menu = currentMenu;
    currentMenu = null;
    menu.box.hidden = true;
    menu.button.setAttribute("aria-expanded", "false");
    menu.parent.classList.remove("open");
    if (menu.box.parentNode === document.body) {
        menu.box.remove();
    }
}

function openMenu(parent, button, box, place) {
    closeMenu();
    currentMenu = { parent: parent, button: button, box: box, place: place };
    box.hidden = false;
    parent.classList.add("open");
    button.setAttribute("aria-expanded", "true");
    if (place) {
        place();
    }
}

function toggleMenu(parent, button, box) {
    if (currentMenu && currentMenu.button === button) {
        closeMenu();
        return false;
    }
    openMenu(parent, button, box);
    return true;
}

document.addEventListener("mousedown", function (event) {
    if (!currentMenu) {
        return;
    }
    if (!currentMenu.parent.contains(event.target) && !currentMenu.box.contains(event.target)) {
        closeMenu();
    }
});

document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
        closeMenu();
    }
});

function placeOpenMenu() {
    if (currentMenu && currentMenu.place) {
        currentMenu.place();
    }
}

window.addEventListener("resize", placeOpenMenu);
window.addEventListener("scroll", placeOpenMenu, true);

function airportMatches(text) {
    let codes = [];
    let cities = [];
    let others = [];
    for (let i = 0; i < AIRPORTS.length; i++) {
        let airport = AIRPORTS[i];
        let code = airport[0].toLowerCase();
        let city = airport[1].toLowerCase();
        let country = airport[2].toLowerCase();
        let name = airport[3].toLowerCase();
        if (code.indexOf(text) === 0) {
            codes.push(airport);
        } else if (city.indexOf(text) === 0) {
            cities.push(airport);
        } else if (city.indexOf(text) !== -1 || name.indexOf(text) !== -1 || country.indexOf(text) === 0) {
            others.push(airport);
        }
        if (codes.length === 8) {
            break;
        }
    }
    let matches = codes.concat(cities, others);
    return matches.slice(0, 8);
}

function airlineMatches(text) {
    let codes = [];
    let names = [];
    for (let i = 0; i < airlines.length; i++) {
        let airline = airlines[i];
        let row = [airline.code, airline.name];
        if (airline.code.toLowerCase().indexOf(text) === 0) {
            codes.push(row);
        } else if (airline.name.toLowerCase().indexOf(text) !== -1) {
            names.push(row);
        }
    }
    let matches = codes.concat(names);
    return matches.slice(0, 8);
}

function setupSearch(input, airportSearch) {
    let list = element("div", "ac-list");
    list.setAttribute("role", "listbox");
    input.autocomplete = "off";
    input.setAttribute("role", "combobox");
    input.setAttribute("aria-expanded", "false");
    input.setAttribute("aria-autocomplete", "list");
    let matches = [];
    let active = -1;

    function placeList() {
        let field = input.getBoundingClientRect();
        let width = Math.max(field.width, 260);
        let left = Math.max(8, Math.min(field.left, window.innerWidth - 8 - width));
        list.style.minWidth = width + "px";
        list.style.left = left + "px";
        let top = field.bottom + 6;
        let above = field.top - 6 - list.offsetHeight;
        if (top + list.offsetHeight > window.innerHeight - 8 && above > 8) {
            top = above;
        }
        list.style.top = top + "px";
    }

    function search() {
        closeMenu();
        let query = input.value.trim().toLowerCase();
        if (airportSearch) {
            matches = airportMatches(query);
        } else {
            matches = airlineMatches(query);
        }
        active = -1;
        if (matches.length === 0) {
            return;
        }
        list.replaceChildren();
        for (let i = 0; i < matches.length; i++) {
            let row = matches[i];
            let option = element("div", "ac-item");
            option.setAttribute("role", "option");
            option.dataset.index = i;
            let label = element("span", "ac-text");
            let name = row[1];
            if (airportSearch) {
                name += ", " + row[2];
            }
            label.appendChild(element("span", "ac-city", name));
            if (airportSearch) {
                label.appendChild(element("span", "ac-name", row[3]));
            }
            option.appendChild(element("span", "ac-code", row[0]));
            option.appendChild(label);
            list.appendChild(option);
        }
        document.body.appendChild(list);
        openMenu(input, input, list, placeList);
    }

    function choose(index) {
        let row = matches[index];
        if (airportSearch) {
            input.value = row[1] + " (" + row[0] + ")";
        } else {
            input.value = row[1];
            let number = input.closest(".segment").querySelector(".flight");
            if (!number.value.trim()) {
                number.value = row[0] + " ";
            }
        }
        closeMenu();
        input.dispatchEvent(new Event("change", { bubbles: true }));
    }

    input.addEventListener("focus", search);
    input.addEventListener("input", search);

    list.addEventListener("mousedown", function (event) {
        let option = event.target.closest(".ac-item");
        if (!option) {
            return;
        }
        event.preventDefault();
        choose(Number(option.dataset.index));
    });

    input.addEventListener("blur", function () {
        if (currentMenu && currentMenu.button === input) {
            closeMenu();
        }
    });

    input.addEventListener("keydown", function (event) {
        if (!currentMenu || currentMenu.box !== list) {
            return;
        }

        if (event.key === "Enter" && active >= 0) {
            event.preventDefault();
            choose(active);
            return;
        }
        let step = 0;
        if (event.key === "ArrowDown") {
            step = 1;
        } else if (event.key === "ArrowUp") {
            step = -1;
        } else {
            return;
        }
        event.preventDefault();
        active = (active + step + matches.length) % matches.length;
        for (let i = 0; i < list.children.length; i++) {
            if (i === active) {
                list.children[i].classList.add("active");
            } else {
                list.children[i].classList.remove("active");
            }
        }
    });
}
    