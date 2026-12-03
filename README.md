# COBOL Examples 
This is a collection of example and test COBOL programs I've written. I'm currently in the process of updating 
each folder with a README.md file and more comments so that the examples are easier to follow along with.


All program were written using [GnuCOBOL](https://gnucobol.sourceforge.io/) in Linux.  




## Python FastAPI port

[`fastapi-app/`](fastapi-app/) ports these examples to Python 3.12 with FastAPI. Each example gets a web page that links to the original COBOL source and, once its group is ported, runs the Python port. To try it, install [uv](https://docs.astral.sh/uv/getting-started/installation/) (and have `git` on your `PATH` when running from a clone, since the source pages read the committed files), then run:

```sh
cd fastapi-app
uv sync
uv run uvicorn app.main:app
```

Then open http://127.0.0.1:8000. [`fastapi-app/README.md`](fastapi-app/README.md) covers tests, hosting and how each example maps to its COBOL program.
