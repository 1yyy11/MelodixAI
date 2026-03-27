from replit import db
import json


data = {key: db[key] for key in db.keys()}

with open('database.json', 'w') as f:
    json.dump(data, f, indent=4)

print("База данных успешно сохранена в файл database.json!")