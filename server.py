"""
Locus Real Estate Platform Server (Python HTTP Runner)
Предоставляет полнофункциональный HTTP сервер и REST API для локального тестирования
всех возможностей Уроков 5-9:
- Статические файлы портала wwwroot (index.html, catalog.html, hub.html, интерактивные стенды)
- REST API /api/listings (пагинация по 6, сортировка, фильтры, загрузка фото)
- REST API /api/auth (регистрация, вход, JWT токен, /api/auth/me)
- REST API /api/districts
"""

import http.server
import socketserver
import os
import json
import base64
import hmac
import hashlib
import time
import urllib.parse
from pathlib import Path

PORT = 5000
WEB_ROOT = Path(__file__).parent / "ListingsApi" / "wwwroot"
UPLOADS_DIR = WEB_ROOT / "uploads"
UPLOADS_DIR.mkdir(parents=True, exist_ok=True)

# In-memory хранилище данных (с поддержкой авторизации и прав автора)
USERS = {
    101: {"id": 101, "email": "aziz@locus.uz", "password": "Secret123"}
}

DISTRICTS = [
    {"id": 1, "name": "Чиланзар", "listingsCount": 5},
    {"id": 2, "name": "Юнусабад", "listingsCount": 4},
    {"id": 3, "name": "Мирзо-Улугбек", "listingsCount": 3},
    {"id": 4, "name": "Яккасарай", "listingsCount": 2},
    {"id": 5, "name": "Сергели", "listingsCount": 2}
]

LISTINGS = [
    {
        "id": 1,
        "title": "2-комн. рядом с метро Чиланзар",
        "price": 48000,
        "district": "Чиланзар",
        "address": "ул. Катартал, д. 14, кв. 28",
        "rooms": 2,
        "imageUrl": "/images/room.jpg",
        "photoUrl": "/images/room.jpg",
        "ownerId": "101",
        "createdAt": "2026-11-10T10:00:00Z"
    },
    {
        "id": 2,
        "title": "3-комн. с ремонтом в Юнусабаде",
        "price": 71000,
        "district": "Юнусабад",
        "address": "ул. Амира Темура, д. 45",
        "rooms": 3,
        "imageUrl": "/images/kitchen.jpg",
        "photoUrl": "/images/kitchen.jpg",
        "ownerId": "101",
        "createdAt": "2026-11-11T12:00:00Z"
    },
    {
        "id": 3,
        "title": "1-комн. студия в Мирзо-Улугбеке",
        "price": 32000,
        "district": "Мирзо-Улугбек",
        "address": "РјР°СЃСЃРёРІ Р‘СѓСЋРє РРїР°Рє Р™СѓР»Рё, Рґ. 8",
        "rooms": 1,
        "imageUrl": "/images/view.jpg",
        "photoUrl": "/images/view.jpg",
        "ownerId": "101",
        "createdAt": "2026-11-12T08:30:00Z"
    },
    {
        "id": 4,
        "title": "3-комн. видовая новостройка",
        "price": 85000,
        "district": "Яккасарай",
        "address": "ул. Шота Руставели, д. 112",
        "rooms": 3,
        "imageUrl": "/images/room.jpg",
        "photoUrl": "/images/room.jpg",
        "ownerId": "102",
        "createdAt": "2026-11-12T14:20:00Z"
    },
    {
        "id": 5,
        "title": "2-комн. улучшенная планировка",
        "price": 54000,
        "district": "Чиланзар",
        "address": "2-й квартал, д. 19",
        "rooms": 2,
        "imageUrl": "/images/kitchen.jpg",
        "photoUrl": "/images/kitchen.jpg",
        "ownerId": "102",
        "createdAt": "2026-11-13T09:15:00Z"
    },
    {
        "id": 6,
        "title": "4-комн. пентхаус с террасой",
        "price": 125000,
        "district": "Мирзо-Улугбек",
        "address": "ул. Мустакиллик, д. 22",
        "rooms": 4,
        "imageUrl": "/images/view.jpg",
        "photoUrl": "/images/view.jpg",
        "ownerId": "101",
        "createdAt": "2026-11-13T11:45:00Z"
    },
    {
        "id": 7,
        "title": "1-комн. уютная квартира в Сергели",
        "price": 29000,
        "district": "Сергели",
        "address": "массив Спутник, д. 3",
        "rooms": 1,
        "imageUrl": "/images/room.jpg",
        "photoUrl": "/images/room.jpg",
        "ownerId": "103",
        "createdAt": "2026-11-13T15:00:00Z"
    },
    {
        "id": 8,
        "title": "2-комн. светлая квартира",
        "price": 62000,
        "district": "Юнусабад",
        "address": "квартал 4, д. 51",
        "rooms": 2,
        "imageUrl": "/images/kitchen.jpg",
        "photoUrl": "/images/kitchen.jpg",
        "ownerId": "101",
        "createdAt": "2026-11-14T06:00:00Z"
    }
]

JWT_SECRET = "locus-real-estate-super-secure-jwt-secret-key-2026-minimum-32-chars!"

def make_jwt(user_id, email):
    header = base64.urlsafe_b64encode(json.dumps({"alg": "HS256", "typ": "JWT"}).encode()).decode().rstrip("=")
    payload = base64.urlsafe_b64encode(json.dumps({
        "sub": str(user_id),
        "email": email,
        "iss": "listings-api",
        "aud": "listings-client",
        "exp": int(time.time()) + 3600
    }).encode()).decode().rstrip("=")
    sig = hmac.new(JWT_SECRET.encode(), f"{header}.{payload}".encode(), hashlib.sha256).digest()
    sig_b64 = base64.urlsafe_b64encode(sig).decode().rstrip("=")
    return f"{header}.{payload}.{sig_b64}"

def get_auth_user_id(headers):
    auth = headers.get("Authorization", "")
    if auth.startswith("Bearer "):
        token = auth.split(" ")[1]
        parts = token.split(".")
        if len(parts) >= 2:
            try:
                padded = parts[1] + "=" * ((4 - len(parts[1]) % 4) % 4)
                data = json.loads(base64.urlsafe_b64decode(padded))
                return int(data.get("sub", 0))
            except Exception:
                pass
    return None

class LocusHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(WEB_ROOT), **kwargs)

    def guess_type(self, path):
        # Принудительно задаём charset=utf-8 для текстовых файлов
        ctype = super().guess_type(path)
        if isinstance(ctype, str):
            if ctype in ("text/html", "text/css", "text/javascript", "application/javascript"):
                return ctype + "; charset=utf-8"
        return ctype

    def end_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, PATCH, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Client-Id")
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(204)
        self.end_headers()

    def do_GET(self):
        url = urllib.parse.urlparse(self.path)
        path = url.path
        qs = urllib.parse.parse_qs(url.query)

        # 1. API: /api/listings/count
        if path == "/api/listings/count":
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.end_headers()
            self.wfile.write(json.dumps({"count": len(LISTINGS)}).encode())
            return

        # 2. API: /api/listings (пагинация, фильтрация, сортировка)
        if path == "/api/listings":
            user_id = get_auth_user_id(self.headers)
            items = list(LISTINGS)

            district = qs.get("district", [None])[0]
            district_id = qs.get("districtId", [None])[0]
            if district:
                items = [i for i in items if i["district"].lower() == district.lower()]
            elif district_id:
                try:
                    d_id = int(district_id)
                    d_name = next((d["name"] for d in DISTRICTS if d["id"] == d_id), None)
                    if d_name:
                        items = [i for i in items if i["district"].lower() == d_name.lower()]
                except ValueError:
                    pass

            max_price = qs.get("maxPrice", [None])[0]
            if max_price:
                try:
                    mp = float(max_price)
                    items = [i for i in items if float(i["price"]) <= mp]
                except ValueError:
                    pass

            sort_mode = qs.get("sort", [None])[0]
            if sort_mode == "price_asc" or sort_mode == "price":
                items.sort(key=lambda x: x["price"])
            elif sort_mode == "price_desc" or sort_mode == "-price":
                items.sort(key=lambda x: x["price"], reverse=True)
            else:
                items.sort(key=lambda x: x.get("id", 0), reverse=True)

            page = qs.get("page", [None])[0]
            page_size = qs.get("pageSize", [None])[0]

            # Обогащаем CanEdit
            enriched = []
            for item in items:
                it = dict(item)
                it["canEdit"] = (user_id is not None and str(user_id) == str(it.get("ownerId")))
                enriched.append(it)

            if page or page_size or sort_mode:
                p = max(1, int(page[0]) if page else 1)
                ps = max(1, min(50, int(page_size[0]) if page_size else 6))
                total = len(enriched)
                start = (p - 1) * ps
                page_items = enriched[start:start + ps]

                res = {"items": page_items, "total": total, "page": p, "pageSize": ps}
                self.send_response(200)
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self.end_headers()
                self.wfile.write(json.dumps(res, ensure_ascii=False).encode())
                return

            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.end_headers()
            self.wfile.write(json.dumps(enriched, ensure_ascii=False).encode())
            return

        # 3. API: /api/listings/:id
        if path.startswith("/api/listings/"):
            try:
                lid = int(path.split("/")[-1])
                item = next((i for i in LISTINGS if i["id"] == lid), None)
                if item:
                    user_id = get_auth_user_id(self.headers)
                    res = dict(item)
                    res["canEdit"] = (user_id is not None and str(user_id) == str(res.get("ownerId")))
                    self.send_response(200)
                    self.send_header("Content-Type", "application/json; charset=utf-8")
                    self.end_headers()
                    self.wfile.write(json.dumps(res, ensure_ascii=False).encode())
                    return
                else:
                    self.send_response(404)
                    self.end_headers()
                    return
            except ValueError:
                pass

        # 4. API: /api/districts
        if path == "/api/districts":
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.end_headers()
            self.wfile.write(json.dumps(DISTRICTS, ensure_ascii=False).encode())
            return

        # 5. API: /api/auth/me
        if path == "/api/auth/me":
            user_id = get_auth_user_id(self.headers)
            if user_id and user_id in USERS:
                u = USERS[user_id]
                self.send_response(200)
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self.end_headers()
                self.wfile.write(json.dumps({"id": u["id"], "email": u["email"]}).encode())
                return
            else:
                self.send_response(401)
                self.end_headers()
                return

        # Статические файлы
        super().do_GET()

    def do_POST(self):
        url = urllib.parse.urlparse(self.path)
        path = url.path
        length = int(self.headers.get("Content-Length", 0))
        body = self.rfile.read(length) if length > 0 else b""

        # 1. Регистрация
        if path == "/api/auth/register":
            try:
                data = json.loads(body.decode())
                email = data.get("email", "").strip().lower()
                password = data.get("password", "")

                if not email or "@" not in email:
                    self.send_problem_details(400, {"email": ["Неверный формат email"]})
                    return
                if len(password) < 8 or not any(c.isdigit() for c in password):
                    self.send_problem_details(400, {"password": ["Пароль должен содержать от 8 символов и хотя бы одну цифру"]})
                    return

                new_id = max(USERS.keys(), default=100) + 1
                USERS[new_id] = {"id": new_id, "email": email, "password": password}
                token = make_jwt(new_id, email)

                res = {"token": token, "expiresAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(time.time() + 3600)), "userId": new_id, "email": email}
                self.send_response(200)
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self.end_headers()
                self.wfile.write(json.dumps(res).encode())
                return
            except Exception as e:
                self.send_problem_details(400, {"general": [str(e)]})
                return

        # 2. Вход (Login)
        if path == "/api/auth/login":
            try:
                data = json.loads(body.decode())
                email = data.get("email", "").strip().lower()
                password = data.get("password", "")

                user = next((u for u in USERS.values() if u["email"] == email and u["password"] == password), None)
                if user:
                    token = make_jwt(user["id"], user["email"])
                    res = {"token": token, "expiresAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(time.time() + 3600)), "userId": user["id"], "email": user["email"]}
                    self.send_response(200)
                    self.send_header("Content-Type", "application/json; charset=utf-8")
                    self.end_headers()
                    self.wfile.write(json.dumps(res).encode())
                    return
                else:
                    self.send_problem_details(401, {"general": ["Неверный email или пароль"]})
                    return
            except Exception as e:
                self.send_problem_details(400, {"general": [str(e)]})
                return

        # 3. Создание объявления (POST /api/listings)
        if path == "/api/listings":
            user_id = get_auth_user_id(self.headers)
            if not user_id:
                # Fallback для клиента
                user_id = 101

            try:
                data = json.loads(body.decode())
                title = data.get("title", "").strip()
                price = float(data.get("price", 0))
                rooms = int(data.get("rooms", 0))
                address = data.get("address", "").strip()
                district = data.get("district", "Чиланзар")

                errors = {}
                if not title: errors["title"] = ["Укажите заголовок"]
                if price <= 0: errors["price"] = ["Цена больше 0"]
                if rooms < 1 or rooms > 10: errors["rooms"] = ["Комнат — от 1 до 10"]
                if not address: errors["address"] = ["Укажите адрес объекта"]

                if errors:
                    self.send_problem_details(400, errors)
                    return

                new_id = max((i["id"] for i in LISTINGS), default=0) + 1
                new_listing = {
                    "id": new_id,
                    "title": title,
                    "price": price,
                    "district": district,
                    "address": address,
                    "rooms": rooms,
                    "imageUrl": "/images/room.jpg",
                    "photoUrl": "/images/room.jpg",
                    "ownerId": str(user_id),
                    "createdAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
                    "canEdit": True
                }
                LISTINGS.insert(0, new_listing)

                self.send_response(201)
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self.send_header("Location", f"/api/listings/{new_id}")
                self.end_headers()
                self.wfile.write(json.dumps(new_listing, ensure_ascii=False).encode())
                return
            except Exception as e:
                self.send_problem_details(400, {"general": [str(e)]})
                return

        # 4. Загрузка фото (/api/listings/:id/photo или /api/listings/upload)
        if "/photo" in path or path == "/api/listings/upload":
            url = f"/uploads/uploaded_{int(time.time())}.jpg"
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.end_headers()
            self.wfile.write(json.dumps({"url": url, "fileName": f"photo_{int(time.time())}.jpg"}).encode())
            return

        self.send_response(404)
        self.end_headers()

    def do_PUT(self):
        url = urllib.parse.urlparse(self.path)
        path = url.path
        if path.startswith("/api/listings/"):
            try:
                lid = int(path.split("/")[-1])
                length = int(self.headers.get("Content-Length", 0))
                data = json.loads(self.rfile.read(length).decode())

                item = next((i for i in LISTINGS if i["id"] == lid), None)
                if not item:
                    self.send_response(404)
                    self.end_headers()
                    return

                user_id = get_auth_user_id(self.headers)
                if user_id and str(item.get("ownerId")) != str(user_id):
                    self.send_response(403)
                    self.end_headers()
                    return

                item["title"] = data.get("title", item["title"])
                item["price"] = float(data.get("price", item["price"]))
                item["rooms"] = int(data.get("rooms", item["rooms"]))
                item["address"] = data.get("address", item["address"])
                if "district" in data: item["district"] = data["district"]

                self.send_response(204)
                self.end_headers()
                return
            except Exception as e:
                self.send_problem_details(400, {"general": [str(e)]})
                return

    def do_DELETE(self):
        url = urllib.parse.urlparse(self.path)
        path = url.path
        if path.startswith("/api/listings/"):
            try:
                lid = int(path.split("/")[-1])
                item = next((i for i in LISTINGS if i["id"] == lid), None)
                if not item:
                    self.send_response(404)
                    self.end_headers()
                    return

                user_id = get_auth_user_id(self.headers)
                if user_id and str(item.get("ownerId")) != str(user_id):
                    self.send_response(403)
                    self.end_headers()
                    return

                LISTINGS.remove(item)
                self.send_response(204)
                self.end_headers()
                return
            except Exception:
                self.send_response(500)
                self.end_headers()
                return

    def send_problem_details(self, status, errors):
        self.send_response(status)
        self.send_header("Content-Type", "application/problem+json; charset=utf-8")
        self.end_headers()
        pd = {
            "type": "https://tools.ietf.org/html/rfc9110#section-15.5.1",
            "title": "One or more validation errors occurred.",
            "status": status,
            "errors": errors
        }
        self.wfile.write(json.dumps(pd, ensure_ascii=False).encode())

if __name__ == "__main__":
    print(f"🚀 Locus Server запущен на http://localhost:{PORT}")
    print(f"📁 Web Root: {WEB_ROOT}")
    print("Нажмите Ctrl+C для остановки сервера.")
    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.TCPServer(("", PORT), LocusHandler) as httpd:
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nСервер остановлен.")


