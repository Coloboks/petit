"""Local read-only HoYoLAB profile exporter. Run with Python 3.11+."""
import asyncio
import datetime
import getpass
import json
import pathlib
import webbrowser
from http.cookies import SimpleCookie
from urllib.parse import quote


async def fetch_profile(cookies, uid):
    from genshin.client.components.chronicle.planet import PlanetBattleChronicleClient
    client = PlanetBattleChronicleClient(cookies=cookies, lang="en-us")
    user = await client.get_planet_user(uid=uid)
    stats = await client.get_planet_stats(uid=uid)
    return {
        "schema": "petit-profile-v1",
        "nickname": user.nickname,
        "server": user.server,
        "galaxy": user.galaxy_name,
        "land": user.main_land_name,
        "level": user.level,
        "tree": user.planet_tree_level,
        "days": user.login_days,
        "points": stats.achievement.most_recent_score,
        "avatar": str(user.icon),
        "synced": datetime.datetime.now(datetime.timezone.utc).isoformat(),
        "collections": [
            {"type": int(c.type.value), "name": c.name,
             "collected": c.collected, "total": c.total}
            for c in stats.codex.categories
        ],
    }


async def main():
    print("Petit Sync — синхронизация профиля Petit Planet")
    print("Вход выполняется локально через библиотеку genshin.py.")
    print("Пароль и токены не сохраняются в файле профиля.")
    print("1. Войти по email / логину и паролю")
    print("2. Войти через собственную сессию HoYoLAB (Cookie)")
    method = input("Способ входа [1]: ").strip()
    if method == "2":
        header = getpass.getpass("HoYoLAB Cookie: ")
        jar = SimpleCookie()
        jar.load(header.strip())
        cookies = {key: value.value for key, value in jar.items()}
    else:
        from genshin.client.components.auth.client import AuthClient

        account = input("Email / логин HoYoLAB: ").strip()
        if not account:
            return
        password = getpass.getpass("Пароль HoYoLAB: ")
        if not password:
            return
        try:
            auth = AuthClient(lang="en-us")
            login = await auth.login_with_password(account, password)
            cookies = login.to_dict()
        except Exception as error:
            print("Вход не выполнен:", type(error).__name__)
            print("Проверь данные аккаунта или используй вариант 2.")
            return
        finally:
            del password
    if not cookies:
        print("No valid cookies entered.")
        return
    uid_text = input("Petit Planet UID (Enter = account default): ").strip()
    uid = int(uid_text) if uid_text else None
    while True:
        try:
            profile = await fetch_profile(cookies, uid)
            content = json.dumps(profile, ensure_ascii=False, separators=(",", ":"))
            destination = pathlib.Path.cwd() / "petit-profile.json"
            destination.write_text(content, encoding="utf-8")
            print("Profile exported:", destination)
            if input("Open Petit Kitchen and import the profile? [Y/n]: ").strip().lower() != "n":
                webbrowser.open("https://coloboks.github.io/petit/#profile=" + quote(content, safe=""))
        except Exception as error:
            print("Sync failed:", type(error).__name__)
            print("Check HoYoLAB login, UID, network and library version.")
        if input("Enter to refresh again, Q to quit: ").strip().lower() == "q":
            break


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except (KeyboardInterrupt, EOFError):
        pass
