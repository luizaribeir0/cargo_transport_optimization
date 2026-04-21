"""
app.py — CargoAI Flask Server

Importa AlgoritmoGenetico e BuscaAEstrela diretamente de modelos.py
(extraído do notebook Colab — Univates 2026).
"""

from flask import Flask, render_template, request, jsonify
from modelos import (
    AlgoritmoGenetico,
    BuscaAEstrela,
    dicts_para_items,
    resultado_para_json,
)

app = Flask(__name__)


# ─────────────────────────────────────────
#  ROUTES
# ─────────────────────────────────────────

@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/run", methods=["POST"])
def api_run():
    data     = request.get_json(force=True)
    items    = dicts_para_items(data.get("items", []))
    capacity = float(data.get("capacity", 0))
    method   = data.get("method", "ga")
    params   = data.get("params", {})

    if len(items) < 2:
        return jsonify({"error": "Adicione pelo menos 2 pacotes."}), 400
    if capacity <= 0:
        return jsonify({"error": "Capacidade inválida."}), 400

    try:
        if method == "ga":
            model = AlgoritmoGenetico(
                items           = items,
                capacidade      = capacity,
                tamanho_pop     = int(params.get("popSize",     60)),
                geracoes        = int(params.get("generations", 200)),
                taxa_crossover  = float(params.get("crossRate",  0.85)),
                taxa_mutacao    = float(params.get("mutRate",    0.02)),
                tamanho_torneio = int(params.get("tournSize",   5)),
                elitismo        = int(params.get("elitism",     3)),
                seed            = int(params.get("seed",        42)),
            )
            resultado = model.executar(verbose=False)

        elif method == "astar":
            model = BuscaAEstrela(
                items      = items,
                capacidade = capacity,
                limite_nos = int(params.get("nodeLimit", 500_000)),
            )
            resultado = model.executar(verbose=False)

        else:
            return jsonify({"error": "Método desconhecido."}), 400

    except Exception as e:
        return jsonify({"error": str(e)}), 500

    return jsonify(resultado_para_json(resultado, items))


@app.route("/api/compare", methods=["POST"])
def api_compare():
    data      = request.get_json(force=True)
    items     = dicts_para_items(data.get("items", []))
    capacity  = float(data.get("capacity", 0))
    ga_p      = data.get("gaParams",    {})
    as_p      = data.get("astarParams", {})

    if len(items) < 2:
        return jsonify({"error": "Adicione pelo menos 2 pacotes."}), 400
    if capacity <= 0:
        return jsonify({"error": "Capacidade inválida."}), 400

    try:
        ag = AlgoritmoGenetico(
            items           = items,
            capacidade      = capacity,
            tamanho_pop     = int(ga_p.get("popSize",     60)),
            geracoes        = int(ga_p.get("generations", 200)),
            taxa_crossover  = float(ga_p.get("crossRate",  0.85)),
            taxa_mutacao    = float(ga_p.get("mutRate",    0.02)),
            tamanho_torneio = int(ga_p.get("tournSize",   5)),
            elitismo        = int(ga_p.get("elitism",     3)),
            seed            = int(ga_p.get("seed",        42)),
        )
        resultado_ag = ag.executar(verbose=False)

        astar = BuscaAEstrela(
            items      = items,
            capacidade = capacity,
            limite_nos = int(as_p.get("nodeLimit", 500_000)),
        )
        resultado_astar = astar.executar(verbose=False)

    except Exception as e:
        return jsonify({"error": str(e)}), 500

    return jsonify({
        "ga":    resultado_para_json(resultado_ag,    items),
        "astar": resultado_para_json(resultado_astar, items),
    })


if __name__ == "__main__":
    app.run(debug=True, port=5000)
