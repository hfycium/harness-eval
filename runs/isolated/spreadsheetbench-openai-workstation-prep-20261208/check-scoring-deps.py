import importlib.util
mods = {name: importlib.util.find_spec(name) is not None for name in ("openpyxl", "numpy", "tqdm")}
print(mods)
