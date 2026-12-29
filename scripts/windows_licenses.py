"""Ship the Python runtime and bundled third-party notices with the Windows ZIP."""

from importlib.metadata import distribution
from pathlib import Path
import shutil
import sys

dest = Path("dist/loquat/licenses")
dest.mkdir(exist_ok=True)
shutil.copyfile(Path(sys.base_prefix) / "LICENSE.txt", dest / "Python.txt")
for name in ("pycryptodomex", "pywin32", "pyinstaller"):
    package = distribution(name)
    for f in package.files or ():
        if f.name.lower().startswith(("license", "copying", "copyright")):
            shutil.copyfile(package.locate_file(f), dest / (name + "-" + f.name))
