from pathlib import Path

from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles

from app import catalog
from app.examples import ROUTERS
from app.templating import templates

app = FastAPI(title="COBOL Examples")
app.mount("/static", StaticFiles(directory=Path(__file__).parent / "static"), name="static")

for router in ROUTERS:
    app.include_router(router)


def _example_or_404(slug: str) -> catalog.Example:
    example = catalog.find(slug)
    if example is None:
        raise HTTPException(status_code=404, detail="Example not found")
    return example


@app.get("/", response_class=HTMLResponse)
def index(request: Request):
    return templates.TemplateResponse(request, "index.html", {"groups": catalog.GROUPS})


@app.get("/examples/{slug}", response_class=HTMLResponse)
def example(request: Request, slug: str):
    return templates.TemplateResponse(request, "example.html", {"example": _example_or_404(slug)})


@app.get("/examples/{slug}/source", response_class=HTMLResponse)
def source(request: Request, slug: str, file: int = 0):
    example = _example_or_404(slug)
    if not 0 <= file < len(example.sources):
        raise HTTPException(status_code=404, detail="Source not found")
    path = example.sources[file]
    try:
        raw = catalog.read_source(path)
    except catalog.GitUnavailable:
        raise HTTPException(status_code=503, detail="Git is needed to show sources") from None
    except catalog.SourceUnavailable:
        raise HTTPException(status_code=404, detail="Source not committed") from None
    text = catalog.mask_passwords(raw)
    context = {"example": example, "file": file, "path": path, "text": text, "masked": text != raw}
    return templates.TemplateResponse(request, "source.html", context)
