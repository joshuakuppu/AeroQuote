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
    