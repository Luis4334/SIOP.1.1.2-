import os
import sys
import time
import socket
import webbrowser
from threading import Thread

import mysql.connector
from mysql.connector import Error


def _base_dir():
    return getattr(sys, '_MEIPASS', os.path.dirname(os.path.abspath(__file__)))


def _runtime_dir() -> str:
    if getattr(sys, 'frozen', False):
        return os.path.dirname(sys.executable)
    return os.path.dirname(os.path.abspath(__file__))


def _show_error(title: str, message: str) -> None:
    try:
        import ctypes

        ctypes.windll.user32.MessageBoxW(None, message, title, 0x10)
    except Exception:
        print(f"{title}: {message}")


def _is_port_open(host: str, port: int) -> bool:
    try:
        with socket.create_connection((host, port), timeout=0.5):
            return True
    except Exception:
        return False


def _ensure_server_state(runtime_dir: str, base_dir: str) -> None:
    state_path = os.path.join(runtime_dir, 'server_state.json')
    if os.path.exists(state_path):
        return

    bundled_path = os.path.join(base_dir, 'server_state.json')
    try:
        if os.path.exists(bundled_path):
            with open(bundled_path, 'rb') as src, open(state_path, 'wb') as dst:
                dst.write(src.read())
            return
    except Exception:
        pass

    # Fallback mínimo
    try:
        with open(state_path, 'w', encoding='utf-8') as f:
            f.write('{"CONTROL_MODE": "MANUAL", "PERIODO_SUBIDA": false}')
    except Exception:
        pass


def _wait_for_server(host: str, port: int, timeout_s: int = 30) -> bool:
    deadline = time.time() + timeout_s
    while time.time() < deadline:
        if _is_port_open(host, port):
            return True
        time.sleep(0.25)
    return False


def _check_mysql_and_db(host: str, user: str, password: str, db: str) -> None:
    try:
        conn = mysql.connector.connect(host=host, user=user, password=password)
        cur = conn.cursor()
        cur.execute("SHOW DATABASES LIKE %s", (db,))
        exists = cur.fetchone() is not None
        cur.close()
        conn.close()
        if not exists:
            raise RuntimeError(
                f"La base de datos '{db}' no existe. Cree/importe la BD en su MySQL local (XAMPP)."
            )
    except Error as e:
        raise RuntimeError(
            "No se pudo conectar a MySQL. Verifica que el servicio MySQL de XAMPP esté iniciado.\n\n"
            f"Detalle: {e}"
        )


def _start_server_in_thread(host: str, port: int) -> Thread:
    os.environ["HOST"] = host
    os.environ["PORT"] = str(port)

    def _runner() -> None:
        # Import tardío para que tome los paths (sys._MEIPASS) ya disponibles
        from app import app, socketio, ensure_users_table, start_background_loop_once

        app.debug = False
        ensure_users_table()
        start_background_loop_once()
        socketio.run(
            app,
            host=host,
            port=port,
            debug=False,
            use_reloader=False,
            allow_unsafe_werkzeug=True,
        )

    t = Thread(target=_runner, daemon=True)
    t.start()
    return t


def main() -> int:
    host = "127.0.0.1"
    port = 5000

    mysql_host = "localhost"
    mysql_user = "root"
    mysql_password = ""
    mysql_db = "siop"

    try:
        _check_mysql_and_db(mysql_host, mysql_user, mysql_password, mysql_db)
    except Exception as e:
        _show_error("SIOP - Error de Base de Datos", str(e))
        return 1

    base = _base_dir()
    runtime = _runtime_dir()

    # Asegurar que archivos de estado/config estén junto al exe (escritura permitida)
    _ensure_server_state(runtime, base)
    try:
        os.chdir(runtime)
    except Exception:
        pass

    if _is_port_open(host, port):
        # Ya hay algo corriendo en 5000, igual abrimos navegador
        webbrowser.open(f"http://{host}:{port}")
        return 0

    _start_server_in_thread(host, port)

    if not _wait_for_server(host, port, timeout_s=45):
        _show_error(
            "SIOP - Error de Inicio",
            "El servidor no respondió a tiempo.\n\n"
            "Revisa permisos de firewall, puerto 5000 ocupado, o errores de dependencias.",
        )
        return 1

    webbrowser.open(f"http://{host}:{port}")

    # Mantener el launcher vivo para que el servidor siga ejecutándose
    try:
        while True:
            time.sleep(0.5)
    except KeyboardInterrupt:
        pass

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
