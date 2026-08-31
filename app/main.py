import os
import subprocess
import tempfile
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from openai import OpenAI
from pydantic import BaseModel


# --------------------------------------------------
# LOAD ENVIRONMENT VARIABLES
# --------------------------------------------------

load_dotenv()

OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")

if not OPENAI_API_KEY:
    raise ValueError(
        "OPENAI_API_KEY is missing. "
        "Please add it to your .env file."
    )


# --------------------------------------------------
# FASTAPI APP
# --------------------------------------------------

app = FastAPI(
    title="AI Code Execution Sandbox",
    description="Generate Python code with AI and execute it inside an ephemeral Docker container.",
    version="1.0.0"
)


# --------------------------------------------------
# OPENAI CLIENT
# --------------------------------------------------

client = OpenAI(
    api_key=OPENAI_API_KEY
)


# --------------------------------------------------
# REQUEST MODEL
# --------------------------------------------------

class CodeRequest(BaseModel):
    prompt: str


# --------------------------------------------------
# GENERATE PYTHON CODE
# --------------------------------------------------

def generate_python_code(prompt: str) -> str:

    response = client.responses.create(
        model="gpt-5.6-luna",
        input=f"""
You are a Python code generator.

Your job is to write Python code based on the user's request.

USER REQUEST:
{prompt}

IMPORTANT RULES:

1. Return ONLY executable Python code.
2. Do NOT use Markdown.
3. Do NOT use triple backticks.
4. Do NOT explain the code.
5. Keep the code simple.
6. The code should print useful output.
7. Do not require user input.
8. Do not use external network requests.
"""
    )

    return response.output_text.strip()


# --------------------------------------------------
# EXECUTE CODE IN DOCKER SANDBOX
# --------------------------------------------------

def execute_in_sandbox(code: str):

    try:

        # Create temporary directory on host
        with tempfile.TemporaryDirectory() as temp_dir:

            # Path for generated Python file
            code_path = Path(temp_dir) / "main.py"

            # Write AI-generated code
            code_path.write_text(
                code,
                encoding="utf-8"
            )

            # Docker command
            command = [
                "docker",
                "run",

                # Remove container after execution
                "--rm",

                # Limit memory
                "--memory=256m",

                # Limit CPU
                "--cpus=0.5",

                # Disable network
                "--network=none",

                # Limit number of processes
                "--pids-limit=50",

                # Read-only container filesystem
                "--read-only",

                # Provide temporary writable storage
                "--tmpfs",
                "/tmp",

                # Run as non-root user
                "--user",
                "1000:1000",

                # Mount only generated code
                "-v",
                f"{temp_dir}:/sandbox:ro",

                # Docker image
                "python-sandbox",

                # Command inside container
                "python",
                "/sandbox/main.py"
            ]

            # Execute Docker container
            result = subprocess.run(
                command,
                capture_output=True,
                text=True,
                timeout=15
            )

            return {
                "success": result.returncode == 0,
                "stdout": result.stdout,
                "stderr": result.stderr,
                "return_code": result.returncode
            }

    except subprocess.TimeoutExpired:

        return {
            "success": False,
            "stdout": "",
            "stderr": "Execution timed out after 15 seconds.",
            "return_code": -1
        }

    except Exception as error:

        return {
            "success": False,
            "stdout": "",
            "stderr": str(error),
            "return_code": -1
        }


# --------------------------------------------------
# HEALTH CHECK
# --------------------------------------------------

@app.get("/")
def health_check():

    return {
        "message": "AI Code Execution Sandbox is running"
    }


# --------------------------------------------------
# MAIN EXECUTION ENDPOINT
# --------------------------------------------------

@app.post("/execute")
def execute_code(request: CodeRequest):

    try:

        # ------------------------------------------
        # STEP 1: Generate code using AI
        # ------------------------------------------

        generated_code = generate_python_code(
            request.prompt
        )

        # ------------------------------------------
        # STEP 2: Execute inside ephemeral container
        # ------------------------------------------

        execution_result = execute_in_sandbox(
            generated_code
        )

        # ------------------------------------------
        # STEP 3: Return response
        # ------------------------------------------

        return {
            "prompt": request.prompt,
            "generated_code": generated_code,
            "execution_result": execution_result
        }

    except Exception as error:

        raise HTTPException(
            status_code=500,
            detail=str(error)
        )