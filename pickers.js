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

function earliestDay(input) {
    let today = dateValue(new Date());
    if (input.closest(".leg").dataset.kind === "return") {
        let dates = document.querySelectorAll('[data-kind="outbound"] .date');
        let last = dates[dates.length - 1].value;
        if (last > today) {
            return last;
        }
    }
    return today;
}

function writeDay(input, value) {
    let button = input.parentElement.querySelector(".date-btn");
    input.value = value;
    if (value) {
        button.textContent = displayDate(value);
        button.classList.remove("placeholder");
    } else {
        button.textContent = "Select a date";
        button.classList.add("placeholder");
    }
}

function setupCalendar(input) {
    let field = input.parentElement;
    let button = field.querySelector(".date-btn");
    writeDay(input, input.value);
    let box = document.getElementById("calendar-template").content.firstElementChild.cloneNode(true);
    let grid = box.querySelector(".cal-grid");
    let month;
    let focusDay;

    function place() {
        let rect = button.getBoundingClientRect();
        if (window.innerWidth <= 560) {
            box.style.left = "12px";
            box.style.right = "12px";
            box.style.width = "auto";
        } else {
            let left = rect.left;
            if (left + 292 > window.innerWidth - 8) {
                left = rect.right - 292;
            }
            box.style.left = Math.max(8, Math.min(window.innerWidth - 300, left)) + "px";
            box.style.right = "auto";
            box.style.width = "292px";
        }
        let height = box.offsetHeight;
        let top = rect.bottom + 6;
        if (top + height > window.innerHeight - 8) {
            top = rect.top - 6 - height;
            if (top < 8) {
                top = Math.max(8, window.innerHeight - 8 - height);
            }
        }
        box.style.top = top + "px";
    }

    function drawMonth() {
        let year = month.getFullYear();
        let number = month.getMonth();
        box.querySelector("strong").textContent = months[number] + " " + year;
        grid.replaceChildren();
        let blanks = (new Date(year, number, 1).getDay() + 6) % 7;
        for (let i = 0; i < blanks; i++) {
            grid.appendChild(element("span", "cal-blank"));
        }
        let last = new Date(year, number + 1, 0).getDate();
        let earliest = earliestDay(input);
        let today = dateValue(new Date());
        for (let day = 1; day <= last; day++) {
            let value = dateValue(new Date(year, number, day));
            let item = makeButton("cal-day", day);
            item.dataset.iso = value;
            if (value < earliest) {
                item.disabled = true;
            }
            if (value === input.value) {
                item.classList.add("selected");
            }
            if (value === today) {
                item.classList.add("today");
            }
            if (value === focusDay) {
                item.classList.add("focus");
            }
            grid.appendChild(item);
        }
        place();
    }

    function choose(value) {
        if (value && value < earliestDay(input)) {
            return;
        }
        writeDay(input, value);
        let outbound = document.querySelectorAll('[data-kind="outbound"] .date');
        if (outbound[outbound.length - 1] === input && value) {
            let back = document.querySelector('[data-kind="return"] .date');
            if (back && back.value && back.value < value) {
                writeDay(back, value);
            }
        }
        closeMenu();
        input.dispatchEvent(new Event("input", { bubbles: true }));
    }

    button.addEventListener("click", function () {
        if (currentMenu && currentMenu.box === box) {
            closeMenu();
            return;
        }
        focusDay = input.value || earliestDay(input);
        month = localDate(focusDay);
        month.setDate(1);
        document.body.appendChild(box);
        openMenu(field, button, box, place);
        drawMonth();
    });

    box.addEventListener("mousedown", function (event) {
        event.preventDefault();
    });

    function turnPage(step) {
        month.setMonth(month.getMonth() + step);
        drawMonth();
    }

    let arrows = box.querySelectorAll(".cal-nav");
    arrows[0].addEventListener("click", function () {
        turnPage(-1);
    });
    arrows[1].addEventListener("click", function () {
        turnPage(1);
    });
    box.querySelector(".cal-clear").addEventListener("click", function () {
        choose("");
    });

    box.querySelector(".cal-today").addEventListener("click", function () {
        choose(dateValue(new Date()));
        closeMenu();
    });

    grid.addEventListener("click", function (event) {
        let day = event.target.closest(".cal-day");
        if (day && !day.disabled) {
            choose(day.dataset.iso);
        }
    });

    button.addEventListener("keydown", function (event) {
        if (!currentMenu || currentMenu.box !== box) {
            return;
        }
        if (event.key === "Enter") {
            event.preventDefault();
            choose(focusDay);
            return;
        }
        let step = 0;
        if (event.key === "ArrowLeft") {
            step = -1;
        } else if (event.key === "ArrowRight") {
            step = 1;
        } else if (event.key === "ArrowUp") {
            step = -7;
        } else if (event.key === "ArrowDown") {
            step = 7;
        } else {
            return;
        }
        event.preventDefault();
        let date = localDate(focusDay);
        date.setDate(date.getDate() + step);
        focusDay = dateValue(date);
        month = new Date(date.getFullYear(), date.getMonth(), 1);
        drawMonth();
    });
}

function setupDropdown(select) {
    let wrap = element("div", "sel");
    let button = makeButton("sel-btn", "");
    let list = element("ul", "sel-list");
    button.setAttribute("aria-haspopup", "listbox");
    button.setAttribute("aria-expanded", "false");
    list.setAttribute("role", "listbox");
    list.hidden = true;
    select.hidden = true;
    select.before(wrap);
    wrap.appendChild(select);
    wrap.appendChild(button);
    wrap.appendChild(list);

    function showChoice() {
        button.textContent = select.options[select.selectedIndex].textContent;
        for (let i = 0; i < list.children.length; i++) {
            let chosen = i === select.selectedIndex;
            if (chosen) {
                list.children[i].classList.add("selected");
                list.children[i].setAttribute("aria-selected", "true");
            } else {
                list.children[i].classList.remove("selected");
                list.children[i].setAttribute("aria-selected", "false");
            }
        }
    }

    function choose(index) {
        select.selectedIndex = index;
        showChoice();
        select.dispatchEvent(new Event("change", { bubbles: true }));
    }

    for (let i = 0; i < select.options.length; i++) {
        let option = select.options[i];
        let item = element("li", "sel-item", option.textContent);
        item.setAttribute("role", "option");
        item.addEventListener("click", function () {
            choose(option.index);
            closeMenu();
            button.focus();
        });
        list.appendChild(item);
    }

    button.addEventListener("click", function () {
        toggleMenu(wrap, button, list);
    });
    button.addEventListener("keydown", function (event) {
        if (event.key !== "ArrowUp" && event.key !== "ArrowDown") {
            return;
        }
        event.preventDefault();
        let step = 1;
        if (event.key === "ArrowUp") {
            step = -1;
        }
        let index = select.selectedIndex + step;
        if (index >= 0 && index < select.length) {
            choose(index);
        }
    });

    showChoice();
}

function fillTimeList(list, limit, step) {
    for (let value = 0; value < limit; value = value + step) {
        let item = makeButton("tp-item", twoDigits(value));
        item.dataset.value = value;
        list.appendChild(item);
    }
}

function setupClock(input) {
    let wrap = input.parentElement;
    let button = wrap.querySelector("button");
    let box = document.getElementById("time-template").content.firstElementChild.cloneNode(true);
    let columns = box.querySelector(".tp-cols");
    fillTimeList(box.querySelector('[data-col="hour"] .tp-col-list'), 24, 1);
    fillTimeList(box.querySelector('[data-col="minute"] .tp-col-list'), 60, 5);
    wrap.appendChild(box);

    function read() {
        let time = input.value || "10:00";
        let parts = time.split(":");
        return Number(parts[0]) * 60 + Number(parts[1])
    }

    function display(center) {
        if (input.value) {
            button.textContent = input.value;
            button.classList.remove("placeholder");
        } else {
            button.textContent = "--:--";
            button.classList.add("placeholder");
        }
        let total = read();
        for (let i = 0; i < columns.children.length; i++) {
            let column = columns.children[i];
            let value = Math.floor(total / 60);
            if (column.dataset.col === "minute") {
                value = Math.min(55, Math.round((total % 60) / 5) * 5);
            }
            let list = column.querySelector(".tp-col-list");
            for (let j = 0; j < list.children.length; j++) {
                let item = list.children[j];
                let selected = Number(item.dataset.value) === value;
                if (selected) {
                    item.classList.add("selected");
                } else {
                    item.classList.remove("selected");
                }
                if (selected && center) {
                    list.scrollTop = item.offsetTop - (list.clientHeight - item.offsetHeight) / 2;
                }
            }
        }
    }

    function set(value, center) {
        let total = (value + 1440) % 1440;
        input.value = twoDigits(Math.floor(total / 60)) + ":" + twoDigits(total % 60);
        display(center);
        input.dispatchEvent(new Event("input", { bubbles: true }));
    }

    button.addEventListener("click", function () {
        if (toggleMenu(wrap, button, box)) {
            display(true);
        }
    });

    box.addEventListener("click", function (event) {
        let item = event.target.closest(".tp-item");
        if (!item) {
            return;
        }
        let number = Number(item.dataset.value);
        let current = read();
        if (item.closest(".tp-col").dataset.col === "hour") {
            set(number * 60 + (current % 60), false);
        } else {
            set(current - (current % 60) + number, false);
        }
    });

    button.addEventListener("keydown", function (event) {
        if (event.key !== "ArrowUp" && event.key !== "ArrowDown") {
            return;
        }
        event.preventDefault();
        let step = -5;
        if (event.key === "ArrowUp") {
            step = 5;
        }
        set(read() + step, !box.hidden);
    });

    display(false);
}

function setupFlightFields(card) {
    setupSearch(card.querySelector(".from"), true);
    setupSearch(card.querySelector(".to"), true);
    setupSearch(card.querySelector(".airline"), false);
    setupCalendar(card.querySelector(".date"));
    setupClock(card.querySelector(".depart"));
    setupClock(card.querySelector(".arrive"));
}

let selects = document.querySelectorAll("select");
for (let i = 0; i < selects.length; i++) {
    setupDropdown(selects[i]);
}

let passengerButton = document.getElementById("pax-btn");
passengerButton.addEventListener("click", function () {
    toggleMenu(document.getElementById("pax-field"), passengerButton, document.getElementById("pax-pop"));
});
document.getElementById("pax-done").addEventListener("click", closeMenu);