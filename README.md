# Creator Tools

The React frontend includes batch photo compression, video conversion, and a
social caption writer alongside the existing tools.

## Run locally

Run the API with Python 3.11 or later:

```sh
pip install -r requirements.txt
uvicorn backend.app.main:app --reload
```

In another terminal, set `VITE_API_BASE=http://127.0.0.1:8000` and run:

```sh
cd frontend
npm ci
npm run dev
```

## Configure the caption writer

Set `GEMINI_API_KEY` and a strong, randomly generated `CAPTION_ACCESS_CODE` on
the backend. The Render blueprint declares these as manually supplied values.
Share the access code with the people who should be able to generate captions.
Set `CAPTION_MODEL` to another Gemini model that supports minimal thinking to change the default model, `gemini-3.1-flash-lite`.

The browser saves writing samples locally and sends them with the new post
brief for each generation. The Google Gemini key stays on the backend. Photo and video
files are processed in the browser. The video engine loads when conversion
starts, and demanding encodes can still be limited by mobile browser memory.
