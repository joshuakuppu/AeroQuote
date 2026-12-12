import csv
import json

top_codes = ["EK", "EY", "FZ", "G9", "IX", "6E", "QR", "SV", "TK", "AI"]

top_list = []
other_list = []
seen = []

with open("data/airlines.dat", "r", encoding="utf-8") as file:
    reader = csv.reader(file)
    for row in reader:
        if len(row) < 8:
            continue

        name = row[1].strip()
        code = row[3].strip()
        active = row[7].strip()

        if active != "Y":
            continue
        if len(code) != 2 or not code.isalnum():
            continue
        if name == "" or name == "\\N":
            continue
        if code in seen:
            continue

        seen.append(code)
        item = {
            "code": code,
            "name": name
        }

        if code in top_codes:
            top_list.append(item)
        else:
            other_list.append(item)

def get_top_order(item):
    return top_codes.index(item["code"])

def get_name(item):
    return item["name"].lower()

top_list.sort(key=get_top_order)
other_list.sort(key=get_name)

airlines = top_list + other_list

with open("airlines.js", "w", encoding="utf-8") as out:
    out.write("let airlines = ")
    out.write(json.dumps(airlines, indent=4, ensure_ascii=False))
    out.write(";\n")

print("Done! Saved " + str(len(airlines)) + " airlines to airlines.js")