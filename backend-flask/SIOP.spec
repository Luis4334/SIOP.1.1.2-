# -*- mode: python ; coding: utf-8 -*-

import os
from PyInstaller.utils.hooks import collect_submodules, collect_data_files

block_cipher = None

# PyInstaller define SPECPATH apuntando al directorio donde está este .spec
project_dir = os.path.abspath(SPECPATH)

icon_file = os.path.join(project_dir, 'assets', 'siop.ico')

templates_dir = os.path.join(project_dir, 'templates')
static_dir = os.path.join(project_dir, 'static')
state_file = os.path.join(project_dir, 'server_state.json')

# Incluir templates/static completos
# En onedir, estos quedarán dentro de la carpeta del exe
# y Flask los localizará con sys._MEIPASS (ver app.py)
datas = []
if os.path.isdir(templates_dir):
    datas.append((templates_dir, 'templates'))
if os.path.isdir(static_dir):
    datas.append((static_dir, 'static'))
if os.path.isfile(state_file):
    datas.append((state_file, '.'))

# Datos de librerías que a veces PyInstaller no detecta
# (Flask usa package data para templates internos; pandas/openpyxl también)
datas += collect_data_files('flask')
datas += collect_data_files('pandas')

hiddenimports = []
hiddenimports += collect_submodules('engineio')
hiddenimports += collect_submodules('socketio')
hiddenimports += collect_submodules('flask_socketio')
hiddenimports += collect_submodules('mysql')
hiddenimports += collect_submodules('mysql.connector')
hiddenimports += collect_submodules('pandas')
hiddenimports += collect_submodules('openpyxl')
hiddenimports += collect_submodules('numpy')

from PyInstaller.building.build_main import Analysis, PYZ, EXE, COLLECT


a = Analysis(
    ['main.py'],
    pathex=[project_dir],
    binaries=[],
    datas=datas,
    hiddenimports=hiddenimports,
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[],
    excludes=[],
    win_no_prefer_redirects=False,
    win_private_assemblies=False,
    cipher=block_cipher,
    noarchive=False,
)

pyz = PYZ(a.pure, a.zipped_data, cipher=block_cipher)

exe = EXE(
    pyz,
    a.scripts,
    [],
    exclude_binaries=True,
    name='SIOP',
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=True,
    console=False,
    icon=icon_file if os.path.isfile(icon_file) else None,
    disable_windowed_traceback=False,
    argv_emulation=False,
    target_arch=None,
    codesign_identity=None,
    entitlements_file=None,
)

coll = COLLECT(
    exe,
    a.binaries,
    a.zipfiles,
    a.datas,
    strip=False,
    upx=True,
    upx_exclude=[],
    name='SIOP',
)
