FROM python:3.12-slim

WORKDIR /sandbox

RUN useradd --create-home sandboxuser

USER sandboxuser

CMD ["python", "--version"]