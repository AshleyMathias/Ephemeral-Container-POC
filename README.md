# AI Code Execution Sandbox

![Ephemeral isolation: give every task a temporary, isolated workspace](assets/ephemeral-isolation.png)

![Inside an AI Code Execution Sandbox visualization](assets/visualization.png)

An educational project that shows **how to run AI-generated Python without letting it touch the main application**.

A user types a request. A model writes Python. That code is **not** executed on the FastAPI server. Instead, a temporary Docker container is created, tight limits are applied, the program runs, the output is captured, and then the container and files are destroyed. Nothing from that run remains.

This is useful because AI-generated code is unpredictable. It might contain bugs, loop forever, use too much memory, or try to reach the network. Isolation shrinks the blast radius: a bad run can hurt only that one short-lived environment, not the rest of the system.

**The key idea:** generated code runs in an ephemeral, restricted sandbox — then that sandbox goes away.

---

## What is in this repo

| What | API key needed? | Docker needed? |
| --- | --- | --- |
| Interactive visualization (`index.html`) | No | No |
| Real backend (`app/main.py`) | Yes, **your own** key | Yes |

The visualization is a demo only. It does not call OpenAI and does not execute real code. Open `index.html` to watch the full flow.

If you want the live system later, add your own API key and follow the backend steps below.

---

## 1. Visualization (no setup)

Open this file in a browser:

```text
index.html
```

Click **Run Simulation** to see the workflow:

User prompt → AI generates code → temporary workspace → isolated container → security limits → execute → capture output → destroy environment.

No install, no API key, no Docker.

---

## 2. Real backend (optional, uses your API key)

Use this when you want the app to **actually generate code and run it**.

### What you need

- Python 3.11 or newer
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) installed and **running**
- An [OpenAI API key](https://platform.openai.com/api-keys)

### Step A — Install Python packages

From the `ai_code_sandbox` folder:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

macOS / Linux:

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

### Step B — Add your API key

Copy the example env file and put **your** key in it:

```powershell
copy .env.example .env
```

macOS / Linux:

```bash
cp .env.example .env
```

Edit `.env`:

```env
OPENAI_API_KEY=sk-your-key-here
```

Do not commit `.env`. It is already listed in `.gitignore`.

### Step C — Build the sandbox image

Start Docker Desktop first. Wait until it is ready, then:

```powershell
docker build -t python-sandbox ./sandbox
```

If you see `failed to connect to the docker API` / `dockerDesktopLinuxEngine`, Docker Desktop is not running yet. Open it, wait until the engine is idle, then run the build again.

### Step D — Start the API

From the `ai_code_sandbox` folder, with the virtual environment active:

```powershell
uvicorn app.main:app --reload
```

Open:

- Health check: [http://127.0.0.1:8000/](http://127.0.0.1:8000/)
- Interactive docs: [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)

### Step E — Send a prompt

PowerShell:

```powershell
Invoke-RestMethod -Uri http://127.0.0.1:8000/execute -Method POST -ContentType "application/json" -Body '{"prompt":"Calculate the factorial of 10"}'
```

curl:

```bash
curl -X POST http://127.0.0.1:8000/execute ^
  -H "Content-Type: application/json" ^
  -d "{\"prompt\":\"Calculate the factorial of 10\"}"
```

The response includes:

- `prompt` — what you asked
- `generated_code` — Python written by the model
- `execution_result` — stdout / stderr from the ephemeral container

---

## How the backend works

```text
User prompt
    ↓
FastAPI (/execute)
    ↓
OpenAI generates Python
    ↓
TemporaryDirectory() + main.py
    ↓
docker run --rm python-sandbox
    ↓
Limits applied (memory, CPU, no network, pids, read-only, non-root)
    ↓
python /sandbox/main.py
    ↓
stdout / stderr captured
    ↓
Container removed (--rm)
    ↓
Temporary files deleted
```

The generated code does **not** run on the FastAPI process. It runs only inside a short-lived container, then that environment is destroyed.

---

## Project layout

```text
ai_code_sandbox/
├── index.html          Visualization (open in a browser)
├── style.css
├── script.js
├── assets/             README images
├── app/main.py         FastAPI + OpenAI + Docker runner
├── sandbox/Dockerfile  Isolated Python image
├── requirements.txt
├── .env.example        Template for your API key
└── .env                Your secret key (do not share)
```

---

## Model name

Code generation uses the model name in `app/main.py` (`generate_python_code`).

If OpenAI returns a model-not-found error, change that name to a model your account can use, then restart uvicorn.

---

## Troubleshooting

**`OPENAI_API_KEY is missing`**  
Create `.env` in the project root (same folder as `requirements.txt`) and restart the server.

**Docker pipe / daemon errors on Windows**  
Docker Desktop is closed or still starting. Open it and wait, then retry `docker build` or `/execute`.

**`Unable to find image 'python-sandbox:latest'`**  
Run `docker build -t python-sandbox ./sandbox` again.

**Execution timed out**  
The sandbox stops after 15 seconds. Simplify the prompt.

**Visualization works, API does not**  
That is expected until you add a key, start Docker Desktop, build the image, and run uvicorn. The HTML demo never uses the key.
