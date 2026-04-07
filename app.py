from flask import Flask, render_template, request, jsonify, session
import sqlite3
import json
import os
from datetime import datetime

app = Flask(__name__)
app.secret_key = "supersecret"

DB = "database.db"

def init_db():
    conn = sqlite3.connect(DB)
    c = conn.cursor()

    c.execute('''
        CREATE TABLE IF NOT EXISTS respostas (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            pergunta_id INTEGER,
            opcao TEXT,
            timestamp TEXT
        )
    ''')

    conn.commit()
    conn.close()

def load_questions():
    with open("questions.json", "r", encoding="utf-8") as f:
        return json.load(f)

@app.route("/")
def index():
    return render_template("index.html", questions=load_questions())

@app.route("/submit", methods=["POST"])
def submit():
    if session.get("voted"):
        return jsonify({"status": "error", "msg": "Você já votou"})

    data = request.json

    conn = sqlite3.connect(DB)
    c = conn.cursor()

    for pergunta_id, opcao in data.items():
        c.execute(
            "INSERT INTO respostas VALUES (NULL, ?, ?, ?)",
            (int(pergunta_id), opcao, datetime.now().isoformat())
        )

    conn.commit()
    conn.close()

    session["voted"] = True

    return jsonify({"status": "ok"})

@app.route("/api/resultados")
def api_resultados():
    questions = load_questions()

    conn = sqlite3.connect(DB)
    c = conn.cursor()

    resultado = []
    total_usuarios = 0

    for q in questions:
        c.execute(
            "SELECT opcao, COUNT(*) FROM respostas WHERE pergunta_id=? GROUP BY opcao",
            (q["id"],)
        )

        dados = c.fetchall()
        total = sum([d[1] for d in dados])

        total_usuarios = max(total_usuarios, total)

        opcoes = []

        for op in q["opcoes"]:
            votos = next((d[1] for d in dados if d[0] == op), 0)
            porcentagem = (votos / total * 100) if total > 0 else 0

            opcoes.append({
                "nome": op,
                "votos": votos,
                "porcentagem": round(porcentagem, 1)
            })

        resultado.append({
            "pergunta": q["pergunta"],
            "total": total,
            "opcoes": opcoes
        })

    conn.close()

    return jsonify({
        "total_usuarios": total_usuarios,
        "dados": resultado
    })

if __name__ == "__main__":
    init_db()
    port = int(os.environ.get("PORT", 10000))
    app.run(host="0.0.0.0", port=port)
