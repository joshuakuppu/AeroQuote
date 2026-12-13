# AeroQuote

A simple tool i built to make flight quotes for WhatsApp and email without typing everything out by hand.

Try it here: https://aeroquote.site

## What you can do with it
- Build one-way, round-trip, or multi-city quotes (up to 3 stops per leg and also including connecting flights)
- can Search all airports and airlines as you type
- Automatic flight duration calculation, timezone differences, next day arrivals, and also layovers
- Adults, children, infants, baggage, currency, and an option to hide the service fee
- Copy button and also direct whatsapp share

## Data and credits

The airport and airline lists is from OpenFlights:
https://openflights.org/data.php

Licensed under the Open Database License (ODbL 1.0):
https://opendatacommons.org/licenses/odbl/1-0/

I used small Python scripts (`import_airports.py` and `airlines.py`) to filter the OpenFlights data down to IATA codes and turn them into `airports.js` and `airlines.js`. The airport script also saves each airport's timezone offset so flight durations come out right across different timezones.

- Icons from Heroicons (MIT): https://heroicons.com/
- Pixels hover button effects inspired by Aceternity UI: https://ui.aceternity.com/

## License

MIT (see `LICENSE`)