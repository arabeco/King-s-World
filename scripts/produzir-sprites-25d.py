"""Complete a local sprite batch from textured models using one projection per asset."""

import argparse
import json
from pathlib import Path
import subprocess
import sys


ROOT = Path(__file__).resolve().parents[1]
BLENDER_SCRIPT = ROOT/"native-app/lab-maquete-3d/atelier/blender/guias_castelo_25d.py"


def run_pack(blender, output, recipe):
    key = f'{recipe["kind"]}-{recipe["tier"]}'
    package = output/key
    render = package/"renders"
    package.mkdir(parents=True, exist_ok=True)
    request = package/"configuracao.json"
    request.write_text(json.dumps(recipe,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    command = [
        str(blender),"-b","--factory-startup","--python-exit-code","1","--python",str(BLENDER_SCRIPT),"--",
        str(ROOT/recipe["source"]),str(render),"--materiais",
    ]
    if recipe.get("mesh"):
        command += ["--mesh",recipe["mesh"]]
    if recipe.get("atlas"):
        command += ["--atlas",str(ROOT/recipe["atlas"])]
    if recipe.get("decorateRear"):
        command.append("--ornamentar-verso")
    with (package/"blender.log").open("w",encoding="utf-8") as log:
        subprocess.run(command,check=True,cwd=ROOT,stdout=log,stderr=subprocess.STDOUT)
    subprocess.run([sys.executable,str(ROOT/"scripts/registrar-castelo-25d.py"),
                    str(render),str(package),"--calibracao",str(request)],check=True)
    subprocess.run([sys.executable,str(ROOT/"scripts/verificar-marcos-castelo-25d.py"),
                    str(package/"registro.json"),str(package/"coerencia.json")],check=True)
    return key


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("blender",type=Path)
    parser.add_argument("recipes",type=Path)
    parser.add_argument("output",type=Path)
    args = parser.parse_args()
    recipes = json.loads(args.recipes.read_text(encoding="utf-8"))
    completed = [run_pack(args.blender.resolve(),args.output.resolve(),recipe) for recipe in recipes]
    print(json.dumps({"completed":completed}))


if __name__ == "__main__":
    main()
